Technical SEO audit — 2026-12-07

Issues corrected

- An unset site origin previously produced localhost canonicals, sitemap links and sharing URLs. The default and localhost SEO fallback now use `https://tamai-heritage.vercel.app`. A configured custom origin is still validated; deployment configuration must identify the intended production origin.
- Archive details previously inherited the homepage canonical and generic title. Published details now have self-canonicals and metadata from the existing public projection. Missing, private or unavailable records never supply indexable metadata.
- Public metadata was English-only while first visits default to Bangla. All eleven public landing pages now use centralized English/Bangla metadata matching the server language cookie. Submitted text is never translated.
- Root metadata now defaults to noindex without a canonical. Public pages explicitly opt into indexing. Existing noindex for member details and personal announcement details is retained; their generic/detail metadata is localized. Empty or unavailable archive, announcements, story and photographic collections are noindex and omitted from the sitemap.
- Public archive and announcement lists now receive server-rendered published data, using request-scoped React cache to avoid duplicating metadata/page queries. Filters and pagination retain existing behavior. No persistent cross-session cache was added.
- Added factual homepage WebSite/Organization JSON-LD and BreadcrumbList for pages with existing visible breadcrumbs. No invented dates, addresses, awards, historical claims, article authors or registered-organization status. JSON is escaped against script injection.
- Private dashboard/admin/auth/API routes have X-Robots-Tag noindex headers; robots.txt excludes those routes. Authentication and RLS remain the privacy boundary. A robots disallow alone cannot guarantee removal of a URL already indexed.

Language and media

- Cookie-based English/Bangla share the same URLs. No hreflang, language redirects or fictional alternate URLs were added. Bangla remains the default; saved preferences and HTML lang behavior are unchanged.
- Open Graph/Twitter titles, descriptions, canonical origin and existing 1200×630 woven social preview are retained and aligned with public metadata. No historical photograph is falsely presented as the site's social identity.
- Audited rendered public image alt text and existing hashed WebP delivery, responsive dimensions, lazy loading, hero preload and protected thumbnail proxies. This pass retains the previous media optimizations and provenance disclosures.

Verification

- TypeScript, production build, security/authorization suites, metadata/sitemap/robots/JSON-LD tests and public-route/profile/language regressions passed.
- Local production crawl: 22 localized metadata checks, 65 internal links, zero broken paths/anchors. Production canonical origin, social metadata, no fake hreflang, JSON parsing, image alt text, robots and private noindex headers checked.
- Chrome: 20 localized server checks and six preference/first-paint scenarios; no hydration errors.
- Mobile Lighthouse 13.7.0 against local `next start`: SEO 100, performance 100, LCP 0.9s, CLS 0. Warmed local caches; not a production or field Core Web Vitals measurement. Schema shape and escaping validated locally; Google Rich Results validation remains manual after release.

Known limitations and Search Console actions

- Automatic approval review rejected an exhaustive sitemap scan because it could make thousands of Supabase RPC calls per request. The replacement makes four bounded public lookups, includes indexable landing pages and at most twelve latest published archive details, and excludes private/member/personal-announcement detail URLs. No database changes or hosted SQL were performed.
- Older archive details are not fully represented in the sitemap, and existing client-only pagination is not a complete crawler discovery path. A separate bounded/sharded sitemap and crawlable pagination design is still needed for complete older-record discovery at scale. Do not claim this audit completed that work.
- After an explicitly authorized release, verify a Search Console URL-prefix property for `https://tamai-heritage.vercel.app/`; no verification token has been invented or installed.
- Submit `/sitemap.xml`; inspect/request indexing for the homepage, History, Lungi & Textile, Institutions and valid published archive details. Confirm rendered Bangla content, canonical selection and intended noindex for empty/private pages.
- Validate homepage structured data and representative breadcrumbs in Google's Rich Results Test/Schema Markup Validator. Monitor Page Indexing, duplicate-canonical reports, structured-data reports and mobile Core Web Vitals. Request removals for any previously indexed private URLs; retain authentication/RLS.
- This audit does not guarantee rankings, rich results or indexing. Separate crawlable language URLs would be required before adding hreflang. Existing content gaps still require real sources and permission-cleared material.

Files touched by this SEO pass

- `.env.example`, `next.config.ts`, `src/lib/site.ts`
- `src/content/seo.ts`, `src/lib/seo.ts`, `src/lib/public-discovery.ts`, `src/components/site-structured-data.tsx`
- `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/robots.ts`, `src/app/sitemap.ts`
- `src/app/{history,culture,lungi-textile,institutions,people-stories,gallery,contribute,community,archive,announcements}/page.tsx`
- `src/app/{archive,announcements,community}/[id]/page.tsx`
- `src/components/published-archive.tsx`, `src/components/announcements-public.tsx`
- `tests/seo.cjs`, `tests/archive-discovery.cjs`, `tests/announcements-routes.cjs`, `tests/public-member-profile.cjs`, `tests/language.cjs`, this document

Earlier media, announcement, navigation and language changes remain separate working-tree changes; nothing was committed, pushed or deployed.
