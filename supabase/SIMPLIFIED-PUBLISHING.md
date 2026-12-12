# Simplified publishing: manual rollout

No hosted SQL, Auth settings, deployment or cron is changed automatically.

## Migration

1. Confirm the Production project, a usable backup, and the existing contribution admin publishing/editing migrations plus announcement migrations through `202612070005`.
2. Review **`supabase/migrations/202612120001_simplified_publishing.sql`**. Run the entire file once in Supabase SQL Editor as `postgres`. Do not rerun previous migrations. Deferred account-privacy migration `202612070006` is not required.
3. If any prerequisite/security/state-clause check fails, the transaction rolls back. Stop and inspect the hosted definitions; do not remove checks or apply fragments. Existing helper owners and grants are preserved.
4. Release the matching application only after SQL succeeds. No new environment variables, paid service, scheduler or public storage bucket is needed.

## Behavior

- Admin: create content, optionally select files, then **Publish Now**. Member: **Submit for Review**. Staff review: **Approve & Publish**. Existing moderator permissions remain, including the prohibition on reviewing their own records. Normal members cannot publish.
- Selection creates/saves a private owner draft and uploads privately. Selecting images never publishes. Text/consent validation, final state and publishing audit are committed atomically by the finalization RPC. File transfer and private draft creation happen earlier; failed uploads or finalization leave a private, retryable draft. This is not a distributed database/Storage transaction.
- Save Draft remains secondary. Submitted/under-review/legacy-approved states display as Awaiting Review; historical rejected records display as Needs Changes but retain their existing read-only restrictions. Request Changes remains available; historical rejection/audit data and legacy RPC permissions are retained.
- Authorized admins can edit published contributions with the existing audited editor. Author identity and first publication time are preserved. Admin edits do not change the original contributor's recorded consent or ownership.
- Contribution Archive/Unpublish removes public archive/media access; republishing requires valid content and existing permission flags. Removal means removal from public view, not physical erasure. Records, attachments and append-only history are retained. Announcement lifecycle behavior, including publicly authorized historical announcements, remains unchanged.
- Public routes/proxies recheck publication; application actions invalidate relevant home/list/detail paths. Previously delivered/downloaded copies cannot be recalled.
- Unreferenced abandoned objects remain private. Cleanup and long-term retention need the existing manual operational review; no automatic deletion is introduced.

## Hosted verification after manual migration and an authorized release

Use consent-cleared test data and separate administrator, moderator and member sessions.

- For both content types, select an image before saving: verify private preview/progress, Save Draft/reopen, removal, upload-failure retry and limits (contributions: seven attachments, existing image/PDF limits; announcements: one image).
- Admin Publish Now should make text and selected images public after one action. Member Submit for Review should enter the queue without becoming public. Approve & Publish should publish after one action, including saving authorized announcement edits together with publication.
- Try moderator self-review, ordinary-member publishing, spoofed profile/Auth metadata and direct RPCs: all unauthorized actions must fail. Confirm author identity, publication time and private audit events.
- Check existing published edits, announcement pin/archive/unpublish/removal behavior, contribution archive/unpublish/republish and image revocation using fresh signed-out direct URLs.
- Check Bangla/English, keyboard controls and phone/desktop widths. Local database/fixture/browser checks do not prove hosted authenticated workflows.

## Local verification and changed files

27 security/authorization/regression entry points, TypeScript and the production build passed. 72 English/Bangla creation/review component layout checks passed at 360, 390, 430, 768, 1024 and 1440 pixels using production CSS in desktop Chromium. Secret scanning passed for changed files and 66 browser assets. Hosted authenticated flows and physical iOS/Android browsers are not verified; no production SQL was executed.

- `src/app/admin/[id]/edit/page.tsx`
- `src/app/announcements/actions.ts`
- `src/components/admin-queue.tsx`
- `src/components/announcements-manage.tsx`
- `src/components/contribution-editor.tsx`
- `src/components/dashboard-page.tsx`
- `src/components/review-panel.tsx`
- `src/content/community.ts`
- `src/types/community.ts`
- `src/types/database.ts`
- `tests/announcements-manage.cjs`
- `tests/announcements.cjs`
- `tests/community-security.cjs`
- `tests/contribution-editor.cjs`
- `tests/contribution-publishing.cjs`
- `src/app/contribution-actions.ts`
- `src/content/publishing.ts`
- `supabase/SIMPLIFIED-PUBLISHING.md`
- `supabase/migrations/202612120001_simplified_publishing.sql`
- `tests/publishing-actions.cjs`
- `tests/simplified-publishing-security.cjs`
