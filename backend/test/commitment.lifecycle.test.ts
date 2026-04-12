import assert from "node:assert/strict";
import test from "node:test";

import { AppError } from "../src/lib/errors.js";
import {
  assertCanCreateCommitment,
  assertCanSubmitProof,
  assertCanViewCommitment,
  assertCanVote,
  assertCommitmentCreator,
} from "../src/modules/commitments/lifecycle.js";
import type {
  CreateCommitmentInput,
  DbCommitment,
  DbCommitmentValidator,
  DbProofSubmission,
  DbVote,
} from "../src/modules/commitments/commitment.types.js";
import { chainService } from "../src/modules/chain/chain.service.js";
import { computeResolution, shouldResolveEarly } from "../src/modules/commitments/resolution.service.js";

const futureIso = () => new Date(Date.now() + 60_000).toISOString();
const uuid = (suffix: string) => `00000000-0000-4000-8000-${suffix.padStart(12, "0")}`;

const commitment = (status: DbCommitment["status"]): DbCommitment => ({
  id: uuid("1"),
  creator_id: uuid("2"),
  title: "Morning run",
  description: null,
  stake_amount: 10,
  token_symbol: "DEMO_USDC",
  token_mint_address: "DEMO_USDC_MOCK_MINT",
  environment: "devnet",
  deadline: futureIso(),
  proof_type: "screenshot",
  status,
  escrow_mode: "mocked",
  escrow_reference: "escrow-1",
  resolution_rule: "majority_approval",
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
});

const validator = (validatorId: string): DbCommitmentValidator => ({
  id: uuid(`3${validatorId.slice(-1)}`),
  commitment_id: uuid("1"),
  validator_id: validatorId,
  created_at: new Date().toISOString(),
});

const vote = (validatorId: string, decision: DbVote["decision"]): DbVote => ({
  id: uuid(`4${validatorId.slice(-1)}`),
  commitment_id: uuid("1"),
  validator_id: validatorId,
  decision,
  voted_at: new Date().toISOString(),
});

test("commitment creation rejects duplicate validators and creator-as-validator", () => {
  const input: CreateCommitmentInput = {
    creatorId: uuid("2"),
    title: "Read",
    description: null,
    stakeAmount: 5,
    tokenSymbol: "DEMO_USDC",
    tokenMintAddress: "DEMO_USDC_MOCK_MINT",
    environment: "devnet",
    deadline: futureIso(),
    proofType: "screenshot",
    validatorIds: [uuid("3"), uuid("3")],
    lockStake: true,
  };

  assert.throws(
    () => assertCanCreateCommitment(input),
    (error) => error instanceof AppError && error.code === "CONFLICT",
  );

  assert.throws(
    () => assertCanCreateCommitment({ ...input, validatorIds: [uuid("2"), uuid("3")] }),
    /Creator cannot be a validator/,
  );
});

test("proof submission only works once while awaiting proof", () => {
  assert.doesNotThrow(() => assertCanSubmitProof(commitment("awaiting_proof"), null));

  const proof: DbProofSubmission = {
    id: uuid("9"),
    commitment_id: uuid("1"),
    image_url: "https://example.com/proof.png",
    note: null,
    submitted_at: new Date().toISOString(),
  };

  assert.throws(
    () => assertCanSubmitProof(commitment("awaiting_votes"), proof),
    /already been submitted/,
  );

  assert.doesNotThrow(() => assertCommitmentCreator(commitment("awaiting_proof"), uuid("2")));
  assert.throws(
    () => assertCommitmentCreator(commitment("awaiting_proof"), uuid("3")),
    /Only the commitment creator/,
  );
});

test("only assigned validators can vote after proof and only once", () => {
  const validators = [validator(uuid("3")), validator(uuid("4"))];
  const activeVotes: DbVote[] = [];

  assert.doesNotThrow(() =>
    assertCanVote(commitment("awaiting_votes"), validators, activeVotes, uuid("3")),
  );

  assert.throws(
    () => assertCanVote(commitment("awaiting_votes"), validators, activeVotes, uuid("8")),
    (error) => error instanceof AppError && error.code === "FORBIDDEN",
  );

  assert.throws(
    () =>
      assertCanVote(commitment("awaiting_votes"), validators, [vote(uuid("3"), "approve")], uuid("3")),
    /already voted/,
  );
});

test("majority resolution resolves as soon as math is determined", () => {
  assert.deepEqual(computeResolution([vote(uuid("3"), "approve"), vote(uuid("4"), "approve")], 2), {
    resolved: true,
    status: "won",
    reason: "majority_approval",
  });

  assert.equal(
    shouldResolveEarly([vote(uuid("3"), "reject"), vote(uuid("4"), "reject")], 3),
    true,
  );

  assert.deepEqual(computeResolution([vote(uuid("3"), "approve")], 3), {
    resolved: false,
    reason: "pending",
  });
});

test("resolved commitments are immutable for voting", () => {
  assert.throws(
    () => assertCanVote(commitment("won"), [validator(uuid("3"))], [], uuid("3")),
    /Resolved commitments cannot be voted on/,
  );
});

test("only participants can view a commitment", () => {
  const validators = [validator(uuid("3")), validator(uuid("4"))];

  assert.doesNotThrow(() =>
    assertCanViewCommitment(commitment("awaiting_votes"), validators, uuid("2")),
  );
  assert.doesNotThrow(() =>
    assertCanViewCommitment(commitment("awaiting_votes"), validators, uuid("3")),
  );
  assert.throws(
    () => assertCanViewCommitment(commitment("awaiting_votes"), validators, uuid("9")),
    (error) => error instanceof AppError && error.code === "FORBIDDEN",
  );
});

test("mocked chain mode exposes the single demo stablecoin config", () => {
  assert.deepEqual(chainService.getConfig(), {
    environment: "devnet",
    escrowMode: "mocked",
    tokenSymbol: "DEMO_USDC",
    tokenMintAddress: "DEMO_USDC_MOCK_MINT",
    rpcUrl: "https://api.devnet.solana.com",
  });
});
