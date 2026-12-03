# Changelog

## Unreleased

### 2026-12-03 — Improve desktop sidebar readability

- Increased desktop navigation labels to a bounded 15–18px scale, saved dashboard links to 14–16px, and section headings to 13–15px so the sidebar stays balanced with the scaling dashboard. Enlarged branding and icons, with 44px navigation rows and 38px saved dashboard rows. Changes are scoped to the desktop breakpoint in `src/workspace.css`.
- Verification: `npm run lint` passed; `npm test` passed all 3 tests; `npm run build` passed; `git diff --check` passed. Browser checks at 1280 × 900 confirmed 15px labels and 44px rows; 1920 × 1080 confirmed labels scale to approximately 16.5px. At 1280 × 600, keyboard focus reached the footer controls through internal sidebar scrolling. No horizontal page overflow was observed at these sizes.
- Review: the CSS diff is limited to desktop typography, icons and spacing. No new third-party code or dependencies. Tablet/mobile rendering and the OTR workflow were not re-exercised in this pass. No remote CI, commit, push or deployment performed.
