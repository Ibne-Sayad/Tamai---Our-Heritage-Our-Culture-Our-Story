# Admin contribution editing

## Manual Supabase setup

1. In the Tamai Production project, open **SQL Editor > New query** with the `postgres` role.
2. Paste the entire `supabase/migrations/202612060004_admin_editing.sql`, including `begin` and `commit`, and run once. Prerequisites: migrations through `202612060003_admin_publishing.sql` are already applied. Do not rerun previous migrations.
3. If the storage helper safety check reports an unverified definition, stop and export `select pg_get_functiondef('private.can_write_object(text,text)'::regprocedure);` for review. Do not remove the guard or apply fragments. On any failure, roll back the transaction.
4. After successful application, deploy the matching code separately. No new environment variables are required. This implementation does not execute hosted SQL.

## Scope and safeguards

The new admin-only save/register/remove RPCs validate the current database profile role. Only submitted, under-review and legacy-approved entries are editable. Own drafts and requested changes continue through the existing contributor editor. Published/rejected entries cannot be edited here. Ownership, contributor consent, workflow status, publication timestamps and existing review events remain unchanged. A stale text edit is rejected; reopen the page to obtain the latest version.

`contribution_edits` stores the acting admin, contribution, timestamp and changed content fields with before/after values. Attachment events contain IDs/names, never private Storage paths. Only admins can read this audit; API clients cannot insert/update/delete audit rows. Existing application-table RLS/grants and ordinary reviewer/owner RPCs remain intact.

Storage buckets stay private with existing MIME/size limits and seven registered attachments maximum. Admin uploads use the original contributor UUID/contribution path. A narrow storage helper change permits eligible admin uploads; an additional restrictive DELETE policy requires audited metadata removal before deleting a registered object. Original owner draft/needs-changes behavior is preserved. Public images continue through the existing published-image proxy; documents are not made public.

Cancel discards local edits and queued attachment changes before saving. Save performs text changes and each attachment operation separately: a transfer failure can leave completed changes saved. Reopen to inspect/retry; uploaded objects remain private. A failed Storage cleanup after audited removal can leave an unattached private object for later cleanup.

## Hosted verification after setup

- In English/Bangla on phone/desktop, open own and another author's eligible entry, choose Edit Contribution, change fields, add an image/PDF, remove an attachment, Save Changes and return to review. Verify ownership/status and existing evidence are preserved; Cancel before Save must change nothing.
- Inspect `contribution_edits` for correct admin, timestamp and before/after values. Check regular contributors/moderators cannot invoke editing RPCs, read audit values, upload to eligible review paths or delete evidence.
- Publish the edited contribution with Publish Now. Confirm the revised public content appears in `/archive`, while private notes/PDFs and unpublished entries remain private. Verify further edits/removal/upload attempts fail once published.
- Local database and mocked UI checks do not verify hosted transfers, authenticated sessions or actual device layouts.
