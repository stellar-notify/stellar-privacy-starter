# Writing Your Own Noir Circuit

This guide walks you through replacing the age-range example with your own ZK circuit.

## Step 1: Understand the Circuit Structure

Every Noir circuit has a `main` function. Inputs without `pub` are private (witness). Inputs with `pub` are public (included in proof and visible on-chain).

```noir
fn main(
    secret_value: Field,     // private — never revealed
    public_hash: pub Field,  // public  — included in proof
) {
    // Your constraints here
    assert(secret_value != 0);
    // Add custom logic...
}
```

## Step 2: Create a New Circuit

```bash
cd circuits

# Create a new Nargo project (or edit src/main.nr directly)
# For multiple circuits, create subdirectories:
mkdir -p src/my_circuit
```

## Step 3: Common Patterns

### Membership Proof (is value in set?)

```noir
fn main(
    secret: Field,
    allowed_set: pub [Field; 5],
) {
    let mut found = false;
    for i in 0..5 {
        if secret == allowed_set[i] {
            found = true;
        }
    }
    assert(found, "Secret not in allowed set");
}
```

### Hash Preimage Proof (know the preimage of a hash?)

```noir
use dep::std::hash::pedersen_hash;

fn main(
    preimage: Field,
    expected_hash: pub Field,
) {
    let computed = pedersen_hash([preimage]);
    assert(computed == expected_hash, "Hash mismatch");
}
```

### Balance Proof (account balance > threshold?)

```noir
fn main(
    balance: u64,
    minimum: pub u64,
) {
    assert(balance >= minimum, "Insufficient balance");
}
```

## Step 4: Update Public Inputs Encoding

The TypeScript wrapper encodes public inputs as bytes. Update `encodePublicInputs` in `src/lib/zkProver.ts` to match your circuit's public inputs:

```typescript
// For a circuit with public_hash: Field (32 bytes)
function encodePublicInputs(hash: Uint8Array): Uint8Array {
    return hash; // 32 bytes
}
```

## Step 5: Update the Soroban Contract

Change the public inputs validation in `contracts/src/lib.rs`:

```rust
// Original: 8 bytes (two u32 values)
if public_inputs.len() != 8 { ... }

// New: 32 bytes (one field element)
if public_inputs.len() != 32 { ... }
```

## Step 6: Regenerate the Verification Key

Whenever you change the circuit, you must regenerate the VK and re-initialize the contract:

```bash
nargo compile
bb write_vk -b ./target/your_circuit.json -o ./target/vk
# Then call update_vk() on the contract (admin only)
```

## Noir Standard Library

Noir ships with useful primitives:

| Import | Functions |
|---|---|
| `dep::std::hash` | `pedersen_hash`, `sha256`, `blake2s` |
| `dep::std::merkle` | `compute_merkle_root` |
| `dep::std::ecdsa_secp256k1` | `verify_signature` |
| `dep::std::schnorr` | `verify_signature` |

## Resources

- [Noir Language Reference](https://noir-lang.org/docs)
- [Noir by Example](https://noir-by-example.org)
- [Awesome Noir](https://github.com/noir-lang/awesome-noir)
