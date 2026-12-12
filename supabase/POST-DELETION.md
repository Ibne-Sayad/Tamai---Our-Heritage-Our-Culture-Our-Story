# Super Admin post deletion

Manually review and run the entire `migrations/202612120003_super_admin_post_deletion.sql` in the correct Supabase SQL Editor project after `202612120002`. Do not rerun earlier migrations. Apply this migration before releasing the matching code. No new secrets or scheduler are needed.

`Delete Post / পোস্ট মুছুন` appears only for Super Admin on announcement editors, contribution review pages and saved contribution editors. Confirm before deleting. The server verifies `getUser()` and the current database role; the RPC independently requires Super Admin. Ordinary admins, moderators, members and anonymous callers cannot delete posts through this action.

Deletion is non-destructive: retain the original author, content, publication timestamp, private files and existing audits. A private append-only deletion record stores actor, kind, post ID, previous state and timestamp without duplicating content. Published/archived records become unpublished. Never-published announcements retain their existing private state to preserve publication constraints. A deletion timestamp excludes records/media from normal account/admin SELECT queries. Existing publishers/editors cannot revive them. There is intentionally no automatic restoration or permanent-erasure UI; any exceptional historical recovery requires separate review.

Existing published-only contribution queries and announcement authorization checks revoke public text, metadata and media access; media proxies remain private/no-store. Server actions invalidate homepage, relevant lists/details/editorial pages and sitemap. Already downloaded files or copies on an already-open page cannot be recalled remotely.

After manual setup, test disposable own/other posts in draft, submitted, published and archived states. Confirm member/admin/moderator rejection, confirmation cancellation, queue removal, direct public URL denial, search/home/archive disappearance and previously working proxy image URLs returning 404. Verify original records/private audit remain in the database. Test English/Bangla at phone/desktop widths. Local tests do not establish hosted behavior. No production SQL is run automatically.
