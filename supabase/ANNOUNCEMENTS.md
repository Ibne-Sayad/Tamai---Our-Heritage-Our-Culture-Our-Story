# Community News & Announcements

## Manual production setup (not executed by the application)

1. Ensure the existing community migrations are already applied.
2. Review and run the entire `migrations/202612070001_announcements.sql` file once in Supabase SQL Editor. Do not rerun earlier migrations or use an automatic database push.
3. Run local `npm run test:security`, `node tests/announcements.cjs`, `node tests/announcements-manage.cjs`, `npm run test:guards`, `npm run typecheck` and `npm run build` before deploying the matching code.
4. After deployment, test an owner draft/reopen/submit, moderator review and admin direct publish/pin with real authorized accounts. Confirm anonymous users cannot access drafts, consent/source details or audit history. Check English/Bangla on phone and desktop.

No new environment variables, Storage buckets or paid services are required.

## Routes and authorization

- `/announcements` and `/announcements/[id]`: published projection only, 12 cards per page, category/pinned-only filters. Homepage fetches four plus one pagination sentinel and displays four immediately after the unchanged hero.
- `/dashboard/announcements`, `/new`, `/[id]`: signed-in owner management. Only draft/needs-changes content is editable. Optimistic timestamps reject stale saves. Contributors cannot publish or pin.
- `/admin/announcements` and `/[id]`: database-role-checked admin/moderator review. Moderators cannot self-review. Admins may directly publish their own saved drafts or eligible submitted content. Another user's draft stays private, including from staff.
- Workflow: draft → submitted → under_review → published; submitted/under_review can request changes or reject, with required reasons. Needs-changes owners may edit and resubmit. Published content is read-only except admin pin/unpin.

Publishing requires nonempty title/body/source/authority basis and explicit permission confirmation. Death notices also require recorded family/authorized-representative permission. Reviewers must verify the stated basis: checkbox attestations are not independent proof of permission.

Consent, source information, owner UUIDs and reviewer notes are excluded from public RPC responses. No attachments or contact fields are introduced. All application writes use narrow RPCs; existing authentication, RLS and private Storage remain unchanged. A private append-only trigger audit stores actor, timestamps, status transitions and before/after values, including pin changes.

Pins are highlighted and can be filtered, but never override the required newest-first publication ordering. Pagination uses publication date then UUID as a stable tie-breaker, with bounded responses and page offsets. Hosted load/performance and authenticated end-to-end behavior require post-setup verification.
