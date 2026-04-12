# Pact

Put money behind your word.

Pact is a hackathon accountability app where users create commitments, lock a small demo
stake, submit proof, and let a private circle of friends validate whether they followed
through.

This repo is a monorepo with three parts:

- `mobile/`: Expo mobile client
- `backend/`: Fastify API and business logic
- `supabase/`: schema, local Supabase config, and migrations

## Current Architecture

Pact now uses **Supabase Auth as the only login system**.

- **Supabase Auth** handles signup, login, logout, sessions, and identity.
- **Backend** verifies Supabase bearer tokens, resolves the authenticated app user, and
  enforces protected business actions.
- **Supabase** also remains the database and app-data layer for users, wallets, circles,
  commitments, votes, proofs, and demo escrow state.

This repo uses the backend-centric architecture:

1. The mobile app signs in with Supabase email/password.
2. The mobile app sends a Supabase access token to the backend.
3. The backend validates the token through Supabase Auth.
4. The backend maps the Supabase auth user id to `public.users.supabase_auth_user_id`.
5. The backend uses Supabase service-role access for business data.

## Identity Model

Supabase Auth is the source of truth for identity.

The app links Supabase auth identities to its own user table with:

- `public.users.id`: app user id
- `public.users.supabase_auth_user_id`: durable Supabase identity link

The legacy `auth0_sub` column can be left in place temporarily during migration. The
runtime no longer reads it, but preserving it avoids destructive auth cutovers while
existing users move to Supabase.

Authenticated user bootstrap works in this order:

1. find user by `supabase_auth_user_id`
2. if not found, find exact email match and backfill `supabase_auth_user_id`
3. otherwise create a new app user row
4. ensure the app wallet exists

## Implemented Backend Endpoints

### Public

- `GET /health`

### Authenticated

- `GET /auth/me`
- `GET /users`
- `GET /wallets/me`
- `POST /commitments`
- `GET /commitments`
- `GET /commitments/:id`
- `POST /commitments/:id/submit-proof`
- `POST /commitments/:id/votes`
- `POST /commitments/:id/resolve`
- `POST /circles`
- `GET /circles`
- `GET /circles/:circleId`
- `POST /dev/fund-wallet`
- `POST /dev/reset-demo`

Old bootstrap-style identity endpoints were removed. The backend no longer trusts
client-supplied `userId`, `creatorId`, or `validatorId` for protected actions.

## Commitment Flow

The current MVP lifecycle is intentionally direct:

1. Authenticated user creates a commitment with 2 to 3 validators.
2. The creator locks a demo stake in escrow.
3. Commitment moves to `awaiting_proof`.
4. Creator submits screenshot proof.
5. Commitment moves to `awaiting_votes`.
6. Assigned validators vote `approve` or `reject`.
7. Resolution happens automatically once majority is determined, or when all votes are in.
8. `won` releases the stake back to the creator wallet; `lost` forfeits it.

Resolved or cancelled commitments cannot receive more votes.

## Demo Token Flow

Pact is not a trading app. The MVP supports one demo stablecoin flow:

- Symbol: `DEMO_USDC`
- Environments: `devnet` or `localnet`
- Default mint placeholder: `DEMO_USDC_MOCK_MINT`
- Default escrow mode: `mocked`

Use `POST /dev/fund-wallet` with `ENABLE_DEV_ROUTES=true` to ensure the authenticated
user wallet has enough demo balance before creating a commitment. Repeating the same
request is safe.

To mint real devnet SPL `DEMO_USDC` that appears on Solscan, run the wallet seed script
from `backend/`:

```bash
npm run seed:wallets
```

If the seed script creates a real mint and you want stake locking to use real SPL token
movement, set:

```bash
ESCROW_MODE=spl_token
SOLANA_DEMO_TOKEN_MINT=<real-devnet-mint-from-seed-script>
SOLANA_SERVER_KEYPAIR_PATH=.devnet-server-keypair.json
```

## Local Setup

### Backend

Copy `backend/.env.example` to `.env` and set:

- Supabase URL and service-role key

### Mobile

Copy `mobile/.env.example` to `.env` and set:

- `EXPO_PUBLIC_SUPABASE_URL`
- `EXPO_PUBLIC_SUPABASE_ANON_KEY`
- `EXPO_PUBLIC_API_BASE_URL`
- `EXPO_PUBLIC_DATA_SOURCE=api`

The mobile app signs in directly with Supabase email/password, then uses the returned
session token for backend requests.
