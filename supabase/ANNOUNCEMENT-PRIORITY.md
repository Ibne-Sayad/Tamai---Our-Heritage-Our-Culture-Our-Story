# Announcement priority

Apply the entire `migrations/202612120005_announcement_priority.sql` manually
in Supabase SQL Editor after `202612120004_consent_ux.sql`, before releasing
the priority controls. Do not rerun previous migrations. Unexpected feed
definitions cause the transaction to fail; inspect rather than bypass this.

Admins and Super Admins can set priority from **Manage Announcements →
Published**, or from a published announcement's editor. Choose 1 for the
first pinned item, 2 for the next, etc., then **Save priority**. Normal
returns the item to unpinned chronological ordering. Pinned automatic
ordering keeps the existing pin behavior; equal priorities use publication
date and ID for deterministic pagination. The dropdown offers 1–10;
the validated database range supports 1–100.

Active pins come first on the homepage and latest announcements list.
Expired pins lose priority. Renew an expired pin's end date in the editor's
scheduling controls before prioritizing it again. Archived listings remain
chronological. Existing pins, original authorship, publication dates,
private media checks and audit events are retained. The public RPC does
not expose the administrative priority field or private data.

No production SQL, scheduler or settings were changed automatically. No
extra index is added without a representative hosted query-plan need.

After applying, verify two differently numbered pins precede normal news,
tie ordering and pagination, expiry behavior, save feedback and audit
history. Confirm members/moderators cannot change priorities and that
unpublished/deleted content remains inaccessible. Local SQL tests do not
replace these authenticated hosted checks.
