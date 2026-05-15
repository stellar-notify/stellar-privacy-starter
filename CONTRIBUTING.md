# Contributing to stellar-privacy-starter

Thank you for your interest in contributing! This is a community-maintained starter kit and all skill levels are welcome.

## Ways to Contribute

- **Add a new Noir circuit example** (e.g. Merkle membership, hash preimage, ECDSA)
- **Improve documentation** — the bar is low, the need is high
- **Fix bugs** in the TypeScript wrapper or Soroban contract
- **Improve the frontend UI**
- **Write tests** — especially integration tests with real proof fixtures

## Getting Started

1. Fork the repo
2. Create a feature branch: `git checkout -b feat/my-feature`
3. Make your changes
4. Run tests:
   ```bash
   cd circuits && nargo test
   cd contracts && cargo test
   cd frontend && npm run type-check
   ```
5. Commit with a meaningful message: `feat(circuit): add merkle membership proof`
6. Open a pull request against `main`

## Commit Convention

We use [Conventional Commits](https://conventionalcommits.org):

```
feat(circuit): add hash preimage proof
fix(contract): handle empty public inputs
docs(frontend): clarify COOP/COEP requirement
chore: update barretenberg to 0.37
```

## Code Style

- **Noir**: follow `nargo fmt` output
- **Rust**: follow `cargo fmt` / `cargo clippy`
- **TypeScript**: follow ESLint config (`npm run lint`)

## Questions

Open a Discussion on GitHub or tag `@maintainers` in an issue.
