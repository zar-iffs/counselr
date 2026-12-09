# Counselr

**Your medication counselling room. Minus the room.**

Notes, checklists, videos and references. All in one place.

Counselr is a static, local-first web app: **no account needed, no data collected, favourites stay on your device**. The checklist library, references and videos ship inside the app, and Cloudflare Pages serves it as plain static files. There are no server functions and no database.

## Current state

- Desktop-first React workspace, KKM-derived checklist library (`lib/shared-seed.json`), detailed MyPhIS notes, one rotating Smart Tip, videos (`lib/core-videos.json`) and references (`lib/knowledge.json`).
- No login. Favourites, theme, tip settings and recently opened history live in the browser's `localStorage` (favourites key `cm-fav`). Ticked points live in `sessionStorage` for the tab.
- Favourites can be exported to a JSON file and imported on another device (Favourites view). Import also reads the older full-library backup format, matching favourites by title.
- Users cannot add their own checklists, references or videos. **Request a checklist** and **Report an update** open the user's own email app with a prefilled message to the maintainer (`lib/request-link.mjs`); the app sends nothing itself. A Copy request fallback covers computers without an email app.
- To add or update a checklist, edit `lib/shared-seed.json` (keep `text` and `checklist` in step) and merge to `main`.

## Local checks

Requires Node.js 22.13 or later.

```sh
npm ci
npm test
npm run build
```

The output folder is `dist`. CI runs tests and the build on every pull request.

## Cloudflare Pages setup

1. Connect this repository to Cloudflare Pages. Build command: `npm run build`. Output directory: `dist`. Production branch: `main`. Set `NODE_VERSION` to `22` or newer.
2. No runtime variables are needed. `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` are no longer read and can be deleted.

Security headers live in `public/_headers`. Framing is blocked and a full Content Security Policy runs in report-only mode with `connect-src 'self'`. To enforce it later, open a Pages preview, check the browser console for `Content-Security-Policy-Report-Only` messages while using the app and playing a video, then rename the header to `Content-Security-Policy`. Editing an inline `<script>` changes its hash; `tests/security-headers.test.mjs` fails until the hash in `_headers` is updated.

The earlier Supabase account service (login, personal checklists, contributed references and videos) was removed in December 2026. Its code remains in Git history.

## Project vocabulary

- Repository: the project folder and its version history.
- Commit: one saved version of the source.
- Branch: a separate line of changes, such as `main`.
- Deployment: the built version published by Cloudflare Pages.

© 2026 Zar S. Third-party publications retain their respective rights.

## Tuberculosis library

Tuberculosis, Anti-infectives and Antiretrovirals are separate topics. Retired `TB & infections` records are normalised at read time without altering private note text. The Tuberculosis set includes initiation, isoniazid, rifampicin (retaining `kkm-98`), ethambutol, pyrazinamide, EHRZ and HR combinations, pyridoxine and streptomycin when specifically prescribed. Clinical references are KKM CPG fourth edition (2021), the pharmacist handbook (2017) for counselling/adherence and linked NPRA product information. Older handbook regimens are not adopted. Each note includes a source and PDF/printed-page mapping.


## Counselling workflow
Open a template, select the actual counselling points covered, choose the assessed outcome, then review and copy the generated note. MyPhIS notes have a 2,000-character hard maximum. No select-all or direct card copy. Points map to exact bullet text; legacy personal notes use one point per nonempty line (or a single point for a prose paragraph). Methadone codes remain in the note introduction.

Only reusable point selections are kept in tab sessionStorage. Outcomes, individualised details and final preview edits live only in the mounted editor and reset when the template is reopened. Source-tab navigation preserves the current editor.

Template reports open a user-reviewed mailto draft; no email is sent automatically. Source review metadata may be maintained as `sourceReview: { reviewedAt, status }` in shared templates; `status: "needs-review"` displays an update warning. An absent date is displayed as Not recorded. Guideline updates require curator review; there is no automatic guideline monitoring or claim of clinical approval.
