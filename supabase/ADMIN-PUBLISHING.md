# Admin Publish Now

## Manual migration

1. Select the existing Tamai project in **Supabase > SQL Editor > New query**, using the `postgres` role.
2. Paste the entire [202612060003_admin_publishing.sql](migrations/202612060003_admin_publishing.sql), including `begin` and `commit`, and click **Run** once. Do not rerun earlier migrations. If any statement fails, stop and inspect the error; the transaction must not be partially applied.
3. After successful SQL execution, deploy the matching application code. Until then, Publish Now requires this new RPC. No new environment variables are needed.

The migration adds only `admin_publish_contribution(uuid,text)`. It preserves existing data, RLS, table grants and the ordinary moderation function. `authenticated` can invoke it, but the function verifies `auth.uid()` against the database profile's `admin` role on every call. Auth metadata and client flags grant no publishing privilege.

Eligible statuses are `submitted`, `under_review` and legacy `approved`. Admins can publish their own or other authors' eligible entries. Drafts must first be completed and submitted; needs-changes entries must be revised and resubmitted. Rejected and published entries cannot be republished. Required content, good-faith consent and attachment rights remain enforced.

## Post-setup verification

- As an admin, open an eligible own submission in `/admin/[id]`; **Publish Now / এখনই প্রকাশ করুন** replaces the self-review block. Confirm **Published successfully / সফলভাবে প্রকাশিত হয়েছে**, the final status, updated history and signed-out archive visibility.
- Check the new `review_events` row records the acting admin's ID, previous status, `published`, and timestamp. Confirm `published_at` is set and attachments remain intact. A second publish attempt must fail without another publishing event or a changed timestamp.
- Publish another author's submitted entry as an admin. Confirm moderators still use the normal review workflow for others and cannot review/publish their own submissions.
- Confirm normal contributors and demoted admins cannot invoke the new RPC successfully, even when Auth metadata or client UI flags claim admin.
- Check English/Bangla on phone and desktop. Local SQL/mock tests do not establish hosted authenticated or device behavior.

No hosted resources are changed automatically by this implementation.
