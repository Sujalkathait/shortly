# Contributing

Thanks for contributing to **Shortly**!

## Branches & Commits
- Use branch names like `feat/...`, `fix/...`, `docs/...`, or `chore/...`.
- Use short Conventional Commits, for example: `fix: handle empty alias input`.

## Before Opening a Pull Request
1. Run backend tests: `npm test` (all 5 tests must pass).
2. Build the frontend: `npm run build` (must succeed with no errors).
3. Test locally with both servers running:
   - Backend: `http://localhost:4000` (`npm run dev:backend`)
   - Frontend: `http://localhost:3000` (`npm run dev:frontend`)
4. Check the UI on mobile, tablet, and desktop widths.
5. Never commit `.env`, `.env.local`, or `*.db` / `*.sqlite` files.
6. Update `README.md` or `ARCHITECTURE.md` if setup, structure, or deployment changes.
