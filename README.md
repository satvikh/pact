# Pact - 1st @ HackSMU Solana Track

Put money behind your word.

Pact is a social accountability app for commitments with real stakes. A user creates a
pact, names trusted validators, submits proof when the work is done, and the group votes
on whether the commitment was kept.

Stakes and escrow are done with Solana.

## What It Does

- Create commitments with a title, deadline, stake amount, and private validator group.
- Organize commitments inside circles.
- Authenticate with Supabase email/password.
- Lock and track stake through the backend escrow layer.
- Upload proof images for validator review.
- Resolve commitments automatically when a voting majority is reached.
- Show wallet, circle, validator, and commitment state in the mobile app.

## Repository Layout

```text
pact/
  backend/    Fastify API, Supabase service access, auth verification, escrow logic
  mobile/     Expo Router app for iOS, Android, and web
  supabase/   Local Supabase config and database migrations
```

## Architecture

Pact uses Supabase for identity and data storage, with the backend enforcing all protected
business actions.

1. The mobile app signs in through Supabase Auth.
2. Supabase returns a user session and access token.
3. The mobile app sends that token to the Fastify backend.
4. The backend verifies the token with Supabase Auth.
5. The backend maps the Supabase identity to `public.users.supabase_auth_user_id`.
6. The backend reads and writes business data with Supabase service-role access.

The client never supplies trusted `userId`, `creatorId`, or `validatorId` values for
protected actions. Those are derived from the authenticated token on the backend.

## Core Flow

1. A signed-in user creates a pact and uses the other members of a circle as validators.
2. The backend creates or checks the user wallet and records the escrow state.
3. The pact enters `awaiting_proof`.
4. The creator uploads proof and optional notes.
5. The pact enters `awaiting_votes`.
6. Assigned validators vote `approve` or `reject`.
7. The backend resolves the pact as soon as approval or rejection has a majority.
8. A `won` pact releases the stake; a `lost` pact forfeits it.

Resolved and cancelled commitments cannot receive more votes.

## Fresh local demo

Use Node 24, Docker and the Supabase CLI (tested configuration in CI, v2.89.1).
From the repository root, use a fresh disposable database and synthetic proof only.

```bash
supabase start -x studio,edge-runtime,logflare,vector,realtime,imgproxy,postgres-meta,supavisor
cd backend
npm ci
node scripts/local.mjs
npm run build
npm test
npm run integration
npm start
```

The setup helper writes ignored backend and mobile .env files once. Never replace
the wallet encryption key for an existing database. Legacy Base64 wallets are
unsupported. Keep old environments isolated and reconcile any existing stakes
before retiring them.

In another terminal run `cd mobile && npm ci && npm run web`. Open
http://localhost:8081 in two independent browser profiles. Sign up twice. Create
a circle under Settings, get its invite code and join from the other profile.
Use + to stake 10 of the initial 100 mock tokens. Upload a synthetic photo and
review from the other account. Approval returns the 10, rejection leaves 90.
For a repeatable UI check run `npx playwright install chromium` and
`node test/browser.mjs` from backend with both services running. Use
`CHROMIUM_PATH` for a system Chromium. For a device, change both public service
URLs to reachable LAN addresses.

## Hosted demo and devnet

Use a dedicated empty Supabase project, apply all migrations in order, set Auth
site URL and confirmation redirects, and keep proof-evidence private. Configure
the backend from backend/.env.example with the service key, an independent
32-byte hex wallet key in a secret store and the exact web origin. Run npm start
on an always-on Node host so the ten-second reconciliation loop runs. Build
mobile with npm run build:web and serve dist with SPA fallback. Only the API
URL, Supabase URL and public client key are needed in the Expo environment.

For SPL use an isolated database, disposable devnet fee payer and six-decimal
test mint only. Set SOLANA_SERVER_KEYPAIR_PATH to a protected file outside
Git. From a trusted development environment run npm run seed:wallets with a
devnet-funded payer to create the mint. Set SOLANA_DEMO_TOKEN_MINT and
ESCROW_MODE=spl_token on the host before creating circles. Seed the disposable
accounts after signup with the same mint and payer, before staking. The seed
script tops up every wallet, so never run during a demo or on a shared project.
No HTTP funding or reset endpoints are mounted. Verify the cluster and mint via
GET /health. Check escrow.lockSignature and escrow.refundSignature in the
participant response on Solana Explorer with cluster=devnet. A forfeit leaves
tokens in the circle vault, so there is only the original lock receipt.

The creator can edit or cancel for a refund before the deadline and before proof.
Missed proof or a fully voted tie forfeits. With incomplete voting and no
majority the stake is refunded 24 hours after the proof deadline. Identical
creation payloads with the same validators reuse the original pact. Pending
transfers retry the same signed bytes. A finalized error cancels a failed lock
or permits another refund attempt. If an expired signature cannot be found,
the transaction stays pending for operator review. Verify signature history
and balances with an archival RPC before any intervention. Never reset the
database or send a replacement on an ambiguous result.

## Backend API

Public:

- `GET /health`
- `GET /invites/:code`

Authenticated:

- `GET /auth/me`
- `GET /users`
- `GET /wallets/me`
- `POST /circles`
- `GET /circles`
- `GET /circles/:circleId`
- `POST /circles/:circleId/invites`
- `POST /invites/:code/accept`
- `POST /commitments`
- `GET /commitments`
- `GET /commitments/:id`
- `POST /commitments/:id/proof-image`
- `POST /commitments/:id/submit-proof`
- `POST /commitments/:id/votes`
- `POST /commitments/:id/resolve`
- `POST /commitments/:id/cancel`
- `POST /commitments/:id/edit`

The mobile app should not need to call `POST /commitments/:id/resolve` for normal voting.
Casting a vote already triggers automatic resolution when the result is mathematically
decided.

## Verification

Backend npm test runs unit tests. npm run integration uses local Supabase with
separate Auth users, real Storage and Postgres, and runs both mocked escrow
and SPL transactions in LiteSVM. The latter simulates RPC loss and does not
produce devnet receipts. For Expo run npx tsc --noEmit and npm run build:web.

To repeat the integration suite on **real devnet** instead, stop the local
API first, use a fresh local Supabase instance, configure the funded payer
and mint above, then run `PACT_RUN_DEVNET=yes npm run integration` from backend.
It funds only the new synthetic creator, prints public Explorer links and
checks the final vault balance. This opt-in test spends devnet SOL for rent
and fees. Do not run on a shared database.
