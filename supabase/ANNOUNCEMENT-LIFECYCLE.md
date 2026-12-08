# Announcement lifecycle: manual rollout

No hosted SQL, extension, cron job, production configuration or deployment was executed for this change. Registration and email verification are unchanged.

## 1. Apply the migration manually before releasing this code

Prerequisites: the existing announcements migrations `202612070001` and `202612070003`, the private Storage bucket/policies, and the avatar/announcement proxy secret setup must already be applied. Retain your normal database backup/export. In Supabase Production SQL Editor, check the selected project and run:

```sql
select conname from pg_constraint
where conrelid='public.announcements'::regclass;
select p.oid::regprocedure,pg_get_userbyid(p.proowner) as owner,p.proacl
from pg_proc p where p.oid in (
 'public.save_announcement(uuid,jsonb,boolean,timestamptz)'::regprocedure,
 'public.public_announcements(integer,uuid,integer,text,boolean)'::regprocedure,
 'public.public_announcement_information(uuid)'::regprocedure,
 'public.resolve_announcement_photo(uuid)'::regprocedure);
select extname from pg_extension where extname='pg_cron';
```

The three existing constraints replaced by this migration must be `announcements_status_check`, `announcements_category_check`, and `announcements_check`. Existing RPC owners should be `postgres`; compare grants with prior migrations if they differ. Stop on unexpected definitions. Do not rerun prior migrations.

Open **the complete** `supabase/migrations/202612070004_announcement_lifecycle.sql`, paste it into a new SQL Editor query and run once. It is transactional; any error rolls it back. It adds fields/tables/RPCs, extends status/category checks, and replaces only the public announcement projections/media authorization helpers. Existing function owners/grants, author, first publication date, private bucket and moderation rules are retained. Nothing is deleted or automatically archived on application.

Reuse the existing **server-only** `COMMUNITY_AVATAR_PROXY_SECRET` in Vercel and ignored `.env.local`; its matching database hash must remain configured per `AVATAR-PRIVACY.md`. No new secret, service-role key, paid service or public environment variable is needed. Guest removal intake is a server action with the existing secret-gated database boundary. It stores a daily rotating keyed IP hash briefly, never the IP; limits are 3 requests/hour and 10 per UTC-day hash. Contact email is optional and admin-private. The Vercel adapter trusts its overwritten `X-Forwarded-For`; review the trusted-IP adapter before moving to another host ([Vercel documentation](https://vercel.com/docs/headers/request-headers)).

## 2. Review defaults before enabling automatic archiving

Admins can adjust category defaults and per-record archive/event-end/expiry/pin dates in the existing admin announcements UI after release. Defaults: death 30 days, good news 90, village news 60, events 7 after explicit event completion. Urgent notices use explicit expiry or manual Archive. Missing event completion means manual archiving. A valid pin suspends automatic archiving; a pin without expiry is indefinite. An explicit archive override takes precedence. Restore/republish requires a current consent review and, for an expired event/urgent deadline, a future override.

The first worker run can archive old existing publications. After the migration, preview eligible records without changing them:

```sql
select id,category,published_at,private.announcement_archive_deadline(a) as due_at
from public.announcements a
where status='published'
and not (is_pinned and (pin_until is null or pin_until>now()))
and private.announcement_archive_deadline(a)<=now()
order by published_at,id limit 500;
```

## 3. Optional manual scheduler activation

No existing application cron was found; this migration installs an owner-only database worker and creates **no schedule**. Use Supabase Cron/`pg_cron` inside the existing database, avoiding an HTTP endpoint, shared cron token or additional hosting service. Enable Cron manually through the Supabase dashboard only when ready; verify availability and project quotas first. Current Free limits include 500 MB database, 1 GB Storage and project pausing after inactivity; database jobs cannot run while paused. Monitor database/audit growth and cron run history. This does not require changing plans ([Cron](https://supabase.com/docs/guides/cron), [current limits](https://supabase.com/pricing)).

After enabling `pg_cron`, inspect `select jobid,jobname,schedule,active from cron.job;`. If no conflicting job exists, manually run as `postgres`:

```sql
do $$ begin
 if not exists(select 1 from cron.job where jobname='tamai-announcement-archive') then
  perform cron.schedule('tamai-announcement-archive','17 * * * *',
   'select private.archive_due_announcements();');
 end if;
end $$;
```

This example runs hourly in UTC, processes at most 500 records per run, skips locked records, and is safe to retry. Expiry is applied on the next successful run, not to the second; larger backlogs take further runs. Valid pins take precedence even over expiry. Manual emergency unpublishing is independent of cron. Review `cron.job_run_details` for failures and manage log retention. To disable, identify the exact job ID and manually call `cron.unschedule(jobid)`; do not remove unrelated jobs.

## 4. Production verification after an authorized release

- Use a consent-cleared test announcement and verified admin: Archive removes it from latest/home, Older shows it, detail/photo remain public. Restore requires review and returns it to latest. Publication date/author must remain unchanged.
- Unpublish with a reason; in a **fresh signed-out session**, detail and photo must be unavailable, both old/new public RPCs must return no record, list/home/search/sitemap/metadata must contain no text. Verify image response `Cache-Control: private, no-store` and the private Storage bucket. Never issue public Storage signed URLs.
- An already-open detail rechecks every 15 seconds; list/home feeds every 30 seconds, and all recheck on return/focus. Fresh server responses are dynamic, public RPC results are not persisted across requests, and successful actions invalidate relevant Next.js paths. Previously delivered browser content, downloaded files, screenshots and third-party search/social caches cannot be remotely erased. Request external cache removal separately for sensitive material.
- Republish only after source/consent review; inspect private announcement audit for actor, reason, previous/new state and preserved publication information. Existing unpublished material can be corrected privately before republishing.
- Try moderator/member/guest direct RPC and admin URLs: lifecycle/settings/queue access must fail. Members retain their existing draft editing rules.
- Submit a guest affected-person request, then an authenticated author request. Confirm generic bilingual receipt, optional private email, rate limiting, admin-only queue/audit, rejection explanation, and atomic Unpublish + resolved request. Responses never return request contents or email publicly. Administrators must monitor the queue; no email notification or automatic takedown is introduced.
- Check Bangla/English at phone/tablet/desktop widths, native confirmation dialogs/keyboard cancellation, dates/timezones, expired pins, and a cron retry without duplicate audit events. Verify no real records are used for destructive tests without authorization.

Private requests and audit history are retained. Establish an operational retention/review policy for sensitive request text before broad use. Subsequent intake requests clean temporary abuse-limit hashes older than two days; an idle/paused project does not guarantee cleanup at exactly two days. The archiving worker never deletes announcements or historical audit records.
