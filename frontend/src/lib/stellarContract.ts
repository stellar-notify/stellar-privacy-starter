/**
 * stellarContract.ts
 *
 * TypeScript wrapper for interacting with the deployed ZK Verifier Soroban
 * contract. Handles:
 * - Building the contract invocation transaction
 * - Signing via Freighter wallet
 * - Submitting and awaiting the result
 */

import {
  Contract,
  Networks,
  SorobanRpc,
  Transaction,
  TransactionBuilder,
  BASE_FEE,
  xdr,
  scValToNative,
  nativeToScVal,
} from "@stellar/stellar-sdk";
import { getPublicKey, signTransaction, isConnected } from "@stellar/freighter-api";

// ─── Config ──────────────────────────────────────────────────────────────────

const RPC_URL =
  process.env.NEXT_PUBLIC_STELLAR_RPC_URL ?? "https://soroban-testnet.stellar.org";

const NETWORK =
  process.env.NEXT_PUBLIC_STELLAR_NETWORK === "mainnet"
    ? Networks.PUBLIC
    : Networks.TESTNET;

const CONTRACT_ID = process.env.NEXT_PUBLIC_CONTRACT_ID ?? "";

// ─── Types ───────────────────────────────────────────────────────────────────

export interface VerifyResult {
  success: boolean;
  valid: boolean;
  txHash?: string;
  error?: string;
}

export interface WalletStatus {
  connected: boolean;
  publicKey?: string;
  error?: string;
}

// ─── Wallet Helpers ──────────────────────────────────────────────────────────

/**
 * Check if Freighter is installed and return the public key if connected.
 */
export async function getWalletStatus(): Promise<WalletStatus> {
  try {
    const connected = await isConnected();
    if (!connected) {
      return { connected: false };
    }
    const publicKey = await getPublicKey();
    return { connected: true, publicKey };
  } catch (err) {
    return {
      connected: false,
      error: err instanceof Error ? err.message : "Unknown wallet error",
    };
  }
}

// ─── Contract Interaction ────────────────────────────────────────────────────

/**
 * Submit a ZK proof to the Soroban verifier contract for on-chain verification.
 *
 * Flow:
 * 1. Build a Soroban transaction calling `verify_proof(proof, public_inputs)`
 * 2. Simulate it (dry-run) to get fee estimate and footprint
 * 3. Sign with Freighter
 * 4. Submit and await ledger confirmation
 * 5. Parse and return the boolean result
 *
 * @param proofHex        - 0x-prefixed hex proof bytes
 * @param publicInputsHex - 0x-prefixed hex public inputs (8 bytes: min_age + max_age as u32 BE)
 */
export async function submitProofOnChain(
  proofHex: string,
  publicInputsHex: string
): Promise<VerifyResult> {
  if (!CONTRACT_ID) {
    return {
      success: false,
      valid: false,
      error: "NEXT_PUBLIC_CONTRACT_ID is not set in .env.local",
    };
  }

  try {
    const server = new SorobanRpc.Server(RPC_URL, { allowHttp: false });
    const contract = new Contract(CONTRACT_ID);

    // Get caller's public key from Freighter
    const callerKey = await getPublicKey();
    const account = await server.getAccount(callerKey);

    // Convert hex strings to Bytes ScVals for Soroban
    const proofBytes = hexToBytes(proofHex);
    const publicInputBytes = hexToBytes(publicInputsHex);

    const proofScVal = xdr.ScVal.scvBytes(Buffer.from(proofBytes));
    const publicInputsScVal = xdr.ScVal.scvBytes(Buffer.from(publicInputBytes));

    // Build transaction
    const tx = new TransactionBuilder(account, {
      fee: BASE_FEE,
      networkPassphrase: NETWORK,
    })
      .addOperation(
        contract.call("verify_proof", proofScVal, publicInputsScVal)
      )
      .setTimeout(30)
      .build();

    // Simulate to get Soroban footprint + fee
    const simResult = await server.simulateTransaction(tx);

    if (SorobanRpc.Api.isSimulationError(simResult)) {
      return {
        success: false,
        valid: false,
        error: `Simulation failed: ${simResult.error}`,
      };
    }

    // Assemble (prepares the transaction with simulation results)
    const preparedTx = SorobanRpc.assembleTransaction(tx, simResult).build();

    // Sign with Freighter
    const signedXdr = await signTransaction(preparedTx.toXDR(), {
      network: process.env.NEXT_PUBLIC_STELLAR_NETWORK === "mainnet"
        ? "PUBLIC"
        : "TESTNET",
      networkPassphrase: NETWORK,
    });

    // Deserialize signed transaction
    const signedTx = TransactionBuilder.fromXDR(signedXdr, NETWORK) as Transaction;

    // Submit to network
    const sendResult = await server.sendTransaction(signedTx);

    if (sendResult.status === "ERROR") {
      return {
        success: false,
        valid: false,
        error: `Transaction error: ${JSON.stringify(sendResult.errorResult)}`,
      };
    }

    // Poll for confirmation
    const txHash = sendResult.hash;
    const confirmed = await pollForConfirmation(server, txHash);

    if (!confirmed.success) {
      return { success: false, valid: false, txHash, error: confirmed.error };
    }

    // Parse boolean return value from contract
    const returnVal = confirmed.returnValue;
    const isValid = returnVal ? (scValToNative(returnVal) as boolean) : false;

    return { success: true, valid: isValid, txHash };
  } catch (err) {
    return {
      success: false,
      valid: false,
      error: err instanceof Error ? err.message : "Unknown error",
    };
  }
}

// ─── Internal Helpers ────────────────────────────────────────────────────────

interface PollResult {
  success: boolean;
  returnValue?: xdr.ScVal;
  error?: string;
}

async function pollForConfirmation(
  server: SorobanRpc.Server,
  txHash: string,
  maxAttempts = 20,
  intervalMs = 2000
): Promise<PollResult> {
  for (let i = 0; i < maxAttempts; i++) {
    await sleep(intervalMs);

    const response = await server.getTransaction(txHash);

    if (response.status === SorobanRpc.Api.GetTransactionStatus.SUCCESS) {
      return {
        success: true,
        returnValue: response.returnValue,
      };
    }

    if (response.status === SorobanRpc.Api.GetTransactionStatus.FAILED) {
      return {
        success: false,
        error: `Transaction failed: ${JSON.stringify(response)}`,
      };
    }

    // Status is NOT_FOUND or still PENDING — keep polling
  }

  return { success: false, error: "Transaction confirmation timed out" };
}

function hexToBytes(hex: string): Uint8Array {
  const clean = hex.startsWith("0x") ? hex.slice(2) : hex;
  const bytes = new Uint8Array(clean.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
