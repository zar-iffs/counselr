# Counselr

**Your medication counselling room. Minus the room.**

Notes, checklists, videos and references. All in one place.

This repository contains the Cloudflare Pages migration of Counselr. The existing site stays live while this deployment is configured and tested.

## Current state

- Desktop-first React workspace, shared KKM-derived library, detailed PHIS notes, checklists, one rotating Smart Tip, videos, references and high-resolution glass icons.
- Guest browsing and copying do not require login.
- Google/email authentication uses Supabase. Favourites and personal records use verified account identity and database row-level security. KKM-derived reference and video contributions are shared; counselling templates stay private.
- Source recognition is rule-based; AI source classification is not used.
- Production login, database policies and end-to-end imports still need verification against the owner's configured Supabase project before release.
- Private starting notes, personal references, credentials, old Git history and Sites deployment identity are excluded from this repository.

## Local checks

Requires Node.js 22.13 or later.

```sh
npm ci
npm test
npm run build
```

To test the database rules, point `DATABASE_URL` at a disposable Postgres 16 database (never the real Supabase project) and run `scripts/test-database.sh`. CI runs both checks on every pull request.

The output folder is `dist`. The PDF worker is copied from the installed PDF.js package during the build.

## Cloudflare Pages setup

1. Create the Supabase project and run `supabase/schema.sql` in its SQL Editor. The script is safe to run again: re-running it on an existing project applies the current database rules without changing stored rows.
2. Connect this private repository to a new **Cloudflare Pages** project. Prefer `counselr`, then `counselr-pharmacy`, subject to availability.
3. Build command: `npm run build`. Output directory: `dist`. Production branch: `main`. Set `NODE_VERSION` to `22` or newer.
4. Set runtime configuration: `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`. Use the public publishable key, never a secret/service-role key. Restart/redeploy after changing runtime configuration.
5. In Supabase Authentication, configure the final Pages URL as Site URL and an allowed redirect URL. Enable Google and configure its OAuth credentials. Email signup/sign-in can also be enabled; configure production email delivery if using email confirmations.
6. Test Guest and two separate accounts before sharing the new URL. Confirm sign-out, ownership isolation, favourites, personalised notes, deletion, PDF/URL imports, reference text, videos and backups.
7. Restore personal data only after signing in to the verified owner account. Note author labels do not determine ownership.

Security headers live in `public/_headers`. Framing is blocked and a full Content Security Policy runs in report-only mode. To enforce it later, open a Pages preview, check the browser console for `Content-Security-Policy-Report-Only` messages while signing in, importing a PDF and playing a video, then rename the header to `Content-Security-Policy`. If you use a custom Supabase domain, add it to `connect-src` first. Editing an inline `<script>` changes its hash; `tests/security-headers.test.mjs` fails until the hash in `_headers` is updated.

Do not upload the old Sites ZIP to this repository. It contains a different runtime and private seed material.

## Project vocabulary

- Repository: the project folder and its version history.
- Commit: one saved version of the source.
- Branch: a separate line of changes, such as `main`.
- Deployment: the built version published by Cloudflare Pages.

© 2026 Zar S. Third-party publications retain their respective rights.

## Templates, sources and videos

Adding any template, reference or video requires login. A KKM-derived template requires a PDF or HTTPS URL source. The source reference is contributed to the shared knowledge base while the PHIS note remains private. Both records save in one database transaction. A personal template may omit its source.

References and videos use source-first forms: URL/PDF, KKM or non-KKM selection, optional title and optional topic. Reference titles come from page metadata, filenames or readable URLs; video titles use YouTube metadata with a fallback. Topics use keyword matching. Video/playlist links are validated before preview and again when saved; supported formats are YouTube watch, Shorts, live, embed, youtu.be and playlist links. Metadata lookup failure does not prove a link is unavailable.

References and videos explicitly submitted as KKM-derived are public community contributions, not independently verified publications. Non-KKM entries remain private. Existing private records are not republished by this change. PDF extracted text is saved; original files stay on the user's device. No paid AI service is connected.

## Public policies and password recovery

Privacy Policy: `/privacy.html`; Terms of Use: `/terms.html`. Both are public without login, with English and Bahasa Malaysia, and linked from the footer, About and login. Use the absolute production URLs in Google Auth Platform → Branding.

Email login includes Forgot password. Supabase sends the link to the existing site-root redirect. The client listens for PASSWORD_RECOVERY and asks for a new password with confirmation, preserves the recovery view across a same-tab reload, and surfaces expired/invalid PKCE callbacks. Request and open the recovery email in the same browser. Google sign-in passwords remain managed by Google.

Before making public email/password signup available widely, configure custom SMTP in Supabase Auth and confirm delivery using a fresh account. The built-in email sender is restricted to organisation team addresses and is not a production email service. Keep confirmation enabled. Allowed Site URL/redirect: `https://counselr.pages.dev/`. Application tests use mocked delivery; no real recovery email or password was changed by automated testing.

## Tuberculosis library

Tuberculosis, Anti-infectives and Antiretrovirals are separate topics. Retired `TB & infections` records are normalised at read time without altering private note text. The Tuberculosis set includes initiation, isoniazid, rifampicin (retaining `kkm-98`), ethambutol, pyrazinamide, EHRZ and HR combinations, pyridoxine and streptomycin when specifically prescribed. Clinical references are KKM CPG fourth edition (2021), the pharmacist handbook (2017) for counselling/adherence and linked NPRA product information. Older handbook regimens are not adopted. Each note includes a source and PDF/printed-page mapping.


## Counselling workflow
Open a template, select the actual counselling points covered, choose the assessed outcome, then review and copy the generated note. PHIS notes have a 2,000-character hard maximum; above the recommended 1,800 characters the counter turns amber and suggests shortening, but copying stays available. No select-all or direct card copy. Points map to exact bullet text; legacy personal notes use one point per nonempty line (or a single point for a prose paragraph). Methadone codes remain in the note introduction.

Only reusable point selections are kept in tab sessionStorage, scoped to the account. Logout/account changes clear them. Outcomes, individualised details and final preview edits live only in the mounted editor and reset when the template is reopened. Source-tab navigation preserves the current editor. Personalised favourites start from the reusable template, excluding the session outcome/details. Token refresh does not close the editor.

Template reports open a user-reviewed mailto draft; no email is sent automatically. Source review metadata may be maintained as `sourceReview: { reviewedAt, status }` in shared templates; `status: "needs-review"` displays an update warning. An absent date is displayed as Not recorded. Guideline updates require curator review; there is no automatic guideline monitoring or claim of clinical approval.
