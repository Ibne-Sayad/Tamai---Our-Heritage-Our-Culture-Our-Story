# Supabase foundation and setup

## Historical hosted verification: 2026-11-14

This section records an earlier audit, not the current hosted state. The owner subsequently reported successful application of `202612050001_reconcile_profile_details.sql` and `202612050002_public_avatar_privacy.sql`, with avatar secrets configured. Do not rerun migration 002 unchanged. See [AVATAR-PRIVACY.md](AVATAR-PRIVACY.md) for the current avatar setup. These reports do not replace fresh hosted verification.

Read-only checks used the existing public publishable key through the Supabase JavaScript client. No hosted data, schema or storage configuration was changed.

- The ignored local environment contains a configured hosted URL and public publishable key accepted by the existing config helper. Connectivity succeeds: the expected paras columns and both public RPCs (community_members and published_contributions) return HTTP 200 with a zero-row limit. No member records were fetched.
- All five application tables are present. Private-table reads using the public key are denied with PostgreSQL 42501, as expected. API presence does not prove full migration equivalence.
- **Proven mismatch:** profiles.profession and profiles.current_address both return PostgreSQL 42703 (column does not exist). Migration 202609140002_profile_details.sql is incomplete or absent on this project.
- Storage bucket listing returns no visible buckets with the public key. This cannot establish whether buckets exist or have the correct private/MIME/size configuration; use the privileged metadata checks below.
- NEXT_PUBLIC_SITE_URL is absent locally; configure the intended origin before deployment. Hosted Auth/email settings and deployment state were not inspected.
- Git confirms .env.local is ignored, untracked and absent from available repository history. No credential values were printed. Unrelated files were not scanned for historical secrets.

### Required manual foundation checks

In the configured project's **Supabase Dashboard > SQL Editor**, run these read-only metadata queries and compare the output with both migration files. These queries read no member content. Do not rerun migration 001 against existing tables.

~~~sql
-- Expect five tables, all with RLS enabled.
select c.relname, c.relrowsecurity
from pg_class c join pg_namespace n on n.oid=c.relnamespace
where n.nspname='public' and c.relkind='r' and c.relname in
 ('paras','profiles','contributions','contribution_media','review_events')
order by c.relname;

-- Compare columns/defaults and constraints with both migrations.
select table_name,column_name,data_type,is_nullable,column_default
from information_schema.columns where table_schema='public' and table_name in
 ('paras','profiles','contributions','contribution_media','review_events')
order by table_name,ordinal_position;
select conrelid::regclass,conname,pg_get_constraintdef(oid)
from pg_constraint where conrelid in ('public.paras'::regclass,'public.profiles'::regclass,
 'public.contributions'::regclass,'public.contribution_media'::regclass,'public.review_events'::regclass);

-- Compare all eleven function definitions and the signup trigger.
select n.nspname,p.proname,pg_get_functiondef(p.oid)
from pg_proc p join pg_namespace n on n.oid=p.pronamespace
where (n.nspname='public' and p.proname in ('save_profile','save_contribution',
 'register_media','remove_media','review_contribution','community_members','published_contributions'))
 or (n.nspname='private' and p.proname in
 ('is_reviewer','handle_new_user','can_read_object','can_write_object'));
select tgname,pg_get_triggerdef(oid) from pg_trigger
where tgrelid='auth.users'::regclass and tgname='on_auth_user_created';

-- Expect three rows with matches_expected=true.
with expected(id,max_bytes,mime_types) as (values
 ('avatars',2097152::bigint,array['image/jpeg','image/png','image/webp']::text[]),
 ('contribution-images',5242880::bigint,array['image/jpeg','image/png','image/webp']::text[]),
 ('contribution-documents',10485760::bigint,array['application/pdf']::text[])
)
select e.id,b.public,b.file_size_limit,b.allowed_mime_types,
 coalesce(b.id is not null and b.name=e.id and b.public=false
 and b.file_size_limit=e.max_bytes and b.allowed_mime_types @> e.mime_types
 and b.allowed_mime_types <@ e.mime_types,false) as matches_expected
from expected e left join storage.buckets b on b.id=e.id;

-- Compare application and tamai_storage_* policies with migration 001.
select schemaname,tablename,policyname,roles,cmd,qual,with_check from pg_policies
where (schemaname='public' and tablename in
 ('paras','profiles','contributions','contribution_media','review_events'))
 or (schemaname='storage' and tablename='objects' and policyname like 'tamai_storage_%');

-- Compare application indexes and grants with migration 001.
select tablename,indexname,indexdef from pg_indexes where schemaname='public'
 and tablename in ('paras','profiles','contributions','contribution_media','review_events');
select table_name,grantee,privilege_type from information_schema.table_privileges
where table_schema='public' and table_name in
 ('paras','profiles','contributions','contribution_media','review_events')
 and grantee in ('anon','authenticated','PUBLIC');
select n.nspname,p.proname,p.proacl from pg_proc p
join pg_namespace n on n.oid=p.pronamespace
where (n.nspname='public' and p.proname in ('save_profile','save_contribution',
 'register_media','remove_media','review_contribution','community_members','published_contributions'))
 or (n.nspname='private' and p.proname in
 ('is_reviewer','handle_new_user','can_read_object','can_write_object'));

-- Tracking may be absent when SQL Editor was used to apply migrations.
select to_regclass('supabase_migrations.schema_migrations') as migration_history_table;
~~~

If the history table exists, run:
~~~sql
select version,name from supabase_migrations.schema_migrations
where version in ('202609140001','202609140002') order by version;
~~~
History entries alone do not prove current schema equivalence.

The original advice to rerun migration 002 is superseded. On an existing hosted project, compare metadata with the ordered corrective migrations and reconcile only confirmed drift. The owner reports both corrective migrations above are already applied; this release adds no SQL migration. Never rerun applied migrations blindly.

If a bucket reports matches_expected=false, record its actual settings and correct only that proven mismatch in a reviewed follow-up. No schema or bucket change was performed by this phase.

## 1. Local configuration

This workstation is already configured; do not overwrite its `.env.local`. For a fresh workstation only, select the intended Supabase Free project, copy `.env.example` to the ignored `.env.local` and fill in:

```text
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
```

Use the project's actual URL and public publishable key. Never use a secret or service-role key. The build rejects recognizable secret/service-role keys before bundling. No service-role key is used anywhere in this app.

Set the site URL to the real Vercel origin before deployment. Restart the dev server or rebuild after changing public environment variables. Missing configuration intentionally shows a bilingual setup state, without making fake requests or claiming anything was saved.

## 2. Apply the schema

For the current project, follow the hosted-state checks above first. The initial tables exist and migration 002 has a proven mismatch. The full setup sequence below is for a new, empty project.

Review `migrations/202609140001_community.sql`. Run the full migration once in the Supabase SQL Editor against a new project, or apply it with the Supabase CLI migration workflow. It is transactional and is not intended to be rerun as a collection of individual statements.

Then apply `migrations/202609140002_profile_details.sql` once. It adds profession and current address, updates signup/profile saving, and keeps current addresses out of the public directory. Existing projects that already applied the first migration only need this second migration.

It creates:

| Table | Purpose |
| --- | --- |
| profiles | Account profile, explicit directory opt-in and controlled role |
| paras | Administrator-supplied bilingual para options; starts empty |
| contributions | Owner drafts and the submission/review/publication lifecycle |
| contribution_media | Registered private image/PDF references |
| review_events | Append-only review decisions and reviewer identity |

An Auth trigger creates a profile on signup. Role is always `user`, irrespective of signup metadata. After migration 002, profiles store profession and a private current address, excluded from the public directory. Auth manages email separately; profiles have no email or phone column.

Register a new user after migration. Existing Auth users from an older project are not automatically backfilled by this initial migration; review and backfill them separately before enabling this app.

## 3. Authentication settings

Enable email/password signup and email confirmation in Supabase Authentication. Set the Auth Site URL to the local origin for development, then to the real production origin when ready.

Allow the exact callback destinations used by the app, including:

- `http://localhost:3000/auth/callback`
- `http://localhost:3000/auth/callback?next=/auth/reset-password`
- `http://localhost:3000/auth/confirm`
- Equivalent paths on `http://127.0.0.1:3000` if you use that local hostname
- Equivalent paths on the real production origin after it is assigned

The cookie-based clients, token refresh proxy and verified server guards follow the [Supabase SSR guidance](https://supabase.com/docs/guides/auth/server-side/creating-a-client?framework=nextjs). Protected pages use a fresh `getUser()` check, not an unverified session payload. Staff role is read from the database, not user-editable Auth metadata.

### Email templates

Use these links in the relevant Supabase email templates for the server confirmation route:

Confirm signup:

```html
<a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&amp;type=email">Confirm your email / ইমেইল যাচাই করুন</a>
```

Reset password:

```html
<a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&amp;type=recovery">Reset password / পাসওয়ার্ড পুনর্নির্ধারণ করুন</a>
```

This follows Supabase's [server-side email template approach](https://supabase.com/docs/guides/getting-started/tutorials/with-nextjs). The separate `/auth/callback` route also supports the PKCE code exchange. Invalid/expired links return to a bilingual sign-in message. Redirect destinations are restricted to known account routes.

Supabase's default mail sender is restricted to project-team addresses and has restrictive sending limits. Public registration therefore needs a suitable sender configuration within your free-service requirement. Hosted SMTP configuration was not inspected in this phase; do not assume it is absent or ready. Review [Supabase's SMTP documentation](https://supabase.com/docs/guides/auth/auth-smtp) before opening registration to the community.

## 4. Assign the initial administrator

First register and verify an account normally. In the SQL Editor, identify its UUID under Authentication > Users. Then run, replacing the placeholder:

```sql
update public.profiles
set role = 'admin', updated_at = now()
where id = 'REPLACE_WITH_VERIFIED_USER_UUID';
```

Use `moderator` for a reviewer account. Role assignment is intentionally unavailable through the browser. The normal API cannot update roles, including through crafted profile payloads.

The `paras` table starts empty. Add only real, confirmed para labels through the SQL Editor/Table Editor with `name_en` and `name_bn`. Leave unknown values as Other / Not listed. No para or school names have been invented. A browser admin interface for para management is reserved for later.

## 5. Storage

The migration creates three **private** buckets:

| Bucket | File types | Maximum original upload |
| --- | --- | --- |
| avatars | JPEG, PNG, WebP | 2 MiB |
| contribution-images | JPEG, PNG, WebP | 5 MiB |
| contribution-documents | PDF | 10 MiB |

Images are resized in the browser to a maximum dimension of 480px for avatars or 1600px for contributions, then encoded as WebP where supported. This removes original image metadata. Client checks validate file signatures and size; bucket MIME/size limits and storage RLS also apply. This is not a malware-scanning service.

Paths are owner-specific: `user-id/random-id.webp` for avatars and `user-id/contribution-id/random-id.ext` for evidence. A contribution may register up to seven attachments. New UUID paths avoid overwriting reviewed files.

Owners can remove unfinished uploads. Contribution files become immutable to the owner after submission until changes are requested. Moderators can read submitted evidence but cannot silently overwrite it. Public access is allowed only for an opted-in profile's current avatar or a registered attachment of a published contribution. See [Supabase Storage access control](https://supabase.com/docs/guides/storage/security/access-control).

The UI uses 60-second signed URLs, refreshed while previews are mounted. Opting out removes new public access immediately, but an already issued signed link may remain usable until it expires. Replaced saved avatars are removed where the storage operation succeeds. Failed/cancelled uploads can leave private orphan objects; inspect unused objects in the Storage dashboard periodically. No automated paid cleanup service is used.

## 6. Authorization and privacy model

RLS is enabled on every application table. All direct API mutation privileges are revoked on application tables. Authenticated changes go through narrowly scoped functions with fixed search paths and explicit identity/state checks:

- `save_profile`: edits only the caller's allowed profile fields; ignores role/owner changes and validates avatar ownership and para IDs.
- `save_contribution`: creates owner drafts, edits draft/needs-changes entries, or submits them after required content/rights checks.
- `register_media` / `remove_media`: validate ownership, draft/editable state, storage path and attachment count.
- `review_contribution`: requires a database staff role, disallows self-review, locks the record and enforces transitions.
- `community_members`: paginated public projection restricted to `public_profile = true`; omits roles, private fields and Auth data.
- `published_contributions`: paginated published-only projection; omits user ID, reviewer notes and additional/private notes.

Authenticated users can select their own records. Staff can read profiles and submitted records needed for review, but cannot inspect other users' drafts. Anonymous users cannot select the private base tables; the public functions deliberately return only whitelisted fields. Directory filters are server-side and return 12 records plus one look-ahead row per request.

Workflow:

```text
draft → submitted → under_review → approved → published
                    ↘ needs_changes → owner edit → submitted
                    ↘ rejected
```

Submitted records may also be returned for changes or rejected. Approved records can be returned for changes/rejected before publication. Rejection and change requests require notes. Every staff decision creates an immutable review event. Published content is shown only on `/archive`; existing heritage pages are not automatically modified. Community-authored text remains in its original language.

The archive currently presents published text and source context. Media records and public storage policies are ready for later gallery integration.

## 7. Local run and Vercel configuration

```sh
npm install
npm run dev
npm run test:security
npm run test:guards
npm run typecheck
npm run build
npm start
```

Do not use the old `out/` export: authentication callbacks and protected pages now require Next.js server rendering. On Vercel, use the Next.js preset and remove any prior output-directory override pointing to `out`. Set the three environment variables and rebuild only after project/setup review. There are no paid APIs, realtime subscriptions or required service-role secrets.

## 8. Validation and remaining live checks

Automated local tests execute the migration in an embedded PostgreSQL engine, with minimal Auth/Storage schema stubs. They exercise role escalation, owner isolation, public opt-in/out, draft privacy, review transitions, attachment rights, file-access policies and published-field projections. Separate mocked server-helper tests check guest/user/staff guards and redirect safety. These tests do not simulate Supabase email delivery, JWT infrastructure or real file transfers.

Earlier implementation checks reported browser coverage of public/new routes, bilingual setup states and file validation, plus passing TypeScript/build checks. These historical results do not establish hosted readiness. This foundation phase changed documentation only, so no new TypeScript/build run was required.

After resolving the foundation checks above, subsequent phases must verify:

1. Signup and confirmation email, duplicate email handling, sign-in, sign-out and session refresh.
2. Password reset from its email, including expired links.
3. Edit profile and avatar; opt in, check a second signed-out browser, then opt out.
4. Two normal users cannot read or modify one another's private profiles/drafts.
5. Save draft, attach an image/PDF, submit, and inspect the status in the dashboard.
6. A normal user cannot enter /admin or call review functions.
7. A separate moderator requests changes, reviews a resubmission, approves and publishes.
8. Anonymous archive access reveals only published content and public fields.

The earlier audit found missing profile columns; that finding is historical. Subsequent owner-reported profile and avatar corrections are recorded at the top of this document. The current release checks do not independently verify hosted schema, email delivery or authenticated end-to-end workflows.

Announcement archiving, emergency unpublishing and private removal requests have a separate [manual migration, scheduler and verification guide](ANNOUNCEMENT-LIFECYCLE.md). Migration `202612070004` and its optional cron schedule have not been applied automatically.

Bilingual policies and private contact requests: see [manual setup and operator checklist](POLICIES-CONTACT.md). The new contact migration `202612070005` requires the preceding announcement lifecycle migration and is not applied automatically.
