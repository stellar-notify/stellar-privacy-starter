# Deployment Guide

This guide covers deploying everything to GitHub (code only — no hosting required).

---

## What Lives on GitHub

| Layer | Where |
|---|---|
| Noir circuit | `circuits/` |
| Soroban contract | `contracts/` |
| Next.js frontend | `frontend/` |
| Docs | `docs/` |

The contract WASM and frontend are not deployed by this guide — they are built locally by users who clone the repo.

---

## GitHub Setup

### 1. Create a GitHub Organization

See the step-by-step guide in the project root's GITHUB_SETUP.md.

### 2. Push the Repo

```bash
git init
git add .
git commit -m "feat: initial stellar-privacy-starter boilerplate"
git branch -M main
git remote add origin https://github.com/YOUR_ORG/stellar-privacy-starter.git
git push -u origin main
```

### 3. Enable GitHub Actions

The CI workflow at `.github/workflows/ci.yml` runs:
- Noir circuit tests (`nargo test`)
- Soroban contract tests (`cargo test`)
- TypeScript type checking (`tsc --noEmit`)

It runs on every push and pull request.

---

## Stellar Drips / Waves Eligibility

For this project to qualify for Stellar Drips / Waves funding:

1. **Organization**: Project must be under a GitHub organization (not a personal account)
2. **License**: MIT license (already included)
3. **Activity**: Open issues, PRs, and a clear roadmap signal active maintenance
4. **Impact**: Documentation demonstrating community value
5. **No deployment required**: GitHub hosting is sufficient — the contract runs on testnet when users follow the guide

The 10 GitHub issues in GITHUB_ISSUES.md demonstrate an active development roadmap, which Stellar Drips evaluators look for.

---

## Pre-Launch Checklist

- [ ] Organization created on GitHub
- [ ] Repo pushed to organization
- [ ] CI workflow passing (green checkmark)
- [ ] README renders correctly on GitHub
- [ ] All 10 issues created with labels
- [ ] Issue pipeline / project board set up
- [ ] Topics set on repo: `stellar`, `soroban`, `zk`, `noir`, `zero-knowledge`, `privacy`
- [ ] Description set: "ZK/Privacy Primitives Boilerplate Kit for Stellar"
- [ ] Website field filled (can be the GitHub Pages URL if you enable it)
