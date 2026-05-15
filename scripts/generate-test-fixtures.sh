#!/usr/bin/env bash
# generate-test-fixtures.sh
#
# Generates proof fixtures for integration testing.
# Run this after installing nargo and bb (Barretenberg CLI).
#
# Usage: bash scripts/generate-test-fixtures.sh

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$SCRIPT_DIR/.."
CIRCUITS="$ROOT/circuits"
FIXTURES="$ROOT/contracts/tests/fixtures"

echo "==> Creating fixtures directory..."
mkdir -p "$FIXTURES"

echo "==> Compiling Noir circuit..."
cd "$CIRCUITS"
nargo compile

echo "==> Creating Prover.toml for test witness (age=25, min=18, max=120)..."
cat > Prover.toml << EOF
age = "25"
min_age = "18"
max_age = "120"
EOF

echo "==> Executing circuit to generate witness..."
nargo execute --witness-name test_witness

echo "==> Generating Groth16 proof..."
bb prove \
  -b ./target/age_range_proof.json \
  -w ./target/test_witness.gz \
  -o "$FIXTURES/proof"

echo "==> Writing verification key..."
bb write_vk \
  -b ./target/age_range_proof.json \
  -o "$FIXTURES/vk"

echo ""
echo "✅ Fixtures generated:"
ls -lh "$FIXTURES/"
echo ""
echo "You can now run: cd contracts && cargo test -- --include-ignored"
