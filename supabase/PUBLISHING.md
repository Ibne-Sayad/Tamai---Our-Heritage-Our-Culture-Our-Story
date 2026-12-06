# Direct contribution publishing

Workflow: `submitted -> under_review -> published`. Staff may request changes or reject using the existing rules. Existing `approved` records can still be published. Admins and moderators retain equal permissions; authors cannot review or publish their own submissions.

## Manual Supabase action

1. Select the existing Tamai project in Supabase Dashboard, open **SQL Editor > New query**, and use the `postgres` role.
2. Copy the **entire** file [202612060001_direct_contribution_publishing.sql](migrations/202612060001_direct_contribution_publishing.sql), including `begin` and `commit`, into the editor and click **Run**. Do not rerun earlier migrations or edit contribution statuses in Table Editor.
3. If any safety check fails, stop. The transaction changes nothing. Run `rollback;` if the editor reports an aborted transaction. Inspect the metadata below before preparing any further correction:

```sql
select pg_get_functiondef(p.oid) as definition,
       pg_get_userbyid(p.proowner) as owner, p.proacl, p.prosecdef, p.proconfig
from pg_proc p
where p.oid='public.review_contribution(uuid,text,text)'::regprocedure;
```

The migration accepts only the known original or corrected body, requires the existing secure owner/search path and execution permissions, and preserves ownership, grants, RLS, data and attachments. No new environment variables are required.

## After successful execution

- Deploy the matching application changes. Until the migration is applied, the old RPC rejects direct publication from `under_review`.
- With a separate admin/moderator account, move a test submission to **Under Review**, then choose **Publish**. Confirm the success message, final **Published** status, and new review event without reloading.
- Open `/archive` signed out: the published entry should appear; draft, submitted, under-review, needs-changes, rejected and legacy approved entries must remain absent.
- Confirm the author and an ordinary user cannot publish, existing attachments remain available to authorized users, and change/rejection actions still require notes.
- Repeat the moderation checks in English and Bangla, at phone and desktop widths. Local tests do not establish hosted end-to-end behavior.
