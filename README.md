# Counselr

**Your medication counselling room. Minus the room.**

Notes, checklists, videos and references. All in one place.

This repository contains the Cloudflare Pages migration of Counselr. The existing site stays live while this deployment is configured and tested.

## Current state

- Desktop-first React workspace, shared KKM-derived library, detailed PHIS notes, checklists, one rotating Smart Tip, videos, references and high-resolution glass icons.
- Guest browsing and copying do not require login.
- Google/email authentication uses Supabase. Favourites and personal records use verified account identity and database row-level security.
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

The output folder is `dist`. The PDF worker is copied from the installed PDF.js package during the build.

## Cloudflare Pages setup

1. Create the Supabase project and run `supabase/schema.sql` in its SQL Editor.
2. Connect this private repository to a new **Cloudflare Pages** project. Prefer `counselr`, then `counselr-pharmacy`, subject to availability.
3. Build command: `npm run build`. Output directory: `dist`. Production branch: `main`. Set `NODE_VERSION` to `22` or newer.
4. Set runtime configuration: `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`. Use the public publishable key, never a secret/service-role key. Restart/redeploy after changing runtime configuration.
5. In Supabase Authentication, configure the final Pages URL as Site URL and an allowed redirect URL. Enable Google and configure its OAuth credentials. Email signup/sign-in can also be enabled; configure production email delivery if using email confirmations.
6. Test Guest and two separate accounts before sharing the new URL. Confirm sign-out, ownership isolation, favourites, personalised notes, deletion, PDF/URL imports, reference text, videos and backups.
7. Restore personal data only after signing in to the verified owner account. Note author labels do not determine ownership.

Do not upload the old Sites ZIP to this repository. It contains a different runtime and private seed material.

## Project vocabulary

- Repository: the project folder and its version history.
- Commit: one saved version of the source.
- Branch: a separate line of changes, such as `main`.
- Deployment: the built version published by Cloudflare Pages.

© 2026 Zar S. Third-party publications retain their respective rights.

## Templates and references

Add template creates a personal PHIS note from a title and user-written text. Topic and saved reference are optional. References → Add reference accepts either a URL or a PDF. Reference title and topic may be left blank: titles come from page metadata, filenames or URLs; topics use keyword matching. PDF extracted text is saved to the account; original PDF files remain on the user's device. No paid AI service is connected.
