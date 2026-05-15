# frontend/

Next.js 15 demo application for the stellar-privacy-starter kit.

## Stack

- **Next.js 15** (App Router)
- **TypeScript**
- **@noir-lang/noir_js** — circuit execution and witness generation
- **@noir-lang/backend_barretenberg** — Groth16 proof generation (Barretenberg WASM)
- **@stellar/freighter-api** — wallet connection and transaction signing
- **@stellar/stellar-sdk** — Soroban transaction builder and RPC client

## Setup

```bash
# Install dependencies
npm install

# Copy and fill environment variables
cp .env.example .env.local

# Copy compiled circuit artifact (after running nargo compile in circuits/)
mkdir -p public/circuits
cp ../circuits/target/age_range_proof.json public/circuits/

# Run dev server
npm run dev
```

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start dev server at http://localhost:3000 |
| `npm run build` | Production build |
| `npm run type-check` | TypeScript type check (no emit) |
| `npm run lint` | ESLint |

## Key Files

| File | Purpose |
|---|---|
| `src/lib/zkProver.ts` | ZK proof generation (Noir + Barretenberg) |
| `src/lib/stellarContract.ts` | Soroban contract interaction (Freighter) |
| `src/components/ZkDemoClient.tsx` | Main UI component |
| `src/app/page.tsx` | Route entry point |
| `next.config.ts` | Webpack WASM config + COOP/COEP headers |

## Important: COOP/COEP Headers

Barretenberg uses `SharedArrayBuffer` for multi-threading, which requires:
```
Cross-Origin-Embedder-Policy: require-corp
Cross-Origin-Opener-Policy: same-origin
```

These are set in `next.config.ts`. Without them, proof generation will fail.

## Freighter Wallet

Install from [freighter.app](https://freighter.app). Set to **Testnet** network in wallet settings. Fund your account via [Stellar Friendbot](https://friendbot.stellar.org).
