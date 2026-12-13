# Contribution category audit — 13 December 2026

## Verified before correction

Database IDs remain `history`, `story`, `institution`, `photo`, `textile`,
`culture`, `correction`, `other` (existing text check constraint, not an enum).
Save/edit/publish RPCs retain these identifiers. Labels were action phrases
from an indexed translation array. Gallery selected any published item with
an image; Institutions had no community section. All sections used the same
generic heading. Corrections could be published and exposed by archive,
legacy public RPC and media helpers. Detail pages had no category breadcrumb;
Gallery SEO/sitemap eligibility also used any image-bearing contribution.
The homepage has editorial photographs, announcements and public members,
but no separate contribution feed. Announcement categories are independent.

| ID | Before | After |
|---|---|---|
| history | History, Archive, Gallery if image | History, Archive |
| story | People & Stories, Archive, Gallery if image | People & Stories, Archive |
| institution | Archive, Gallery if image; no Institutions section | Institutions, Archive |
| photo | Archive; Gallery if image | Gallery if image, Archive |
| textile | Lungi & Textile, Archive, Gallery if image | Lungi & Textile, Archive |
| culture | Culture, Archive, Gallery if image | Culture, Archive |
| correction | Archive; Gallery if image | Private owner/staff review only |
| other | Archive; Gallery if image | Archive |

Actual routes: `/history`, `/people-stories`, `/institutions`, `/gallery`,
`/lungi-textile`, `/culture`, `/archive`. Full public details retain
`/archive/[id]` and the existing IDs. Every editorial destination now has a
category-specific bilingual community heading. Navigation and editorial H1s
retain their established wording; these are page names, not submission actions.
Category labels, destinations and section headings are centralized in
`src/content/contribution-categories.ts`. Form/review labels, card facts,
archive filters and category detail breadcrumbs use the shared vocabulary.
Corrections are excluded from public filters, details, SEO and media.

## Hosted read-only editorial audit

The public projection returned all four published records (no private drafts
were read). All four have images and were therefore misrouted into Gallery:

| Record ID | Stored category | Editorial action |
|---|---|---|
| 8b84e941-ef63-4e34-827f-f95e8dca8df5 | institution (Pravakar school) | Keep category; routing fix places it on Institutions |
| 1ff7296a-581e-4b1e-80be-986126954266 | history (Tamai Bazar) | Owner may review whether the intent is historical narrative or an institution entry |
| 23d729ac-7e4d-4363-8337-001ba9775eeb | history (flood memories) | Owner may review whether the intent is a historical account or a photograph collection |
| 0ccdca6c-d5da-444e-8ce4-b791e3c261b3 | textile | Keep category; routing fix preserves Textile placement |

No semantic misclassification is confirmed from titles alone. No record was
changed or automatically recategorized. No published corrections or photo
records lacking images were found. Existing institution/history/textile images
remain visible with their own posts and Archive, not in Gallery's photo section.
Editorial Gallery photographs and their provenance notes remain unchanged.

## Manual migration and verification

Apply the entire `supabase/migrations/202612130001_contribution_category_privacy.sql`
in Supabase SQL Editor after `202612120005_announcement_priority.sql` before
releasing this code. Do not rerun previous migrations. It tightens public
RPC/media branches and adds a trigger blocking future publication of corrections.
No existing records, category constraints, owners, grants, RLS or files change.
Unexpected helper definitions fail the transaction; investigate rather than
bypass checks. Existing published corrections, if any, stay in the database
but become private; staff should unpublish them before further editorial work.

Verify each category's destination, archive filter, original-language detail,
breadcrumb and image; test private correction submission and rejection of
publication through every admin path. Check anonymous text/media denial for
drafts, archived/unpublished/deleted records and corrections. Previously issued
short-lived Storage links remain subject to their existing expiry.
Local SQL/fixture tests do not establish hosted authenticated end-to-end behavior.
No hosted SQL, publishing, cron, commit or deployment was performed.

## Validation and changed files

Passed: 35 test entry points (including security/authorization and all-category
SQL/UI matrices), TypeScript, production build, SEO/bilingual regressions,
and 96 responsive Chromium fixture checks across both languages and
360/390/430/768/1024/1440px widths. The category-specific final regression
additions were also rerun successfully. Secret scan passed.
Authenticated hosted workflows, actual iOS/Android browsers and the new
hosted migration remain unverified.

- `CONTRIBUTION-CATEGORY-AUDIT.md`
- `src/app/archive/[id]/page.tsx`
- `src/app/contribution-actions.ts`
- `src/app/sitemap.ts`
- `src/components/contribution-editor.tsx`
- `src/components/gallery-page.tsx`
- `src/components/institutions-page.tsx`
- `src/components/published-archive.tsx`
- `src/components/review-panel.tsx`
- `src/content/community.ts`
- `src/content/contribution-categories.ts`
- `src/content/public.ts`
- `src/lib/public-discovery.ts`
- `src/lib/seo.ts`
- `supabase/migrations/202612130001_contribution_category_privacy.sql`
- `tests/archive-discovery.cjs`
- `tests/community-security.cjs`
- `tests/contribution-categories.cjs`
- `tests/contribution-category-security.cjs`
- `tests/contribution-editor.cjs`
- `tests/contribution-publishing.cjs`
- `tests/editorial-readiness.cjs`
- `tests/fixture-modules.js`
- `tests/seo.cjs`
