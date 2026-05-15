# Contract Integration Guide

## Deploying the Contract

### Prerequisites

```bash
# Install Stellar CLI
cargo install --locked stellar-cli --features opt

# Create a testnet account
stellar keys generate --global alice --network testnet
stellar keys fund alice --network testnet
```

### Build

```bash
cd contracts
stellar contract build
# Output: target/wasm32-unknown-unknown/release/zk_verifier.wasm
```

### Deploy

```bash
CONTRACT_ID=$(stellar contract deploy \
  --wasm target/wasm32-unknown-unknown/release/zk_verifier.wasm \
  --source alice \
  --network testnet)

echo "Contract ID: $CONTRACT_ID"
# Save this — you need it for NEXT_PUBLIC_CONTRACT_ID
```

### Initialize

After deploying, you must call `initialize` with your admin address and the verification key:

```bash
# Get your admin address
ADMIN=$(stellar keys address alice)

# Read the VK file as bytes (from compiled circuit)
# The VK is at: circuits/target/vk
# You need to pass it as a Soroban Bytes value

stellar contract invoke \
  --id $CONTRACT_ID \
  --source alice \
  --network testnet \
  -- initialize \
  --admin $ADMIN \
  --vk $(cat circuits/target/vk | xxd -p | tr -d '\n')
```

---

## Contract Functions Reference

### `initialize(admin, vk)`

Sets up the contract. Can only be called once.

- `admin`: `Address` — account that can update the VK
- `vk`: `Bytes` — verification key from `bb write_vk`

### `verify_proof(proof, public_inputs)`

Verifies a Groth16 ZK proof.

- `proof`: `Bytes` — proof bytes from `bb prove` / `barretenberg.generateProof()`
- `public_inputs`: `Bytes` — 8 bytes (min_age u32 BE + max_age u32 BE)
- Returns: `bool` — true if valid

### `update_vk(new_vk)`

Admin-only. Update the verification key (needed when circuit changes).

### `verify_count()`

Returns `u64` — total number of `verify_proof` calls (valid + invalid).

### `admin()`

Returns the admin `Address`.

---

## The X-Ray Host Function

```rust
let is_valid = env.crypto().verify_groth16_proof(&vk, &public_inputs, &proof);
```

This is the core of the entire system. The `verify_groth16_proof` function was added to the Stellar host environment in the Protocol X-Ray upgrade (January 2026). It performs BN254 pairing checks natively in the validator.

**Why this matters:**
- No WASM arithmetic for curve operations
- Consistent gas cost regardless of circuit complexity (beyond the proof size)
- The same interface works for any Groth16 proof (not just Noir circuits)

---

## Updating the Contract After Circuit Changes

1. Recompile circuit: `nargo compile`
2. Regenerate VK: `bb write_vk -b ./target/your_circuit.json -o ./target/vk`
3. Call `update_vk` (requires admin auth):

```bash
stellar contract invoke \
  --id $CONTRACT_ID \
  --source alice \
  --network testnet \
  -- update_vk \
  --new-vk $(cat circuits/target/vk | xxd -p | tr -d '\n')
```

---

## Viewing Events

Every `verify_proof` call emits either `VERIFIED` or `REJECTED` with the proof's SHA-256 hash:

```bash
stellar events \
  --contract-id $CONTRACT_ID \
  --network testnet \
  --start-ledger LEDGER_NUMBER
```
