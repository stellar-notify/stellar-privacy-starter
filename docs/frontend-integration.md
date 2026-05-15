# Frontend Integration Guide

## Overview

The frontend has two main library files:

| File | Purpose |
|---|---|
| `src/lib/zkProver.ts` | Generates ZK proofs in-browser using Noir + Barretenberg |
| `src/lib/stellarContract.ts` | Submits proofs to the Soroban contract via Freighter |

---

## Using the ZK Prover

```typescript
import { generateAgeRangeProof } from "@/lib/zkProver";

const proof = await generateAgeRangeProof(
  {
    age: 25,        // private — stays in browser
    min_age: 18,    // public — goes on-chain
    max_age: 120,   // public — goes on-chain
  },
  "/circuits/age_range_proof.json",
  (status) => {
    // Progress callback
    console.log(`[${status.stage}] ${status.message}`);
  }
);

console.log(proof.proofHex);        // 0x1234...
console.log(proof.publicInputsHex); // 0x00000012...
```

### Proof Generation Stages

| Stage | Description |
|---|---|
| `compiling` | Loading circuit artifact + initializing Barretenberg WASM |
| `witnessing` | Executing circuit to produce a satisfying witness |
| `proving` | Generating Groth16 proof (CPU-intensive, 5–30s) |
| `done` | Proof is ready |
| `error` | Something went wrong |

---

## Setting Up the Circuit Artifact

The `age_range_proof.json` file (output of `nargo compile`) must be accessible from the frontend:

```bash
# After compiling the circuit:
mkdir -p frontend/public/circuits
cp circuits/target/age_range_proof.json frontend/public/circuits/
```

The file is served statically. It contains ACIR bytecode (~50KB) — safe to expose publicly.

---

## Using the Stellar Contract Client

```typescript
import { submitProofOnChain, getWalletStatus } from "@/lib/stellarContract";

// Check wallet
const wallet = await getWalletStatus();
if (!wallet.connected) {
  // Show "Install Freighter" prompt
}

// Submit proof
const result = await submitProofOnChain(
  proof.proofHex,
  proof.publicInputsHex
);

if (result.success && result.valid) {
  console.log(`Verified! Tx: ${result.txHash}`);
} else {
  console.error(result.error);
}
```

---

## Freighter Wallet Setup

1. Install Freighter: [freighter.app](https://freighter.app)
2. Set network to **Testnet** in Freighter settings
3. Fund your testnet account via [Stellar Friendbot](https://friendbot.stellar.org)

---

## COOP/COEP Headers

Barretenberg uses SharedArrayBuffer for multi-threading, which requires:

```
Cross-Origin-Embedder-Policy: require-corp
Cross-Origin-Opener-Policy: same-origin
```

These are already set in `next.config.ts`. If deploying elsewhere, ensure these headers are present.

---

## Proof Generation Time

| Hardware | Approximate Time |
|---|---|
| M2 MacBook | ~5–8 seconds |
| Modern Windows laptop | ~10–15 seconds |
| Low-end machine | ~20–30 seconds |

Proof generation is CPU-bound and runs entirely in the browser. Show a progress indicator.
