<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Tamai project instructions

## Architecture and scope
- Next.js App Router with TypeScript, React and Tailwind/CSS. Routes live in `src/app`; shared UI lives in `src/components`. Reuse existing components and architecture.
- English/Bangla interface copy lives in `src/content/translations.ts`, `src/content/community.ts` and the existing content modules. Use `LanguageProvider`/`useLanguage`; maintain both languages for labels, validation, errors and status messages. Preserve community submissions in their original language; do not add automatic translation.
- Community routes: `/community`, `/archive`, `/contribute`, `/auth/*`, `/dashboard`, `/dashboard/profile`, `/dashboard/contributions/new`, `/dashboard/contributions/[id]`, `/admin`, `/admin/[id]`.
- Backend helpers: `src/lib/supabase/{config,client,server,guards,uploads,errors}.ts`; auth redirects: `src/lib/auth-redirect.ts`; session refresh: `src/proxy.ts`; domain/database types: `src/types/{community,database}.ts`.
- Database schema, RPCs, storage and RLS are in `supabase/migrations`; setup instructions are in `supabase/README.md`. Existing heritage pages use curated content; approved community entries are published separately through `/archive`.

## Design and cost
- Preserve the current frontend design, typography, colors, spacing, navigation and responsive behavior. Extend existing forms, cards and shared states; do not redesign unless explicitly requested.
- Keep the entire stack within free tiers. Do not introduce required paid APIs, hosting, storage, email, translation or subscriptions. Check current limits before recommending services; make free-tier constraints explicit.
- Do not invent para names, institutions, heritage facts or public member data.

## Supabase and security
- Use the existing typed browser/server clients and cookie refresh proxy. Verify identity server-side with `getUser()` for protected pages; obtain roles from the database, never editable Auth metadata or UI state.
- Use only public publishable/anon keys in public environment variables. Never print or commit `.env.local`, credentials, tokens, service-role keys or private member data. `.env.example` documents names only. Missing configuration must show the existing bilingual setup state.
- Apply schema changes as new ordered migrations; keep database types synchronized. Do not rewrite applied migrations or change hosted data/configuration without task authorization.
- Keep RLS enabled and direct application-table mutations revoked. Use narrowly scoped validated RPCs with explicit owner, role and workflow checks and fixed search paths. Preserve server guards and database enforcement together.
- Directory membership requires explicit opt-in. Public RPCs expose only whitelisted fields; keep current addresses, Auth data, roles, owner IDs and private/reviewer notes out of public responses.
- Keep storage buckets private. Preserve owner-specific UUID paths, MIME/size limits, seven-attachment limit, image preparation and short-lived signed URLs. Enforce access and editable-state restrictions in storage policies, not only client validation.
- Workflow: `draft -> submitted -> under_review -> published`; existing `approved` records can still be published; staff can reject/request changes at allowed states; `needs_changes` permits owner edits and resubmission. Require notes for rejection/change requests and preserve append-only review events. Regular review forbids self-review; a separate database-enforced admin-only action can publish the admin's own or others' submitted/under-review/approved entries. Only published contributions may appear publicly. Admin and moderator share ordinary review permissions; moderators cannot self-review or self-publish.
- Do not claim hosted migrations, real email delivery, uploads or deployments work solely because local tests pass. Distinguish code coverage, local verification and hosted end-to-end verification.
- Production uses the Next.js server runtime, not the obsolete `out/` export. Configure the production site origin, Supabase environment variables and exact Auth redirect URLs; preserve protected-page privacy/caching behavior.

## Efficient work and validation
- Read only files needed for the requested task. Do not read unrelated files unless required by a concrete dependency or failure. Start with targeted `rg` searches; avoid broad repository re-reading, generated folders, asset inventories and lockfile dumps.
- Keep work in small independently testable phases; limit edits to relevant files. Preserve unrelated working-tree changes. Audit/plan requests do not authorize implementation.
- Before changing Next.js code, read only the relevant installed guide under `node_modules/next/dist/docs/`, as required by the generated rules above.
- Reuse existing checks: `npm run test:security`, `npm run test:guards`, `npm run typecheck`; run `npm run build` for runtime/deployment changes. Add focused tests for substantive new security/workflow behavior, not trivial UI edits.
- Check backend-related forms, account pages, uploads and moderation in English and Bangla at phone and desktop widths; fixture layout checks do not replace authenticated end-to-end checks.
- Report concise results, exact files changed and any unverified live behavior. Never deploy, send mail or alter production merely to complete an audit.