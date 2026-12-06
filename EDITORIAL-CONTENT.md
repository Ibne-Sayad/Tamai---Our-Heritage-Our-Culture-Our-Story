# Editorial content and images

`src/content/editorial.ts` is the typed editorial registry. Existing History/Textile narratives and institution names remain in their original content modules; the registry references those modules and their existing sources. Supabase community submissions remain in the moderated publishing workflow, never copied into static editorial records.

## Add a real photograph

1. Obtain the actual Tamai image and permission to publish. Do not copy Facebook/news images or substitute stock/AI imagery.
2. Put a web-optimized copy in `public/editorial/`. Retain the original privately. Record actual dimensions, bilingual title/description/alt/caption, photographer if known, source, known date (or `null`), and authenticity in `editorialImages`.
3. Keep `publication: "draft"` and permission pending until reviewed. Permission reference must be a public-safe attribution/license summary, not a private consent document or personal contact information. Keep private evidence outside the repository/public folder.
4. Only set `authenticity: "original_photograph"`, permission `cleared` with a reference, and publication `published` after checks. `publicEditorialPhotographs(page)` fails closed for pending, unknown, generated and non-editorial paths. `EditorialPhotograph` rechecks eligibility and reuses `ArchiveVisual` with contain sizing.
5. Add the intended page and category. Gallery consumes registered photos automatically. For other editorial pages, use the same component at a relevant point after checking context and consent. Unknown dates/photographers stay explicitly unknown.

The approved homepage collage is recorded separately as an AI-assisted illustration and cannot enter the photographic collection. Its artwork and sizing are unchanged. Existing public community images still use the published-only image proxy and private Storage; publication is not independent proof of authenticity, so moderators must check provenance, rights and image claims before publishing.

## Missing material

- No genuine, permission-cleared editorial photographs were found among the supplied local image assets. History, institutions, textile, culture and people still need actual photographs and public-safe source/permission records.
- Institution names are owner-supplied starting points, not a complete census or verified establishment histories.
- Oral histories, portraits and personal stories need identified narrators and consent. Do not invent quotations or biographies.
- Existing sourced History/Textile prose and references are preserved. Missing name origins/dates remain unresolved.

## QA limits

Local rendering and security fixtures do not establish hosted uploads, email delivery, authenticated workflows, publication provenance or phone/browser layout. Browser tooling was unavailable during this pass; verify English/Bangla at 360, 390, 430, 768, 1024px and desktop before release. Check keyboard navigation, long Bangla captions, full-image containment, consent attribution, archive isolation and links. No database changes are required by this pass.
