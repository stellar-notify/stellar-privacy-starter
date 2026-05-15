# circuits/

This directory contains the Noir zero-knowledge circuit for the age-range proof.

## What is Noir?

[Noir](https://noir-lang.org) is a Rust-like domain-specific language for writing ZK circuits. Circuits define constraints over inputs — some private, some public — that a prover must satisfy to generate a valid proof.

## Files

| File | Purpose |
|---|---|
| `Nargo.toml` | Noir project manifest |
| `src/main.nr` | The age-range proof circuit |
| `target/` | Compiled circuit artifacts (git-ignored) |

## Commands

```bash
# Run circuit tests
nargo test

# Compile circuit → target/age_range_proof.json
nargo compile

# Execute circuit with a witness (for proof generation)
nargo execute --witness-name my_witness

# Generate verification key (needed by the Soroban contract)
bb write_vk -b ./target/age_range_proof.json -o ./target/vk

# Generate proof (for local testing)
bb prove -b ./target/age_range_proof.json -w ./target/my_witness.gz -o ./target/proof

# Verify proof locally (before on-chain)
bb verify -k ./target/vk -p ./target/proof
```

## The Circuit Explained

```noir
fn main(
    age: u32,         // PRIVATE — the prover's actual age (never revealed)
    min_age: pub u32, // PUBLIC  — lower bound (e.g., 18)
    max_age: pub u32, // PUBLIC  — upper bound (e.g., 120)
) {
    assert(age >= min_age);
    assert(age <= max_age);
}
```

The ZK proof proves satisfiability of these constraints without leaking `age`.

## Writing Your Own Circuit

See [../docs/custom-circuits.md](../docs/custom-circuits.md) for a step-by-step guide.
