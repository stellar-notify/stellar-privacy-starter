# Architecture Deep Dive

## Overview

`stellar-privacy-starter` connects three distinct layers into a working ZK application:

```
Browser                     Blockchain
┌──────────────────────┐    ┌──────────────────────────┐
│  Next.js Frontend    │    │  Stellar Testnet/Mainnet  │
│                      │    │                           │
│  ┌────────────────┐  │    │  ┌─────────────────────┐  │
│  │  Noir Circuit  │  │    │  │  Soroban Contract   │  │
│  │ (compiled WASM)│  │    │  │   zk-verifier       │  │
│  └───────┬────────┘  │    │  │                     │  │
│          │ witness   │    │  │  verify_groth16_    │  │
│  ┌───────▼────────┐  │    │  │  proof() ← X-Ray   │  │
│  │  Barretenberg  │  │    │  └─────────────────────┘  │
│  │  (bb.js WASM)  │  │    │                           │
│  └───────┬────────┘  │    └──────────────────────────┘
│          │ proof     │               ▲
│  ┌───────▼────────┐  │    sign & submit
│  │  Freighter     │──┼──────────────┘
│  │  Wallet        │  │
│  └────────────────┘  │
└──────────────────────┘
```

## Layer 1: Noir Circuit

**Location:** `circuits/src/main.nr`

The circuit is a program that expresses constraints. Compiling it produces:

- `age_range_proof.json` — the circuit artifact (ACIR bytecode + ABI)
- `vk` (after `bb write_vk`) — the verification key used by the contract

**Key concept:** The circuit has two types of inputs:
- `private` inputs (witness) — known only to the prover, never included in the proof
- `pub` inputs — included in the proof and visible to the verifier

## Layer 2: TypeScript Wrapper (`src/lib/zkProver.ts`)

The TypeScript library loads the compiled circuit artifact and:

1. **Creates a witness** using `@noir-lang/noir_js` — runs the circuit with your private inputs to produce a satisfying assignment
2. **Generates a Groth16 proof** using `@noir-lang/backend_barretenberg` — cryptographically proves the witness exists without revealing it
3. **Encodes public inputs** as 8 bytes (two u32 values, big-endian) for the Soroban contract

## Layer 3: Soroban Contract (`contracts/src/lib.rs`)

The contract:

1. Stores the verification key (set during `initialize()`)
2. Exposes `verify_proof(proof: Bytes, public_inputs: Bytes) → bool`
3. Calls `env.crypto().verify_groth16_proof()` — the X-Ray host function

### The X-Ray Host Function

The Protocol X-Ray upgrade added `verify_groth16_proof` as a native host function. This means:

- The cryptography runs in the Stellar validator, not in WASM
- No need to implement BN254 curve arithmetic in your contract
- Gas cost is predictable and low compared to custom WASM crypto

## Proof Generation Flow (Step by Step)

```
1. User enters age = 25 (private)
   min_age = 18, max_age = 120 (public)

2. noir_js.execute({ age: 25, min_age: 18, max_age: 120 })
   → witness: { _x0: 0x19 (25), _x1: 0x12 (18), _x2: 0x78 (120) }

3. barretenberg.generateProof(witness)
   → proof: Uint8Array (128-256 bytes of cryptographic data)
   → publicInputs: ["0x12", "0x78"]  (min_age, max_age as field elements)

4. Encode public inputs for Soroban:
   [18, 120] → 0x000000120000_0078 (8 bytes, big-endian)

5. Freighter signs: TransactionBuilder → invoke verify_proof(proof, public_inputs)

6. Contract calls: env.crypto().verify_groth16_proof(&vk, &public_inputs, &proof)
   → true (proof is valid for these public inputs)

7. Frontend shows: ✅ Age verified on-chain
```

## Security Properties

| Property | Guarantee |
|---|---|
| Privacy | The age value never appears on-chain or in the proof |
| Soundness | An invalid proof (wrong age) cannot pass verification |
| Completeness | A valid proof always verifies on-chain |
| Binding | Public inputs (min_age, max_age) are committed in the proof |

## What X-Ray Changed

Before X-Ray: ZK proof verification on Stellar required either:
- Off-chain verification only (trust-based)
- Re-implementing BN254 arithmetic in Soroban (expensive, error-prone)

After X-Ray: One line: `env.crypto().verify_groth16_proof(&vk, &pub_inputs, &proof)`
