/**
 * zkProver.ts
 *
 * TypeScript wrapper for generating Groth16 ZK proofs using:
 * - @noir-lang/noir_js  — executes the Noir circuit to produce a witness
 * - @noir-lang/backend_barretenberg — generates the actual proof via bb.js
 *
 * This is the "glue layer" between the Noir circuit and the Soroban contract.
 */

import { Noir } from "@noir-lang/noir_js";
import { BarretenbergBackend } from "@noir-lang/backend_barretenberg";

// ─── Types ───────────────────────────────────────────────────────────────────

export interface AgeRangeInputs {
  /** The prover's actual age (PRIVATE — never leaves the browser) */
  age: number;
  /** Lower bound (PUBLIC — visible on-chain) */
  min_age: number;
  /** Upper bound (PUBLIC — visible on-chain) */
  max_age: number;
}

export interface GeneratedProof {
  /** Proof bytes as hex string (submit to Soroban contract) */
  proofHex: string;
  /** Public inputs encoded as hex (submit alongside proof) */
  publicInputsHex: string;
  /** Raw proof bytes */
  proofBytes: Uint8Array;
  /** Public inputs as [min_age, max_age] */
  publicInputs: [number, number];
}

export interface ProofGenerationStatus {
  stage: "compiling" | "witnessing" | "proving" | "done" | "error";
  message: string;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

/**
 * Encode two u32 values as an 8-byte big-endian Uint8Array.
 * This is the public inputs format expected by the Soroban contract.
 */
function encodePublicInputs(min_age: number, max_age: number): Uint8Array {
  const buf = new Uint8Array(8);
  const view = new DataView(buf.buffer);
  view.setUint32(0, min_age, false); // big-endian
  view.setUint32(4, max_age, false);
  return buf;
}

/**
 * Convert a Uint8Array to a 0x-prefixed hex string.
 */
export function toHex(bytes: Uint8Array): string {
  return (
    "0x" +
    Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("")
  );
}

/**
 * Fetch the compiled Noir circuit artifact from /public/circuits/.
 * The artifact (age_range_proof.json) is produced by `nargo compile`.
 */
async function fetchCircuit(circuitPath: string): Promise<object> {
  const res = await fetch(circuitPath);
  if (!res.ok) {
    throw new Error(
      `Failed to fetch circuit artifact at ${circuitPath}: ${res.status} ${res.statusText}\n` +
        `Make sure you copied circuits/target/age_range_proof.json → frontend/public/circuits/age_range_proof.json`
    );
  }
  return res.json();
}

// ─── Main Export ─────────────────────────────────────────────────────────────

/**
 * Generate a Groth16 ZK proof for the age-range circuit.
 *
 * @param inputs   - The private age and public range bounds
 * @param circuitPath - Path to the compiled circuit JSON (default: from env)
 * @param onStatus - Optional callback for progress updates
 *
 * @returns GeneratedProof with hex-encoded proof and public inputs
 *
 * @example
 * const proof = await generateAgeRangeProof(
 *   { age: 25, min_age: 18, max_age: 120 },
 *   '/circuits/age_range_proof.json',
 *   (s) => console.log(s.message)
 * );
 */
export async function generateAgeRangeProof(
  inputs: AgeRangeInputs,
  circuitPath: string = process.env.NEXT_PUBLIC_CIRCUIT_PATH ??
    "/circuits/age_range_proof.json",
  onStatus?: (status: ProofGenerationStatus) => void
): Promise<GeneratedProof> {
  const emit = (
    stage: ProofGenerationStatus["stage"],
    message: string
  ): void => {
    onStatus?.({ stage, message });
  };

  // 1. Load circuit artifact
  emit("compiling", "Loading circuit artifact...");
  const circuit = await fetchCircuit(circuitPath);

  // 2. Initialize Barretenberg backend (loads WASM, may take a moment)
  emit("compiling", "Initializing proving backend (Barretenberg)...");
  const backend = new BarretenbergBackend(circuit as Parameters<typeof BarretenbergBackend>[0]);
  const noir = new Noir(circuit as Parameters<typeof Noir>[0]);

  // 3. Execute circuit — produces a witness satisfying all constraints
  emit("witnessing", "Executing circuit to generate witness...");
  const { witness } = await noir.execute({
    age: inputs.age,
    min_age: inputs.min_age,
    max_age: inputs.max_age,
  });

  // 4. Generate Groth16 proof from witness
  emit("proving", "Generating zero-knowledge proof (this may take 5–30s)...");
  const { proof, publicInputs } = await backend.generateProof(witness);

  // 5. Encode public inputs for Soroban
  const publicInputBytes = encodePublicInputs(inputs.min_age, inputs.max_age);

  emit("done", "Proof generated successfully!");

  return {
    proofHex: toHex(proof),
    publicInputsHex: toHex(publicInputBytes),
    proofBytes: proof,
    publicInputs: [inputs.min_age, inputs.max_age],
  };
}

/**
 * Verify a proof locally (in-browser, without going on-chain).
 * Useful for development and debugging.
 */
export async function verifyProofLocally(
  proof: Uint8Array,
  publicInputs: string[],
  circuitPath: string = process.env.NEXT_PUBLIC_CIRCUIT_PATH ??
    "/circuits/age_range_proof.json"
): Promise<boolean> {
  const circuit = await fetchCircuit(circuitPath);
  const backend = new BarretenbergBackend(circuit as Parameters<typeof BarretenbergBackend>[0]);
  return backend.verifyProof({ proof, publicInputs });
}
