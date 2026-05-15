# contracts/

The Soroban smart contract that verifies Noir ZK proofs on-chain using Stellar's X-Ray cryptographic host functions.

## Files

| File | Purpose |
|---|---|
| `Cargo.toml` | Rust project manifest |
| `src/lib.rs` | Contract implementation |
| `tests/integration.rs` | Integration tests (require proof fixtures) |

## Contract API

| Function | Arguments | Returns | Description |
|---|---|---|---|
| `initialize` | `admin: Address, vk: Bytes` | `Result<(), Error>` | Set admin + VK (once) |
| `verify_proof` | `proof: Bytes, public_inputs: Bytes` | `Result<bool, Error>` | Verify a ZK proof |
| `update_vk` | `new_vk: Bytes` | `Result<(), Error>` | Update VK (admin only) |
| `verify_count` | — | `u64` | Total verifications |
| `admin` | — | `Result<Address, Error>` | Current admin |

## The X-Ray Host Function

```rust
let is_valid = env.crypto().verify_groth16_proof(&vk, &public_inputs, &proof);
```

This single line calls a Stellar host function introduced in the Protocol X-Ray upgrade that verifies a Groth16 proof in native code — no WASM crypto required.

## Build

```bash
stellar contract build
# Output: target/wasm32-unknown-unknown/release/zk_verifier.wasm
```

## Test

```bash
# Unit tests only
cargo test

# Integration tests (after generating fixtures)
bash ../scripts/generate-test-fixtures.sh
cargo test -- --include-ignored
```

## Deploy to Testnet

```bash
stellar contract deploy \
  --wasm target/wasm32-unknown-unknown/release/zk_verifier.wasm \
  --source YOUR_ACCOUNT \
  --network testnet
```

## Initialize After Deploy

```bash
# Convert VK file to hex
VK_HEX=$(xxd -p circuits/target/vk | tr -d '\n')

stellar contract invoke \
  --id CONTRACT_ID \
  --source YOUR_ACCOUNT \
  --network testnet \
  -- initialize \
  --admin YOUR_ACCOUNT_ADDRESS \
  --vk "$VK_HEX"
```
