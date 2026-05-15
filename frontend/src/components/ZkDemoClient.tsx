"use client";

import { useState, useCallback } from "react";
import { generateAgeRangeProof, type ProofGenerationStatus } from "@/lib/zkProver";
import { submitProofOnChain, getWalletStatus } from "@/lib/stellarContract";

// ─── Types ───────────────────────────────────────────────────────────────────

type AppStage =
  | "idle"
  | "connecting-wallet"
  | "generating-proof"
  | "submitting"
  | "verified"
  | "rejected"
  | "error";

interface ProofState {
  proofHex: string;
  publicInputsHex: string;
  txHash?: string;
}

// ─── Component ───────────────────────────────────────────────────────────────

export default function ZkDemoClient() {
  const [age, setAge] = useState<string>("");
  const [stage, setStage] = useState<AppStage>("idle");
  const [statusMessage, setStatusMessage] = useState<string>("");
  const [proof, setProof] = useState<ProofState | null>(null);
  const [walletKey, setWalletKey] = useState<string>("");
  const [error, setError] = useState<string>("");

  const MIN_AGE = 18;
  const MAX_AGE = 120;

  const handleStatusUpdate = useCallback((s: ProofGenerationStatus) => {
    setStatusMessage(s.message);
  }, []);

  const handleRun = async () => {
    setError("");
    const ageNum = parseInt(age, 10);
    if (isNaN(ageNum) || ageNum < 1 || ageNum > 150) {
      setError("Please enter a valid age between 1 and 150.");
      return;
    }

    try {
      // 1. Check wallet
      setStage("connecting-wallet");
      setStatusMessage("Connecting to Freighter wallet...");
      const wallet = await getWalletStatus();
      if (!wallet.connected || !wallet.publicKey) {
        setError(
          "Freighter wallet not found. Install it from freighter.app and connect to Testnet."
        );
        setStage("idle");
        return;
      }
      setWalletKey(wallet.publicKey);

      // 2. Generate proof
      setStage("generating-proof");
      const generated = await generateAgeRangeProof(
        { age: ageNum, min_age: MIN_AGE, max_age: MAX_AGE },
        undefined,
        handleStatusUpdate
      );
      setProof({
        proofHex: generated.proofHex,
        publicInputsHex: generated.publicInputsHex,
      });

      // 3. Submit on-chain
      setStage("submitting");
      setStatusMessage("Submitting proof to Soroban contract...");
      const result = await submitProofOnChain(
        generated.proofHex,
        generated.publicInputsHex
      );

      if (!result.success) {
        setError(result.error ?? "Transaction failed");
        setStage("error");
        return;
      }

      setProof((p) => ({ ...p!, txHash: result.txHash }));
      setStage(result.valid ? "verified" : "rejected");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unexpected error");
      setStage("error");
    }
  };

  const reset = () => {
    setStage("idle");
    setAge("");
    setProof(null);
    setError("");
    setStatusMessage("");
    setWalletKey("");
  };

  const truncate = (s: string, n = 20) =>
    s.length > n ? s.slice(0, n) + "..." : s;

  const isRunning = [
    "connecting-wallet",
    "generating-proof",
    "submitting",
  ].includes(stage);

  return (
    <div style={styles.page}>
      {/* ── Header ── */}
      <header style={styles.header}>
        <div style={styles.badge}>
          <span style={styles.badgeDot} />
          Stellar Testnet
        </div>
        <h1 style={styles.title}>stellar-privacy-starter</h1>
        <p style={styles.subtitle}>
          Prove you are over 18 — without revealing your age.
          <br />
          <span style={styles.subtitleMuted}>
            Noir circuit · Soroban contract · Groth16 proof
          </span>
        </p>
      </header>

      {/* ── Main Card ── */}
      <main style={styles.main}>
        {stage === "idle" || stage === "error" ? (
          <InputCard
            age={age}
            setAge={setAge}
            onRun={handleRun}
            error={error}
            minAge={MIN_AGE}
            maxAge={MAX_AGE}
          />
        ) : isRunning ? (
          <ProgressCard stage={stage} message={statusMessage} />
        ) : (
          <ResultCard
            stage={stage}
            proof={proof}
            txHash={proof?.txHash}
            onReset={reset}
          />
        )}

        {/* ── Architecture Flow ── */}
        <FlowDiagram activeStage={stage} />
      </main>

      {/* ── Wallet pill ── */}
      {walletKey && (
        <div style={styles.walletPill}>
          <span style={{ color: "var(--success)", marginRight: 6 }}>●</span>
          {truncate(walletKey, 16)}
        </div>
      )}

      {/* ── Footer ── */}
      <footer style={styles.footer}>
        <a
          href="https://github.com/YOUR_ORG/stellar-privacy-starter"
          target="_blank"
          rel="noopener noreferrer"
          style={styles.footerLink}
        >
          GitHub ↗
        </a>
        <a
          href="https://docs.stellar.org"
          target="_blank"
          rel="noopener noreferrer"
          style={styles.footerLink}
        >
          Stellar Docs ↗
        </a>
        <a
          href="https://noir-lang.org"
          target="_blank"
          rel="noopener noreferrer"
          style={styles.footerLink}
        >
          Noir Lang ↗
        </a>
      </footer>
    </div>
  );
}

// ─── Sub-components ──────────────────────────────────────────────────────────

function InputCard({
  age,
  setAge,
  onRun,
  error,
  minAge,
  maxAge,
}: {
  age: string;
  setAge: (v: string) => void;
  onRun: () => void;
  error: string;
  minAge: number;
  maxAge: number;
}) {
  return (
    <div style={styles.card}>
      <div style={styles.cardLabel}>PRIVATE INPUT</div>
      <h2 style={styles.cardTitle}>Enter your age</h2>
      <p style={styles.cardDesc}>
        This value stays in your browser. Only the ZK proof — which reveals
        nothing about your age — is submitted on-chain.
      </p>

      <div style={styles.inputRow}>
        <input
          type="number"
          min={1}
          max={150}
          placeholder="e.g. 25"
          value={age}
          onChange={(e) => setAge(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && onRun()}
          style={styles.input}
        />
        <button onClick={onRun} style={styles.runBtn}>
          Generate Proof →
        </button>
      </div>

      {error && <div style={styles.errorBox}>{error}</div>}

      <div style={styles.rangeNote}>
        Circuit asserts:{" "}
        <code style={styles.code}>
          {minAge} ≤ age ≤ {maxAge}
        </code>
      </div>
    </div>
  );
}

function ProgressCard({
  stage,
  message,
}: {
  stage: AppStage;
  message: string;
}) {
  const labels: Record<string, string> = {
    "connecting-wallet": "01 / WALLET",
    "generating-proof": "02 / PROVING",
    submitting: "03 / SUBMITTING",
  };

  return (
    <div style={styles.card}>
      <div style={styles.cardLabel}>{labels[stage] ?? "WORKING"}</div>
      <div style={styles.spinner}>
        <div style={styles.spinnerRing} />
      </div>
      <p style={{ ...styles.cardDesc, textAlign: "center", marginTop: 20 }}>
        {message || "Working..."}
      </p>
      <p style={{ ...styles.rangeNote, textAlign: "center", marginTop: 8 }}>
        Your age never leaves this browser.
      </p>
    </div>
  );
}

function ResultCard({
  stage,
  proof,
  txHash,
  onReset,
}: {
  stage: AppStage;
  proof: ProofState | null;
  txHash?: string;
  onReset: () => void;
}) {
  const ok = stage === "verified";

  return (
    <div
      style={{
        ...styles.card,
        borderColor: ok ? "var(--success)" : "var(--error)",
        background: ok ? "var(--success-dim)" : "var(--error-dim)",
      }}
    >
      <div
        style={{
          ...styles.cardLabel,
          color: ok ? "var(--success)" : "var(--error)",
        }}
      >
        {ok ? "✓ PROOF VALID" : "✗ PROOF INVALID"}
      </div>
      <h2 style={styles.cardTitle}>
        {ok ? "Age verified on-chain." : "Verification failed."}
      </h2>
      <p style={styles.cardDesc}>
        {ok
          ? "The Soroban contract confirmed your proof. You are over 18 — your actual age was never revealed."
          : "The contract rejected this proof. This happens if the age does not satisfy the circuit constraints."}
      </p>

      {txHash && (
        <a
          href={`https://stellar.expert/explorer/testnet/tx/${txHash}`}
          target="_blank"
          rel="noopener noreferrer"
          style={styles.txLink}
        >
          View transaction on Stellar Expert ↗
        </a>
      )}

      {proof && (
        <details style={styles.proofDetails}>
          <summary style={styles.proofSummary}>Proof bytes (hex)</summary>
          <pre style={styles.proofPre}>{proof.proofHex}</pre>
        </details>
      )}

      <button onClick={onReset} style={styles.resetBtn}>
        ← Try again
      </button>
    </div>
  );
}

function FlowDiagram({ activeStage }: { activeStage: AppStage }) {
  const steps = [
    { id: "circuit", label: "Noir Circuit", sub: "age_range_proof.nr" },
    { id: "witness", label: "Witness", sub: "execute()" },
    { id: "proof", label: "Groth16 Proof", sub: "bb prove" },
    { id: "contract", label: "Soroban Contract", sub: "verify_proof()" },
  ];

  const activeMap: Record<string, number> = {
    "generating-proof": 1,
    submitting: 3,
    verified: 4,
    rejected: 4,
  };

  const activeIdx = activeMap[activeStage] ?? 0;

  return (
    <div style={styles.flow}>
      <div style={styles.flowLabel}>FLOW</div>
      <div style={styles.flowSteps}>
        {steps.map((step, i) => (
          <div key={step.id} style={styles.flowStep}>
            <div
              style={{
                ...styles.flowNode,
                ...(i < activeIdx ? styles.flowNodeDone : {}),
                ...(i === activeIdx - 1 ? styles.flowNodeActive : {}),
              }}
            >
              {i < activeIdx ? "✓" : i + 1}
            </div>
            <div style={styles.flowNodeLabel}>{step.label}</div>
            <div style={styles.flowNodeSub}>{step.sub}</div>
            {i < steps.length - 1 && <div style={styles.flowArrow}>→</div>}
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const styles: Record<string, React.CSSProperties> = {
  page: {
    minHeight: "100vh",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    padding: "40px 20px 80px",
    gap: 0,
    position: "relative",
  },
  header: {
    textAlign: "center",
    marginBottom: 48,
    maxWidth: 600,
  },
  badge: {
    display: "inline-flex",
    alignItems: "center",
    gap: 8,
    fontFamily: "var(--mono)",
    fontSize: 11,
    letterSpacing: "0.12em",
    color: "var(--accent)",
    background: "var(--accent-dim)",
    border: "1px solid var(--border-glow)",
    borderRadius: 20,
    padding: "4px 14px",
    marginBottom: 20,
  },
  badgeDot: {
    width: 6,
    height: 6,
    borderRadius: "50%",
    background: "var(--accent)",
    boxShadow: "0 0 6px var(--accent)",
    animation: "pulse 2s infinite",
  },
  title: {
    fontFamily: "var(--mono)",
    fontSize: "clamp(22px, 5vw, 36px)",
    fontWeight: 700,
    color: "var(--text-primary)",
    letterSpacing: "-0.02em",
    marginBottom: 14,
  },
  subtitle: {
    fontFamily: "var(--sans)",
    fontSize: 16,
    color: "var(--text-secondary)",
    lineHeight: 1.7,
  },
  subtitleMuted: {
    fontFamily: "var(--mono)",
    fontSize: 12,
    color: "var(--text-muted)",
    letterSpacing: "0.08em",
  },
  main: {
    width: "100%",
    maxWidth: 640,
    display: "flex",
    flexDirection: "column",
    gap: 24,
  },
  card: {
    background: "var(--bg-card)",
    border: "1px solid var(--border)",
    borderRadius: 12,
    padding: "32px 36px",
    position: "relative",
    overflow: "hidden",
    transition: "border-color 0.3s",
  },
  cardLabel: {
    fontFamily: "var(--mono)",
    fontSize: 10,
    letterSpacing: "0.14em",
    color: "var(--accent)",
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 22,
    fontWeight: 600,
    color: "var(--text-primary)",
    marginBottom: 10,
    letterSpacing: "-0.01em",
  },
  cardDesc: {
    fontSize: 14,
    color: "var(--text-secondary)",
    lineHeight: 1.6,
    marginBottom: 24,
  },
  inputRow: {
    display: "flex",
    gap: 12,
    marginBottom: 16,
  },
  input: {
    flex: 1,
    background: "var(--bg)",
    border: "1px solid var(--border-glow)",
    borderRadius: 8,
    padding: "12px 16px",
    fontFamily: "var(--mono)",
    fontSize: 20,
    color: "var(--text-primary)",
    outline: "none",
    transition: "border-color 0.2s",
    MozAppearance: "textfield",
  } as React.CSSProperties,
  runBtn: {
    background: "var(--accent)",
    color: "#fff",
    border: "none",
    borderRadius: 8,
    padding: "12px 22px",
    fontFamily: "var(--mono)",
    fontSize: 13,
    fontWeight: 700,
    cursor: "pointer",
    letterSpacing: "0.04em",
    whiteSpace: "nowrap",
    transition: "opacity 0.2s",
  },
  errorBox: {
    background: "var(--error-dim)",
    border: "1px solid var(--error)",
    borderRadius: 8,
    padding: "10px 14px",
    fontFamily: "var(--mono)",
    fontSize: 12,
    color: "var(--error)",
    marginBottom: 16,
  },
  rangeNote: {
    fontSize: 12,
    color: "var(--text-muted)",
    fontFamily: "var(--sans)",
  },
  code: {
    fontFamily: "var(--mono)",
    color: "var(--accent)",
    fontSize: 12,
  },
  spinner: {
    display: "flex",
    justifyContent: "center",
    marginTop: 16,
  },
  spinnerRing: {
    width: 48,
    height: 48,
    borderRadius: "50%",
    border: "3px solid var(--border)",
    borderTopColor: "var(--accent)",
    animation: "spin 1s linear infinite",
  },
  txLink: {
    display: "inline-block",
    fontFamily: "var(--mono)",
    fontSize: 12,
    color: "var(--accent)",
    textDecoration: "none",
    marginBottom: 20,
    borderBottom: "1px dashed var(--border-glow)",
    paddingBottom: 2,
  },
  proofDetails: {
    marginBottom: 20,
  },
  proofSummary: {
    fontFamily: "var(--mono)",
    fontSize: 11,
    color: "var(--text-muted)",
    cursor: "pointer",
    letterSpacing: "0.08em",
    marginBottom: 8,
  },
  proofPre: {
    fontFamily: "var(--mono)",
    fontSize: 10,
    color: "var(--text-muted)",
    background: "var(--bg)",
    padding: "12px",
    borderRadius: 6,
    overflow: "auto",
    wordBreak: "break-all",
    whiteSpace: "pre-wrap",
    maxHeight: 120,
    lineHeight: 1.5,
  },
  resetBtn: {
    background: "transparent",
    border: "1px solid var(--border)",
    borderRadius: 8,
    padding: "10px 18px",
    fontFamily: "var(--mono)",
    fontSize: 12,
    color: "var(--text-secondary)",
    cursor: "pointer",
    letterSpacing: "0.06em",
    transition: "border-color 0.2s, color 0.2s",
  },
  flow: {
    background: "var(--bg-card)",
    border: "1px solid var(--border)",
    borderRadius: 12,
    padding: "20px 24px",
  },
  flowLabel: {
    fontFamily: "var(--mono)",
    fontSize: 10,
    letterSpacing: "0.14em",
    color: "var(--text-muted)",
    marginBottom: 14,
  },
  flowSteps: {
    display: "flex",
    alignItems: "flex-start",
    gap: 0,
    overflowX: "auto",
    paddingBottom: 4,
  },
  flowStep: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    position: "relative",
  },
  flowNode: {
    width: 28,
    height: 28,
    borderRadius: "50%",
    border: "1px solid var(--border)",
    background: "var(--bg)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontFamily: "var(--mono)",
    fontSize: 11,
    color: "var(--text-muted)",
    flexShrink: 0,
    transition: "all 0.3s",
  },
  flowNodeActive: {
    borderColor: "var(--accent)",
    color: "var(--accent)",
    background: "var(--accent-dim)",
    boxShadow: "0 0 12px var(--accent-glow)",
  },
  flowNodeDone: {
    borderColor: "var(--success)",
    color: "var(--success)",
    background: "var(--success-dim)",
  },
  flowNodeLabel: {
    fontSize: 11,
    fontFamily: "var(--sans)",
    fontWeight: 500,
    color: "var(--text-secondary)",
    whiteSpace: "nowrap",
  },
  flowNodeSub: {
    fontFamily: "var(--mono)",
    fontSize: 10,
    color: "var(--text-muted)",
    display: "none",
  },
  flowArrow: {
    color: "var(--text-muted)",
    fontFamily: "var(--mono)",
    fontSize: 14,
    padding: "0 8px",
    flexShrink: 0,
  },
  walletPill: {
    position: "fixed",
    top: 16,
    right: 16,
    background: "var(--bg-card)",
    border: "1px solid var(--border)",
    borderRadius: 20,
    padding: "6px 14px",
    fontFamily: "var(--mono)",
    fontSize: 11,
    color: "var(--text-secondary)",
    display: "flex",
    alignItems: "center",
  },
  footer: {
    position: "fixed",
    bottom: 24,
    display: "flex",
    gap: 24,
  },
  footerLink: {
    fontFamily: "var(--mono)",
    fontSize: 11,
    color: "var(--text-muted)",
    textDecoration: "none",
    letterSpacing: "0.08em",
    transition: "color 0.2s",
  },
};
