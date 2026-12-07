Image delivery

- Run `node scripts/optimize-editorial-images.cjs` after replacing the six approved editorial sources. It preserves originals, generates WebP copies and tiny blur placeholders, and updates `src/content/editorial-media.ts`. Commit the generated files together. Changed bytes produce a new filename; never replace bytes at an existing hashed URL.
- Only content-hashed files belong in `public/media/`: these receive one-year immutable caching. Unversioned root image files have a one-hour revalidation window. Next.js creates responsive AVIF/WebP variants; the optimizer accepts public asset paths without query strings, not API routes. Local optimizer disk usage is capped at 256 MB; this is not a Vercel account quota setting.
- The hero alone is preloaded. Other editorial images are lazy with explicit sizes and stable containers. Public archive cards use 320/640/960px WebP proxy thumbnails; original downloads remain available only through authorized routes.
- Avatar and contribution proxies reauthorize every request and remain `private, no-store`, including errors. Do not send them through `/_next/image` or add shared CDN caching: listing opt-out and publication withdrawal must take effect on the next request. Private signed URLs remain confined to authenticated owner/reviewer UI.
- Community collections retain server-side pagination (12 entries plus one lookahead); category sections render three cards. Do not turn the curated editorial registry into a thousand-record client bundle: use the existing paginated published archive for community collections.
- No schema, hosted storage transformation service, service worker or paid service is required. Existing stored originals are still downloaded server-side to produce private thumbnails; optimizing that upstream bandwidth would require a separately designed private derivative-storage lifecycle. Recheck hosted CDN headers and Lighthouse after an explicitly authorized release; local measurements do not certify production performance or free-tier capacity.

Local verification (2026-12-07)

- Six delivery sources: 13,474,197 → 2,059,144 bytes, approximately 85% smaller. Originals, dimensions, aspect ratios and editorial permissions are retained.
- Mobile Lighthouse 13.7.0 against `next start`: performance 98, LCP 0.9s, CLS 0, TBT 180ms; warmed local image cache. No production guarantee or pre-change Lighthouse comparison.
- Real production HTTP checks: versioned/static cache headers, AVIF/WebP negotiation, private proxy errors, protected redirects and rejection of API URLs by the optimizer.
- Chrome: 24 homepage/History image checks in English and Bangla at 360/390/430/768/1024/1440px, without broken images or horizontal overflow. Authenticated hosted uploads and publication withdrawal were not exercised against production; authorization and withdrawal isolation are covered by local security fixtures.

Files touched by this performance pass

- `next.config.ts`, `package.json`, `package-lock.json`
- `scripts/optimize-editorial-images.cjs`, `public/media/*.webp` (six hashed assets)
- `src/content/editorial.ts`, `src/content/editorial-media.ts`
- `src/components/home.tsx`, `public-shared.tsx`, `editorial-photograph.tsx`, `history-page.tsx`, `institution-record.tsx`, `published-archive.tsx`
- `src/lib/image-thumbnail.ts`, `src/app/api/community/contributions/[id]/images/[image]/route.ts`
- `tests/image-performance.cjs`, `tests/archive-discovery.cjs`, `tests/editorial-readiness.cjs`, this document

Earlier announcement/navigation/language edits remain separate working-tree changes.
