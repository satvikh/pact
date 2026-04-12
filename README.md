# Pact

Put money behind your word.

Pact is a hackathon accountability app where users create commitments, lock a small demo stake, submit proof, and let a private circle of friends validate whether they followed through.

This repo is a monorepo with three clear parts:

- `mobile/`: Expo mobile client
- `backend/`: Fastify API and business logic
- `supabase/`: schema, local Supabase config, and migrations

## Current Architecture

Pact now uses **Auth0 as the only login system**.

- **Auth0** handles signup, login, logout, sessions, password reset, and identity.
- **Backend** verifies Auth0 bearer tokens, resolves the authenticated app user, and enforces protected business actions.
- **Supabase** remains the database and app-data layer for users, wallets, circles, commitments, votes, proofs, and demo escrow state.

This repo uses the **backend-centric** architecture:

1. The mobile app signs in with Auth0.
2. The mobile app sends an Auth0 access token to the backend.
3. The backend validates the JWT using Auth0 issuer, audience, signature, and expiration.
4. The backend maps the Auth0 `sub` claim to `public.users.auth0_sub`.
5. The backend uses Supabase service-role access for business data.

Supabase Third-Party Auth is **not configured in this repo today**, because the client does not directly access Supabase as the signed-in user.

## Identity Model

Auth0 is the source of truth for identity.

The app links Auth0 identities to its own user table with:

- `public.users.id`: app user id
- `public.users.auth0_sub`: durable Auth0 identity link

Authenticated user bootstrap works in this order:

1. find user by `auth0_sub`
2. if not found, find exact email match and backfill `auth0_sub`
3. otherwise create a new app user row
4. ensure the app wallet exists

## Implemented Backend Endpoints

### Public

- `GET /health`

### Authenticated

- `GET /auth/me`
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

Old bootstrap-style identity endpoints were removed. The backend no longer trusts client-supplied `userId`, `creatorId`, or `validatorId` for protected actions.

## Commitment Flow

The current MVP lifecycle is intentionally direct:

1. Authenticated user creates a commitment with 2 to 3 validators.
2. The creator locks a `DEMO_USDC` stake in mocked escrow.
3. Commitment moves to `awaiting_proof`.
4. Creator submits screenshot proof.
5. Commitment moves to `awaiting_votes`.
6. Assigned validators vote `approve` or `reject`.
7. Resolution happens automatically once majority is determined, or when all votes are in.
8. `won` releases the stake back to the creator wallet; `lost` forfeits it.

## Local Development

### Install dependencies

```bash
cd /Users/suhaasgaddala/pact/backend
npm install

cd /Users/suhaasgaddala/pact/mobile
npm install
```

### Backend env

Create `/Users/suhaasgaddala/pact/backend/.env` from `/Users/suhaasgaddala/pact/backend/.env.example`.

Required values:

```bash
PORT=5001
NODE_ENV=development
SUPABASE_URL=...
SUPABASE_SECRET_KEY=...
AUTH0_ISSUER_BASE_URL=https://your-tenant.us.auth0.com/
AUTH0_AUDIENCE=https://api.your-app.example
SOLANA_RPC_URL=https://api.devnet.solana.com
SOLANA_ENVIRONMENT=devnet
SOLANA_DEMO_TOKEN_MINT=DEMO_USDC_MOCK_MINT
ESCROW_MODE=mocked
ENABLE_DEV_ROUTES=true
```

### Mobile env

Create `/Users/suhaasgaddala/pact/mobile/.env` from `/Users/suhaasgaddala/pact/mobile/.env.example`.

Required values:

```bash
EXPO_PUBLIC_AUTH0_DOMAIN=your-tenant.us.auth0.com
EXPO_PUBLIC_AUTH0_CLIENT_ID=your-auth0-native-client-id
EXPO_PUBLIC_AUTH0_AUDIENCE=https://api.your-app.example
EXPO_PUBLIC_API_BASE_URL=http://127.0.0.1:5001
```

### Supabase migration reset

```bash
cd /Users/suhaasgaddala/pact/backend
npm run supabase:reset
```

### Start the backend

```bash
cd /Users/suhaasgaddala/pact/backend
npm run dev
```

### Start the mobile app

The mobile app uses `react-native-auth0`, so use a dev build rather than Expo Go.

```bash
cd /Users/suhaasgaddala/pact/mobile
npx expo prebuild
npx expo run:ios
# or
npx expo run:android
npm run dev-client
```

## Code Verification

### Backend build

```bash
cd /Users/suhaasgaddala/pact/backend
npm run build
```

### Backend tests

```bash
cd /Users/suhaasgaddala/pact/backend
SUPABASE_URL=http://localhost:54321 \
SUPABASE_SECRET_KEY=test-secret \
AUTH0_ISSUER_BASE_URL=https://tenant.example.auth0.com/ \
AUTH0_AUDIENCE=https://api.pact.test \
npx tsx --test test/*.test.ts
```

### Mobile typecheck

```bash
cd /Users/suhaasgaddala/pact/mobile
npx tsc --noEmit
```

## Important Manual Setup Still Required

The repo code is structured for Auth0, but Auth0 dashboard setup must still be completed before end-to-end login works:

- create the Auth0 Native Application
- create the Auth0 API and audience
- configure callback URLs and logout URLs
- enable the intended Auth0 database connection for email/password login
- optionally enable refresh token rotation

The mobile app currently assumes:

- iOS bundle identifier: `com.pact.app`
- Android package: `com.pact.app`

Typical callback/logout URLs for this setup are:

- `com.pact.app.auth0://YOUR_AUTH0_DOMAIN/ios/com.pact.app/callback`
- `com.pact.app.auth0://YOUR_AUTH0_DOMAIN/android/com.pact.app/callback`

Those dashboard steps are intentionally separate from the repo so we can finish code first, then complete dashboard configuration and end-to-end testing afterward.

## Product Summary

Pact is a private accountability app where users back commitments with a stake and let trusted friends verify follow-through.

It should feel:

- dark
- serious
- premium
- credible
- social
- slightly competitive
