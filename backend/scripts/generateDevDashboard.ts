import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { LAMPORTS_PER_SOL, PublicKey } from "@solana/web3.js";

import { supabase } from "../src/lib/supabase.js";
import { env } from "../src/lib/env.js";
import { solanaConnection } from "../src/modules/chain/solana.service.js";

type DbUser = {
  id: string;
  name: string;
  email: string;
  avatar_url: string | null;
  created_at: string;
};

type DbWallet = {
  id: string;
  user_id: string;
  public_key: string;
  created_at: string;
};

type DbCircle = {
  id: string;
  creator_user_id: string;
  title: string;
  description: string | null;
  stake_amount: number | string;
  deadline: string;
  status: string;
  resolution_mode: string;
  onchain_circle_address: string | null;
  onchain_vault_address: string | null;
  created_at: string;
  resolved_at: string | null;
};

type DbCircleMember = {
  id: string;
  circle_id: string;
  user_id: string;
  role: string;
  has_deposited: boolean;
  deposited_at: string | null;
  created_at: string;
};

type DbCommitment = {
  id: string;
  creator_id: string;
  title: string;
  stake_amount: number | string;
  status: string;
  deadline: string;
  created_at: string;
};

type DbCommitmentValidator = {
  commitment_id: string;
  validator_id: string;
};

type DbVote = {
  commitment_id: string;
  validator_id: string;
  decision: string;
};

type SolanaWalletBalance = {
  wallet_address: string;
  sol: number | null;
  warning?: string;
};

type OptionalTableResult<T> = {
  rows: T[];
  warning?: string;
};

const outputArg = process.argv.find((arg) => arg.startsWith("--out="));
const outputPath = path.resolve(
  process.cwd(),
  outputArg?.split("=")[1] ?? "reports/dev-dashboard.html",
);

const queryRequired = async <T>(table: string, columns: string): Promise<T[]> => {
  const { data, error } = await supabase.from(table).select(columns);

  if (error) {
    throw new Error(`${table}: ${error.message}`);
  }

  return (data ?? []) as T[];
};

const queryOptional = async <T>(
  table: string,
  columns: string,
): Promise<OptionalTableResult<T>> => {
  const { data, error } = await supabase.from(table).select(columns);

  if (error) {
    return {
      rows: [],
      warning: `${table}: ${error.message}`,
    };
  }

  return { rows: (data ?? []) as T[] };
};

const numberValue = (value: number | string | null | undefined): number =>
  Number(value ?? 0);

const currency = (value: number): string =>
  new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(value);

const solAmount = (value: number): string =>
  new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 6,
  }).format(value);

const dateTime = (value: string | null): string => {
  if (!value) {
    return "Not set";
  }

  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
};

const shortId = (value: string | null | undefined): string =>
  value ? `${value.slice(0, 6)}...${value.slice(-4)}` : "None";

const escapeHtml = (value: unknown): string =>
  String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

const countBy = <T>(items: T[], getKey: (item: T) => string): Record<string, number> => {
  return items.reduce<Record<string, number>>((counts, item) => {
    const key = getKey(item);
    counts[key] = (counts[key] ?? 0) + 1;
    return counts;
  }, {});
};

const tableRows = (rows: string[]): string =>
  rows.length > 0 ? rows.join("\n") : `<tr><td colspan="99">No data yet.</td></tr>`;

const statusClass = (status: string): string => {
  if (["won", "approved", "complete", "released"].includes(status)) return "good";
  if (["lost", "rejected", "overdue", "forfeited"].includes(status)) return "bad";
  if (["awaiting_votes", "awaiting_proof", "funding"].includes(status)) return "watch";
  return "neutral";
};

const buildHtml = (input: {
  generatedAt: string;
  warnings: string[];
  users: DbUser[];
  wallets: DbWallet[];
  circles: DbCircle[];
  circleMembers: DbCircleMember[];
  commitments: DbCommitment[];
  commitmentValidators: DbCommitmentValidator[];
  votes: DbVote[];
  balances: SolanaWalletBalance[];
}): string => {
  const usersById = new Map(input.users.map((user) => [user.id, user]));
  const walletsByUserId = new Map(input.wallets.map((wallet) => [wallet.user_id, wallet]));
  const balancesByWallet = new Map(input.balances.map((balance) => [balance.wallet_address, balance]));
  const membersByCircleId = new Map<string, DbCircleMember[]>();

  for (const member of input.circleMembers) {
    const members = membersByCircleId.get(member.circle_id) ?? [];
    members.push(member);
    membersByCircleId.set(member.circle_id, members);
  }

  const now = Date.now();
  const totalCircleStake = input.circles.reduce(
    (sum, circle) => sum + numberValue(circle.stake_amount),
    0,
  );
  const overdueCircles = input.circles.filter(
    (circle) => !circle.resolved_at && new Date(circle.deadline).getTime() < now,
  );
  const statusCounts = countBy(input.circles, (circle) => circle.status);
  const commitmentStatusCounts = countBy(input.commitments, (commitment) => commitment.status);

  const circleRows = input.circles
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .map((circle) => {
      const members = membersByCircleId.get(circle.id) ?? [];
      const creator = usersById.get(circle.creator_user_id);
      const deposited = members.filter((member) => member.has_deposited).length;
      const validators = members.filter((member) => member.role === "validator").length;
      const derivedStatus =
        circle.resolved_at === null && new Date(circle.deadline).getTime() < now
          ? "overdue"
          : circle.status;

      return `<tr>
        <td>
          <strong>${escapeHtml(circle.title)}</strong>
          <small>${escapeHtml(shortId(circle.id))}</small>
        </td>
        <td><span class="pill ${statusClass(derivedStatus)}">${escapeHtml(derivedStatus)}</span></td>
        <td>${escapeHtml(creator?.name ?? "Unknown")}</td>
        <td>${currency(numberValue(circle.stake_amount))}</td>
        <td>${members.length}</td>
        <td>${validators}</td>
        <td>${deposited}/${members.length}</td>
        <td>${escapeHtml(circle.resolution_mode)}</td>
        <td>${dateTime(circle.deadline)}</td>
      </tr>`;
    });

  const userRows = input.users
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((user) => {
      const wallet = walletsByUserId.get(user.id);
      const balance = wallet ? balancesByWallet.get(wallet.public_key) : undefined;
      const memberships = input.circleMembers.filter((member) => member.user_id === user.id);
      const createdCircles = input.circles.filter(
        (circle) => circle.creator_user_id === user.id,
      );
      const deposits = memberships.filter((member) => member.has_deposited).length;
      const createdCommitments = input.commitments.filter(
        (commitment) => commitment.creator_id === user.id,
      );
      const validatorAssignments = input.commitmentValidators.filter(
        (validator) => validator.validator_id === user.id,
      );
      const votes = input.votes.filter((vote) => vote.validator_id === user.id);
      const approvedVotes = votes.filter((vote) => vote.decision === "approve").length;
      const rejectedVotes = votes.filter((vote) => vote.decision === "reject").length;

      return `<tr>
        <td>
          <strong>${escapeHtml(user.name)}</strong>
          <small>${escapeHtml(user.email)}</small>
        </td>
        <td>${escapeHtml(shortId(user.id))}</td>
        <td>
          ${escapeHtml(shortId(wallet?.public_key))}
          ${
            wallet
              ? `<small><a href="https://solscan.io/account/${wallet.public_key}?cluster=devnet">Solscan</a></small>`
              : ""
          }
        </td>
        <td>${
          balance?.sol !== undefined && balance.sol !== null
            ? `${solAmount(balance.sol)} SOL`
            : "Unavailable"
        }${balance?.warning ? `<small>${escapeHtml(balance.warning)}</small>` : ""}</td>
        <td>${createdCircles.length}</td>
        <td>${memberships.length}</td>
        <td>${deposits}/${memberships.length}</td>
        <td>${createdCommitments.length}</td>
        <td>${validatorAssignments.length}</td>
        <td>${votes.length} <small>${approvedVotes} approve, ${rejectedVotes} reject</small></td>
      </tr>`;
    });

  const statusSummary = Object.entries(statusCounts)
    .map(
      ([status, count]) =>
        `<span class="pill ${statusClass(status)}">${escapeHtml(status)}: ${count}</span>`,
    )
    .join(" ");

  const commitmentSummary = Object.entries(commitmentStatusCounts)
    .map(
      ([status, count]) =>
        `<span class="pill ${statusClass(status)}">${escapeHtml(status)}: ${count}</span>`,
    )
    .join(" ");

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Pact Dev Dashboard</title>
  <style>
    :root {
      color-scheme: dark;
      --bg: #101113;
      --panel: #181a1f;
      --panel-2: #20242a;
      --text: #f2f4f3;
      --muted: #9ca6ad;
      --line: #303640;
      --green: #45d483;
      --red: #ef5d60;
      --yellow: #e6bf54;
      --blue: #65a7ff;
    }

    * { box-sizing: border-box; }

    body {
      margin: 0;
      background: var(--bg);
      color: var(--text);
      font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      line-height: 1.45;
    }

    main {
      width: min(1180px, calc(100% - 32px));
      margin: 0 auto;
      padding: 32px 0 56px;
    }

    header {
      display: flex;
      justify-content: space-between;
      align-items: end;
      gap: 16px;
      margin-bottom: 24px;
      border-bottom: 1px solid var(--line);
      padding-bottom: 18px;
    }

    h1, h2, p { margin: 0; }
    h1 { font-size: 32px; letter-spacing: 0; }
    h2 { font-size: 20px; margin: 30px 0 12px; }
    small { display: block; color: var(--muted); margin-top: 3px; }

    .summary {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 12px;
    }

    .metric {
      background: var(--panel);
      border: 1px solid var(--line);
      border-radius: 8px;
      padding: 16px;
    }

    .metric span {
      display: block;
      color: var(--muted);
      font-size: 13px;
    }

    .metric strong {
      display: block;
      margin-top: 6px;
      font-size: 28px;
    }

    .band {
      background: var(--panel);
      border: 1px solid var(--line);
      border-radius: 8px;
      overflow: hidden;
    }

    .scroll {
      overflow-x: auto;
    }

    table {
      width: 100%;
      border-collapse: collapse;
      min-width: 940px;
    }

    th, td {
      padding: 12px 14px;
      border-bottom: 1px solid var(--line);
      text-align: left;
      vertical-align: top;
      font-size: 14px;
    }

    th {
      color: var(--muted);
      font-size: 12px;
      text-transform: uppercase;
      letter-spacing: 0;
      background: var(--panel-2);
    }

    tr:last-child td { border-bottom: 0; }
    a { color: var(--blue); text-decoration: none; }

    .pill {
      display: inline-block;
      border: 1px solid var(--line);
      border-radius: 8px;
      padding: 3px 8px;
      margin: 2px 4px 2px 0;
      color: var(--text);
      background: #24282f;
      white-space: nowrap;
    }

    .pill.good { border-color: rgba(69, 212, 131, .5); color: var(--green); }
    .pill.bad { border-color: rgba(239, 93, 96, .5); color: var(--red); }
    .pill.watch { border-color: rgba(230, 191, 84, .55); color: var(--yellow); }
    .pill.neutral { color: var(--muted); }

    .notes {
      margin-top: 16px;
      padding: 12px 14px;
      border: 1px solid var(--line);
      border-radius: 8px;
      color: var(--muted);
      background: #14161a;
    }

    .notes strong { color: var(--text); }

    @media (max-width: 760px) {
      header { display: block; }
      header p { margin-top: 8px; }
      .summary { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      h1 { font-size: 26px; }
    }
  </style>
</head>
<body>
  <main>
    <header>
      <div>
        <h1>Pact Dev Dashboard</h1>
        <p>Generated ${escapeHtml(input.generatedAt)}</p>
      </div>
      <p>${input.users.length} users · ${input.circles.length} circles · ${input.commitments.length} commitments</p>
    </header>

    <section class="summary">
      <div class="metric"><span>Total Users</span><strong>${input.users.length}</strong></div>
      <div class="metric"><span>Total Circles</span><strong>${input.circles.length}</strong></div>
      <div class="metric"><span>Circle Stake</span><strong>${currency(totalCircleStake)}</strong></div>
      <div class="metric"><span>Overdue Circles</span><strong>${overdueCircles.length}</strong></div>
    </section>

    <section class="notes">
      <strong>Circle status:</strong> ${statusSummary || "No circles yet."}
      <br />
      <strong>Commitment status:</strong> ${commitmentSummary || "No commitments table data yet."}
    </section>

    ${
      input.warnings.length > 0
        ? `<section class="notes"><strong>Warnings:</strong><br />${input.warnings.map(escapeHtml).join("<br />")}</section>`
        : ""
    }

    <h2>Circles</h2>
    <section class="band scroll">
      <table>
        <thead>
          <tr>
            <th>Circle</th>
            <th>Status</th>
            <th>Creator</th>
            <th>Stake</th>
            <th>Members</th>
            <th>Validators</th>
            <th>Deposits</th>
            <th>Rule</th>
            <th>Deadline</th>
          </tr>
        </thead>
        <tbody>${tableRows(circleRows)}</tbody>
      </table>
    </section>

    <h2>Users</h2>
    <section class="band scroll">
      <table>
        <thead>
          <tr>
            <th>User</th>
            <th>ID</th>
            <th>Wallet</th>
            <th>Solana Balance</th>
            <th>Created Circles</th>
            <th>Circle Memberships</th>
            <th>Deposits</th>
            <th>Commitments</th>
            <th>Validator Slots</th>
            <th>Votes</th>
          </tr>
        </thead>
        <tbody>${tableRows(userRows)}</tbody>
      </table>
    </section>
  </main>
</body>
</html>`;
};

const getSolanaBalances = async (
  wallets: DbWallet[],
): Promise<{ balances: SolanaWalletBalance[]; warnings: string[] }> => {
  const balances: SolanaWalletBalance[] = [];
  const warnings: string[] = [];

  for (const wallet of wallets) {
    try {
      const publicKey = new PublicKey(wallet.public_key);
      const lamports = await solanaConnection.getBalance(publicKey, "confirmed");
      balances.push({
        wallet_address: wallet.public_key,
        sol: lamports / LAMPORTS_PER_SOL,
      });
    } catch (error) {
      const warning = `${shortId(wallet.public_key)}: ${
        error instanceof Error ? error.message : String(error)
      }`;
      warnings.push(`Solana balance lookup failed for ${warning}`);
      balances.push({
        wallet_address: wallet.public_key,
        sol: null,
        warning: "RPC lookup failed",
      });
    }
  }

  return { balances, warnings };
};

const main = async () => {
  const [users, wallets] = await Promise.all([
    queryRequired<DbUser>("users", "id,name,email,avatar_url,created_at"),
    queryRequired<DbWallet>("wallets", "id,user_id,public_key,created_at"),
  ]);

  const [circles, circleMembers, commitments, commitmentValidators, votes, solanaBalances] = await Promise.all([
    queryOptional<DbCircle>(
      "circles",
      "id,creator_user_id,title,description,stake_amount,deadline,status,resolution_mode,onchain_circle_address,onchain_vault_address,created_at,resolved_at",
    ),
    queryOptional<DbCircleMember>(
      "circle_members",
      "id,circle_id,user_id,role,has_deposited,deposited_at,created_at",
    ),
    queryOptional<DbCommitment>(
      "commitments",
      "id,creator_id,title,stake_amount,status,deadline,created_at",
    ),
    queryOptional<DbCommitmentValidator>(
      "commitment_validators",
      "commitment_id,validator_id",
    ),
    queryOptional<DbVote>("votes", "commitment_id,validator_id,decision"),
    getSolanaBalances(wallets),
  ]);

  const warnings = [
    `Solana RPC: ${env.SOLANA_RPC_URL}`,
    circles.warning,
    circleMembers.warning,
    commitments.warning,
    commitmentValidators.warning,
    votes.warning,
    ...solanaBalances.warnings,
  ].filter((warning): warning is string => Boolean(warning));

  const html = buildHtml({
    generatedAt: dateTime(new Date().toISOString()),
    warnings,
    users,
    wallets,
    circles: circles.rows,
    circleMembers: circleMembers.rows,
    commitments: commitments.rows,
    commitmentValidators: commitmentValidators.rows,
    votes: votes.rows,
    balances: solanaBalances.balances,
  });

  mkdirSync(path.dirname(outputPath), { recursive: true });
  writeFileSync(outputPath, html);

  console.log(`Dev dashboard written to ${outputPath}`);
};

try {
  await main();
} catch (error) {
  console.error("Could not generate dev dashboard.");
  console.error(error instanceof Error ? error.message : JSON.stringify(error, null, 2));
  process.exit(1);
}
