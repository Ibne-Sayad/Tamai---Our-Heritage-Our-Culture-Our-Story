Announcement editing setup

1. Back up the database. Confirm `202612070001_announcements.sql` and the existing avatar proxy secret/hash setup are already applied. Check that `save_announcement(uuid,jsonb,boolean,timestamptz)` is owned by postgres with authenticated-only EXECUTE, matching migration 001. Review any hosted customizations before replacing its body.
2. Open Supabase Production → SQL Editor → New query. Paste the entire `supabase/migrations/202612070003_announcement_editing.sql` file and Run once. Do not rerun migration 001. This transaction adds optional fields and a private image bucket, replaces only the save RPC, and adds admin-only SELECT policies and narrowly scoped image policies. Existing table mutation grants, moderation RPCs, IDs, authors, publication dates and pins are preserved.
3. No new environment variables: the public photo proxy reuses `COMMUNITY_AVATAR_PROXY_SECRET` and its existing database hash. Do not paste the secret into this migration.
4. After the matching code is deployed, edit a published announcement as an admin. Confirm the same ID, author, publication date and pin remain, homepage/list/detail update, and the private audit shows actor, timestamp and before/after fields. Test another user's draft and an admin's own announcement.
5. Test a member's own draft/Needs Changes record, and denial for another member, a moderator editing others, and a member editing published content. Public photo URLs must return 404 for unpublished/unlinked images; source and consent fields stay private.

Photographs are optional, JPEG/PNG/WebP ≤5 MB, prepared with the existing upload helper. Save a draft first, select a photo, then Save Changes. Cancel discards local selections. A replacement becomes public only when saved; the previous published photo remains available until then. Removed/replaced files are retained privately as originals; the public proxy resolves only the current published photo and uses no-store. Failed saves after an upload can leave an unlinked private file: verify audit references before any future manual cleanup. No automatic deletion or hosted changes are performed by the application setup.

Files changed in this task (preserving all unrelated working-tree changes):

- `src/app/announcements/actions.ts`
- `src/app/announcements/[id]/page.tsx`
- `src/app/api/community/announcements/[id]/photo/route.ts`
- `src/app/announcements.css`
- `src/components/announcement-edit-link.tsx`
- `src/components/announcements-manage.tsx`
- `src/components/announcements-public.tsx`
- `src/content/announcements.ts`
- `src/lib/public-discovery.ts`
- `src/types/announcements.ts`
- `src/types/database.ts`
- `supabase/migrations/202612070003_announcement_editing.sql`
- `supabase/ANNOUNCEMENT-EDITING.md`
- `tests/announcement-editing-security.cjs`
- `tests/announcement-editing.cjs`
- `tests/announcements-manage.cjs`
- `tests/announcements.cjs`
- `tests/announcements-routes.cjs`
- `tests/community-security.cjs`
