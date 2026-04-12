# Pact - HackSMU

Put money behind your word.

Pact is a hackathon iOS accountability app where users create personal commitments, lock a small stake, submit proof, and let a private circle of friends validate whether they followed through.

## Repo Layout

This repo is intentionally split into three clear areas:

- `mobile/`: self-contained Expo app
- `backend/`: self-contained Fastify API
- `supabase/`: shared database config and migrations

## Overview

Pact is a social accountability app with lightweight onchain escrow framing.

A user makes a commitment like:

- "I will do 5 Leetcodes today"
- "I will go to the gym 4 times this week"
- "I will finish my resume by tonight"

They attach a stake, invite trusted validators, submit proof, and the group votes to approve or reject the result.

- If approved, the user gets their stake back
- If rejected, the stake is forfeited based on the selected rule

This project is being built as a hackathon MVP, not a full startup product.

## Why Pact

Most habit and accountability apps rely on reminders and streaks.

Pact adds consequence.

By putting a small amount of money behind a promise and letting trusted friends verify completion, commitments feel more real, more social, and harder to ignore.

## Core Flow

1. User opens the app
2. User creates a commitment
3. User sets a stake amount
4. User invites 2 to 3 validators
5. Stake is locked
6. User submits proof
7. Validators vote approve or reject
8. The commitment resolves and funds are distributed

## MVP Scope

The current MVP focuses on the core loop:

- Wallet connected state or mocked wallet state
- Create commitment flow
- Invite validators
- Commitment detail screen
- Proof submission
- Validator voting UI
- Outcome and resolution state
- Dashboard with commitment statuses

## Out of Scope

To keep the build tight and demoable, Pact is not prioritizing:

- Full backend architecture
- Advanced wallet onboarding
- Anti-cheat systems
- AI proof verification
- Public leaderboards
- Tokenomics
- NFT mechanics
- Complex dispute resolution
- Social feed
- Android or web support

## Platform

Pact is an iOS app built for a hackathon setting.

Preferred stack:

- SwiftUI
- iOS 17+
- Mock data first
- Dark mode first
- Native-feeling interactions

Blockchain integration is optional and only worth adding if it improves the demo without slowing down execution.

## Backend

This repository contains the Pact backend MVP.

Current backend stack:

- TypeScript
- Node.js
- Fastify
- Zod
- Supabase
- Solana RPC integration
- ESM modules

Implemented backend capabilities:

- `POST /users/bootstrap`
- `GET /users/:userId/wallet`
- `GET /wallets/:publicKey/balance`
- `POST /commitments`
- `GET /commitments`
- `GET /commitments/:id`
- `POST /commitments/:id/submit-proof`
- `POST /commitments/:id/votes`
- `POST /commitments/:id/resolve`
- `POST /dev/fund-wallet`
- `POST /dev/reset-demo`
- `POST /circles`
- `GET /circles`
- `GET /circles/:circleId`
- `GET /health`

Backend responsibilities:

- App-managed users
- Backend-generated Solana wallets
- Circle and commitment metadata
- Frontend-friendly app state
- Proof and voting state when added

Chain responsibilities:

- Stablecoin-denominated demo balances
- Mocked escrow by default
- Optional SPL-token-backed implementation behind the same service interface
- Wallet-related behavior

The backend is the source of truth for product state during the MVP.

### Backend Architecture

The backend keeps product state in Supabase and organizes logic by domain inside `backend/src/modules`.

- `backend/src/modules/commitments`: create/list/detail APIs and lifecycle orchestration
- `backend/src/modules/chain`: demo token balances, escrow interface, and Solana RPC health
- `backend/src/modules/users`: bootstrap users and return wallet details
- `backend/src/modules/wallets`: wallet persistence and balance APIs
- `backend/src/modules/circles`: circle creation and retrieval
- `backend/src/modules/dev`: demo-only helper routes

For demo reliability, `ESCROW_MODE=mocked` is the preferred local mode. It preserves the same backend interface as token escrow while storing balances and escrow records in Postgres.

### Commitment Lifecycle

The MVP lifecycle is intentionally direct:

1. Create a commitment with 2 or 3 validators.
2. Lock a `DEMO_USDC` stake in mocked escrow.
3. Move to `awaiting_proof`.
4. Submit one screenshot proof.
5. Move to `awaiting_votes`.
6. Assigned validators vote `approve` or `reject`.
7. Resolve automatically once majority is determined, or when all votes are in.
8. `won` releases the stake back to the creator wallet; `lost` forfeits it.

Resolved or cancelled commitments cannot receive more votes.

### Demo Token Flow

Pact is not a trading app. The MVP supports one non-mainnet demo stablecoin only:

- Symbol: `DEMO_USDC`
- Environments: `devnet` or `localnet`
- Default mint placeholder: `DEMO_USDC_MOCK_MINT`
- Default escrow mode: `mocked`

Use `POST /dev/fund-wallet` with `ENABLE_DEV_ROUTES=true` to ensure a user wallet has at least the requested demo balance before creating a commitment. Repeating the same request is safe.

To mint real devnet SPL `DEMO_USDC` that appears on Solscan, run the wallet seed script from `backend/`:

```bash
npm run seed:wallets
```

The script creates a local devnet mint authority keypair if needed, creates a single demo mint if `SOLANA_DEMO_TOKEN_MINT` is still the placeholder, mints tokens into every wallet's associated token account, and mirrors the amount into Supabase when `demo_wallet_balances` exists.

If the public devnet faucet rate-limits the script, fund the printed mint authority address at `https://faucet.solana.com`, then rerun the command.

To make commitment stake locking use real SPL token movement, switch the backend to SPL mode after the seed script has created a real mint:

```bash
ESCROW_MODE=spl_token
SOLANA_DEMO_TOKEN_MINT=<real-devnet-mint-from-seed-script>
SOLANA_SERVER_KEYPAIR_PATH=.devnet-server-keypair.json
```

In `spl_token` mode, Pact uses the server keypair as the devnet mint authority and vault owner. Locking a stake transfers `DEMO_USDC` from the creator's associated token account into the server vault token account. Winning releases it back to the creator. Losing leaves it in the vault. This is still MVP custody, not a production protocol.

## Product Rules

For the MVP, the rules stay intentionally simple:

- Validator group size: 2 to 3 people
- Proof type: screenshot only
- Success rule: majority approval
- Payout rule:
  - Success returns the stake
  - Failure forfeits the stake
- Statuses:
  - `active`
  - `awaiting_proof`
  - `awaiting_votes`
  - `won`
  - `lost`

## Key Screens

### Home / Dashboard

Displays:

- Active commitments
- Awaiting proof
- Awaiting votes
- Resolved commitments

Each card includes:

- Title
- Stake
- Deadline
- Validator count
- Status
- Progress

### Create Commitment

Fields:

- Title
- Description
- Stake amount
- Deadline
- Proof type
- Validators

### Commitment Detail

Shows:

- Full commitment info
- Stake amount
- Deadline or countdown
- Proof section
- Validators
- Vote tally
- Activity timeline
- Resolution rule

### Submit Proof

Simple proof submission flow:

- Screenshot upload or placeholder
- Optional note
- Submit button

### Voting UI

Validators can:

- View proof
- Approve
- Reject
- See vote count and remaining voters

### Resolution State

Clear end states:

- Won
- Lost
- Awaiting proof
- Awaiting votes

## Design Direction

Pact should feel:

- Dark
- Serious
- Premium
- Credible
- Social
- Slightly competitive

Theme:

> Mission control for promises.

Visual style:

- Near-black or charcoal background
- Elevated dark cards
- Off-white primary text
- Muted gray secondary text
- Electric green or cobalt accent
- Muted red for fail states
- Clean typography
- Strong numeric hierarchy

Avoid:

- Crypto casino vibes
- Meme coin aesthetics
- Playful habit tracker visuals
- Neon overload
- Overdesigned glassmorphism

## Product Copy

- Put money behind your word.
- Awaiting your proof
- 2 of 3 validators approved
- Escrow ready to resolve
- Commitment completed

Tone should stay tight, modern, and product-like.

## Data Model

### User

- `id`
- `name`
- `avatar`

### Commitment

- `id`
- `title`
- `description`
- `stakeAmount`
- `deadline`
- `proofType`
- `status`
- `creator`
- `validators`
- `proof`
- `votes`
- `createdAt`

### ProofSubmission

- `image`
- `note`
- `submittedAt`

### Vote

- `validatorId`
- `decision`
- `votedAt`

## Local Development

Install backend dependencies:

```bash
cd backend
npm install
```

Install mobile dependencies:

```bash
cd mobile
npm install
```

Start the backend:

```bash
cd backend
npm run dev
```

Start the mobile app:

```bash
cd mobile
npm start
```

Build check:

```bash
cd backend
npm run build
```

Run focused backend tests:

```bash
cd backend
npm test
```

Reset the local Supabase database:

```bash
cd backend
npm run supabase:reset
```

## Environment

Create `backend/.env` with the backend settings used by `backend/src/lib/env.ts`.

Common values include:

```bash
PORT=5001
NODE_ENV=development
SUPABASE_URL=...
SUPABASE_SECRET_KEY=...
SOLANA_RPC_URL=https://api.devnet.solana.com
SOLANA_ENVIRONMENT=devnet
SOLANA_DEMO_TOKEN_MINT=DEMO_USDC_MOCK_MINT
ESCROW_MODE=mocked
ENABLE_DEV_ROUTES=true
```

### Seed Demo Users And Funds

Create or reuse a user:

```bash
curl -s -X POST http://127.0.0.1:5001/users/bootstrap \
  -H "Content-Type: application/json" \
  -d '{"name":"Ava","email":"ava@example.com"}'
```

Fund the user with demo stablecoins:

```bash
curl -s -X POST http://127.0.0.1:5001/dev/fund-wallet \
  -H "Content-Type: application/json" \
  -d '{"userId":"USER_ID_FROM_BOOTSTRAP","amount":100}'
```

## Demo Narrative

Recommended demo story:

1. Create a commitment: "Do 5 Leetcodes today"
2. Lock a small stake
3. Invite 3 friends
4. Submit screenshot proof
5. 2 friends approve
6. Commitment resolves successfully
7. Show final `won` state on the dashboard

## Success Criteria

A strong demo should make judges understand the product in under 10 seconds.

The demo should clearly show:

- A real commitment
- Money at stake
- Proof submission
- Friend validation
- A clear outcome

The product should feel polished and believable, even if some behavior is mocked.

## Build Philosophy

Optimize for:

- Speed
- Clarity
- Polish
- Demo value
- Tight scope
- Strong UX decisions

Prefer:

- Simple over scalable
- Elegant over clever
- Shippable over theoretical

## Status

Pact is currently a hackathon MVP in active development.

## Name

Pact is a private accountability app where users back commitments with a stake and let trusted friends verify follow-through.
