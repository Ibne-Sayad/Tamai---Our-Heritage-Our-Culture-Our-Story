# Published contribution discovery

## Manual rollout

1. In the existing Tamai project, open **Supabase > SQL Editor > New query** as `postgres`.
2. Run the entire [202612060002_archive_discovery.sql](migrations/202612060002_archive_discovery.sql) once, including `begin` and `commit`. Do not rerun previous migrations. It adds two read-only RPCs; it changes no records, tables, existing functions, RLS or buckets. If it fails, stop and inspect the error rather than rerunning blindly.
3. This requires the existing avatar privacy migration and server-only `COMMUNITY_AVATAR_PROXY_SECRET` configuration. The image proxy reuses its authorization helper and secret; no new key, public bucket or service-role key is needed.
4. Deploy the matching application only after SQL succeeds. No hosted SQL or deployment is performed by the local implementation.

## Public fields and behavior

- `published_archive` filters published rows before pagination and returns only the existing public contribution fields, an opted-in public profile name, and an opaque image record ID. Private profile names use a bilingual generic contributor label. Search covers title and original description, with a 120-character limit.
- Pages contain 12 records plus one look-ahead row. Stable publication-date/ID ordering avoids duplicate displayed records. Page sections show the three latest matching contributions; Gallery uses published contributions with images across categories.
- `/archive/[id]` shows the original full description. Drafts and other unpublished states return no public detail, including when requested by staff.
- Images are streamed through a same-origin, no-store route. Storage paths, signed URLs, the proxy secret and owner IDs are never sent to browsers. The resolver rechecks publication and contribution/image membership for every request. Only JPEG/PNG/WebP up to 5 MB are served.
- One representative image is shown per contribution. PDF attachments are not exposed by this feature. Existing private owner/reviewer attachment behavior is unchanged.

## Verify after setup

- Signed out, find `/archive` through People & Stories. Search words found only in a title or body; combine type filters and move between pages. Check metadata, full detail and original submitted language in English/Bangla UI.
- Check the matching History, Culture, People & Stories and Textile sections. On Gallery, check actual published images and links to their contribution details.
- Confirm unpublished IDs return 404 on detail/image routes; private profile names stay anonymous; wrong contribution/image pairs cannot retrieve bytes. Inspect responses for absent storage paths, owner IDs and private notes.
- Check phone, tablet and desktop layouts and real image transfer. Local mock/SQL tests do not establish hosted end-to-end or device rendering behavior.

Local checks: `npm run test:security`, `node tests/archive-discovery.cjs`, `npm run test:guards`, `npm run typecheck`, `npm run build`.
