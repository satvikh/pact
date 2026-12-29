import { setTimeout as delay } from "node:timers/promises";
import { getAccount, getAssociatedTokenAddressSync } from "@solana/spl-token";
import { checkBudget, fundDemo } from "../scripts/devnet.js";
import { PublicKey } from "@solana/web3.js";
import { solanaConnection as rpc } from "../src/modules/chain/solana.service.js";
import { getServerKeypair } from "../src/modules/chain/chain.service.js";
import { setupSvm } from "./svm.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { buildServer } from "../src/buildServer.js";
import { env } from "../src/lib/env.js";
import { supabase } from "../src/lib/supabase.js";
import { maintain } from "../src/modules/commitments/settlement.js";

const devnet = process.env.PACT_RUN_DEVNET === "yes";
for (const mode of devnet ? ["devnet"] : ["mocked", "LiteSVM"])
  test(
    mode + " local Supabase signup, private proof and transactional escrow",
    { timeout: devnet ? 1800000 : 180000 },
    async (t) => {
      assert.equal(new URL(env.SUPABASE_URL).hostname, "127.0.0.1");
      assert.equal(env.ESCROW_MODE, devnet ? "spl_token" : "mocked");
      const svm = mode === "LiteSVM" ? await setupSvm() : null;
      if (svm) t.after(svm.close);
      const app = await buildServer();
      assert.equal((await app.inject({ url: "/health" })).statusCode, 200);
      t.after(() => app.close());
      async function signup(name: string) {
        const client = createClient(env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY!, {
          auth: { persistSession: false, autoRefreshToken: false },
        });
        const { data, error } = await client.auth.signUp({
          email: randomUUID() + "@example.com",
          password: randomUUID(),
          options: { data: { name } },
        });
        assert.ifError(error);
        assert.ok((await client.from("wallets").select("*")).error);
        assert.ok((await client.rpc("pact_action", { pid: randomUUID(), action: "tick" })).error);
        return async (url: string, payload?: object, status?: number) => {
          const res = await app.inject({
            url,
            method: payload ? "POST" : "GET",
            payload,
            headers: { authorization: "Bearer " + data.session!.access_token },
          });
          assert.equal(
            res.statusCode,
            status ?? 200,
            url + " " + res.statusCode + " " + (res.statusCode >= 400 ? res.json().error?.message : ""),
          );
          return res.json();
        };
      }
      const [owner, a, b, other] = await Promise.all(["Owner", "Ada", "Ben", "Outside"].map(signup));
      if (svm) {
        await owner("/auth/me");
        const wallets = await Promise.all([owner("/wallets/me"), owner("/wallets/me")]);
        assert.deepEqual(
          wallets.map((w) => w.wallet.tokenBalance),
          [100, 100],
        );
      }
      if (devnet) {
        const payer = getServerKeypair(),
          mint = new PublicKey(env.SOLANA_DEMO_TOKEN_MINT);
        const address = new PublicKey((await owner("/auth/me")).wallet.publicKey);
        const account = getAssociatedTokenAddressSync(mint, address);
        assert.equal(await rpc.getAccountInfo(account), null);
        // One setup transaction creates and funds the creator account. The
        // first lock creates the vault. Six locks and three returns follow.
        await checkBudget(payer.publicKey, {
          createMint: false,
          newAccounts: 2,
          topUps: 1,
          transfers: 9,
        });
        await fundDemo(payer, mint, address, 100000000n);
        console.log("Creator token account", account.toBase58());
      }
      const finalized = async (path: string) => {
        if (!devnet) return;
        for (let i = 0; i < 50; i++) {
          const { commitment: c } = await owner(path + "/resolve", {});
          if (c.escrow.status !== "pending") {
            assert.ok(c.escrow.lockSignature);
            const sig = c.escrow.refundSignature ?? c.escrow.lockSignature;
            console.log(
              c.title,
              c.escrow.status,
              "https://explorer.solana.com/tx/" + sig + "?cluster=devnet",
            );
            return;
          }
          await delay(3000);
        }
        assert.fail("Pending transfer, inspect the journal");
      };
      const balance = async () => (await owner("/wallets/me")).wallet.tokenBalance;
      assert.equal(await balance(), 100);
      await owner("/dev/reset-demo", {}, 404);
      const { circle } = await owner("/circles", { title: "Test circle" }, 201);
      if (devnet) console.log("Vault", circle.onchainVaultAddress);
      await other("/circles/" + circle.id, undefined, 403);
      const { inviteCode } = await owner("/circles/" + circle.id + "/invites", {}, 201);
      const join = "/invites/" + inviteCode + "/accept";
      await Promise.all([a(join, {}), b(join, {})]);
      await b(join, {}, 409);
      const users = (await a("/users")).users;
      assert.equal(users.length, 3);
      assert.equal(users.filter((u: any) => u.email).length, 1);
      const body = {
        circleId: circle.id,
        stakeAmount: 10,
        deadline: new Date(Date.now() + 3600000).toISOString(),
      };
      await owner("/commitments", { ...body, title: "too much", stakeAmount: 101 }, 409);
      const start = async (title: string) => {
        const { commitment } = await owner("/commitments", { ...body, title }, 201);
        const path = "/commitments/" + commitment.id;
        await finalized(path);
        if (svm) {
          await owner(path + "/resolve", {});
          assert.ok((await owner(path)).commitment.escrow.lockSignature);
        }
        return path;
      };
      const proof = async (path: string) => {
        const dataUrl =
          "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";
        const { imageUrl } = await owner(path + "/proof-image", { dataUrl }, 201);
        await owner(path + "/submit-proof", { imageUrl });
        const signed = (await a(path)).commitment.proof.imageUrl;
        assert.equal((await fetch(signed)).status, 200);
        assert.ok(
          !(await fetch(env.SUPABASE_URL + "/storage/v1/object/public/proof-evidence/" + imageUrl)).ok,
        );
        await other(path, undefined, 403);
        await other(path + "/votes", { decision: "approve" }, 403);
        await owner(path + "/cancel", {}, 409);
      };
      const [win, retry] = await Promise.all([start("Win"), start("Win")]);
      assert.equal(win, retry);
      assert.equal(await balance(), 90);
      await other(win + "/cancel", {}, 403);
      await proof(win);
      const approve = { decision: "approve" },
        reject = { decision: "reject" };
      const duplicate = await Promise.allSettled([
        a(win + "/votes", approve),
        a(win + "/votes", approve),
      ]);
      assert.equal(duplicate.filter((r) => r.status === "fulfilled").length, 1);
      assert.match(
        String((duplicate.find((r) => r.status === "rejected") as PromiseRejectedResult).reason),
        /409/,
      );
      await b(win + "/votes", approve);
      if (svm) {
        const { commitment } = await owner(win);
        assert.equal(commitment.escrow.status, "pending");
        assert.equal(commitment.status, "awaiting_votes");
      }
      await Promise.all([a(win + "/resolve", {}), owner(win + "/resolve", {})]);
      await finalized(win);
      assert.equal((await owner(win)).commitment.escrow.status, "released");
      assert.equal(await balance(), 100);
      for (const title of ["Reject", "Tie"]) {
        const path = await start(title);
        await proof(path);
        await Promise.all([
          a(path + "/votes", reject),
          b(path + "/votes", title === "Tie" ? approve : reject),
        ]);
        const { commitment } = await owner(path);
        assert.equal(commitment.status, "lost");
        assert.equal(commitment.escrow.status, "forfeited");
        assert.equal(await balance(), title === "Reject" ? 90 : 80);
      }
      assert.equal(await balance(), 80);
      const cancel = await start("Cancel");
      await owner(cancel + "/cancel", {});
      await owner(cancel + "/cancel", {}, 409);
      await owner(cancel + "/resolve", {});
      await finalized(cancel);
      assert.equal(await balance(), 80);
      const late = await start("Late"),
        silent = await start("Silent");
      await proof(silent);
      const ids = [late, silent].map((p) => p.split("/")[2]);
      assert.ifError(
        (await supabase.from("commitments").update({ deadline: "2020-01-01T00:00:00Z" }).in("id", ids))
          .error,
      );
      await owner(late + "/proof-image", { dataUrl: "invalid" }, 409);
      await owner(late + "/cancel", {}, 409);
      await a(silent + "/votes", approve, 409);
      await Promise.all([maintain(), maintain()]);
      await maintain();
      await finalized(silent);
      assert.equal((await owner(late)).commitment.status, "lost");
      assert.equal((await owner(silent)).commitment.status, "cancelled");
      assert.equal(await balance(), 70);
      if (devnet)
        assert.equal(
          (await getAccount(rpc, new PublicKey(circle.onchainVaultAddress))).amount,
          30000000n,
        );
      if (svm) await svm.check(circle.onchainVaultAddress);
    },
  );
