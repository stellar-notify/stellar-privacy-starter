# stellar-privacy-starter

> **The `create-next-app` for Stellar ZK apps.** A complete boilerplate kit for building zero-knowledge privacy applications on Stellar using Noir circuits, Soroban smart contracts, and a TypeScript/Next.js frontend.

[![Stellar](https://img.shields.io/badge/Stellar-Soroban-7B2FBE?style=flat-square)](https://stellar.org)
[![Noir](https://img.shields.io/badge/Noir-ZK%20Circuits-FF6B35?style=flat-square)](https://noir-lang.org)
[![License: MIT](https://img.shields.io/badge/License-MIT-green?style=flat-square)](LICENSE)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen?style=flat-square)](CONTRIBUTING.md)

---

## Why This Exists

The **Protocol X-Ray upgrade** (January 2026) introduced cryptographic primitives that let Soroban contracts verify zero-knowledge proofs using Noir circuits — but community tooling is nearly nonexistent. This kit bridges that gap.

**SDF named privacy and ZK as their primary strategic direction at Meridian 2025.** This starter kit is your on-ramp.

---

## What's Inside

```
stellar-privacy-starter/
├── circuits/          # Noir ZK circuit (age-range proof example)
├── contracts/         # Soroban contract that verifies the ZK proof
├── frontend/          # Next.js 15 app with TypeScript ZK proof submission
└── docs/             # Architecture, setup guides, and tutorials
```

### The Stack

| Layer | Technology |
|---|---|
| ZK Circuits | [Noir](https://noir-lang.org) (`nargo`) |
| Smart Contract | Soroban (Rust) on Stellar |
| Frontend | Next.js 15 + TypeScript |
| Proof Backend | Barretenberg (`bb`) via `@noir-lang/backend_barretenberg` |
| Wallet | Freighter Wallet (via `@stellar/freighter-api`) |

---

## The Example: Age-Range Proof

The included circuit proves **"I am over 18"** without revealing your actual age. This is a canonical ZK example that demonstrates:

1. A **Noir circuit** that checks a private input (your age) against a public threshold (18)
2. A **Soroban contract** that stores a Groth16 verification key and exposes a `verify_proof` function
3. A **TypeScript wrapper** that generates the proof in-browser and submits it to the contract
4. A **Next.js frontend** with a clean UI for end-to-end demonstration

---

## Quick Start

### Prerequisites

```bash
# Install Rust
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh

# Install Stellar CLI
cargo install --locked stellar-cli --features opt

# Install Nargo (Noir toolchain)
curl -L https://raw.githubusercontent.com/noir-lang/noirup/main/install | bash
noirup

# Install Barretenberg (bb)
curl -L https://raw.githubusercontent.com/AztecProtocol/aztec-packages/master/barretenberg/cpp/installation/install | bash

# Install Node.js >= 20
```

### 1. Clone and Install

```bash
git clone https://github.com/YOUR_ORG/stellar-privacy-starter.git
cd stellar-privacy-starter
cd frontend && npm install
```

### 2. Compile the Noir Circuit

```bash
cd circuits
nargo compile
bb write_vk -b ./target/age_range_proof.json -o ./target/vk
```

### 3. Build and Deploy the Soroban Contract

```bash
cd contracts
stellar contract build

# Deploy to testnet
stellar contract deploy \
  --wasm target/wasm32-unknown-unknown/release/zk_verifier.wasm \
  --source YOUR_ACCOUNT \
  --network testnet
```

### 4. Run the Frontend

```bash
cd frontend
cp .env.example .env.local
# Fill in CONTRACT_ID from step 3
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) — enter any age, generate a ZK proof, and verify it on-chain.

---

## Architecture Overview

```
User Input (private age)
        │
        ▼
  [Noir Circuit]  ──── generates ────▶  ZK Proof + Public Inputs
        │
        ▼
  [TypeScript Wrapper]
  - Compiles witness
  - Generates Groth16 proof via bb
  - Formats for Soroban
        │
        ▼
  [Freighter Wallet]  ──── signs ────▶  Transaction
        │
        ▼
  [Soroban Contract]
  - Accepts proof bytes + public inputs
  - Calls verify_groth16_proof()  ◀── X-Ray primitive
  - Returns bool: valid/invalid
        │
        ▼
  Frontend shows result ✅ / ❌
```

---

## Documentation

- [Architecture Deep Dive](docs/architecture.md)
- [Writing Your Own Circuit](docs/custom-circuits.md)
- [Contract Integration Guide](docs/contract-integration.md)
- [Frontend Integration Guide](docs/frontend-integration.md)
- [Deployment Guide](docs/deployment.md)

---

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). All skill levels welcome — from circuit design to documentation improvements.

---

## License

MIT — see [LICENSE](LICENSE).

---

## Acknowledgements

Built on top of work from the Stellar Development Foundation, Aztec Protocol (Barretenberg), and the Noir community.
