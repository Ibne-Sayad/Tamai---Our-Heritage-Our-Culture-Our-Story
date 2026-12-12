# Super Admin: manual setup and recovery

No migration, bootstrap, promotion, production Auth change, commit or deployment is performed automatically.

## Migration and prerequisites

1. Review the correct Supabase Production project and take your normal database/Storage backup. Confirm migrations through `202612120001_simplified_publishing.sql` are applied. Deferred Phase 4 migration `202612070006` is not required.
2. Review and manually run the **entire** `supabase/migrations/202612120002_super_admin.sql` once as `postgres`. Do not rerun previous migrations or remove failed checks. It adds protected role management and private applications/audit records, extends existing admin checks to Super Admin while preserving function owners/grants, and creates **no Super Admin account**.
3. If an expected function/policy/security clause is missing or different, stop and inspect it. The transaction rolls back on error. Do not deploy matching UI before the migration succeeds. No new environment secret, service-role key, paid service or cron is required.

## Separate, one-time owner bootstrap

The immutable owner Auth UUID has **not** been supplied to this implementation. Do not infer it from email, display name, profile text, developer attribution or Auth metadata. The owner must explicitly supply and verify the UUID of their existing authenticated account against the correct project's **Authentication → Users** record. Keep the UUID out of public content and source control.

Open `supabase/bootstrap-super-admin.sql.example` locally. Replace both `VERIFIED_OWNER_AUTH_UUID` placeholders only after the owner has verified the exact account. First run the read-only verification block and check the matching Auth/profile row, current database session role, and zero existing Super Admin/bootstrap rows. Stop on any discrepancy. The example is deliberately invalid until edited.

Then, as a separate manual action in Supabase SQL Editor using `postgres`, run the complete transaction block. It calls an owner-only private bootstrap function with the UUID twice and explicit verification confirmation. The function requires a real Auth/profile pair, permits only one bootstrap, and atomically records the new role and audit events. Authenticated/anonymous/service API clients cannot execute it. No email/name matching or automatic account selection occurs.

Afterward sign in/refresh the owner session. Open `/admin/manage-admins`, confirm the password, and use that page for subsequent ordinary Admin appointments/revocations. Only the exact `super_admin` database role can access the page/data/actions. Existing admins cannot manage roles or applications.

## Account and data protections

- At most one Super Admin can exist. The app has no transfer/demotion/deletion action for it. Database triggers block its profile demotion/deletion and Auth-row hard/soft deletion. Role writes require a transaction-local permit created only by authorized management/bootstrap functions; signup/profile fields cannot assign roles.
- Legacy `moderator` records are preserved for compatibility; the interface does not appoint new moderators. Admin revocation changes the target to Member (`user`). Existing ordinary Admin publishing/editing/moderation and private staff access remain.
- Authorization reads the **current database role**, not editable Auth metadata/JWT role labels. Revoking Admin removes privileges on subsequent protected operations even with the same existing access token. The member can remain signed in; this implementation does not delete Supabase-managed Auth sessions or claim instant global Auth sign-out. Already downloaded data cannot be recalled. Account-role display refreshes on focus.
- Grants/revocations and application decisions require a signed password-authentication AMR timestamp within five minutes, an unexpired JWT and a matching non-expired `auth.sessions` row. Token refresh alone does not count. Server actions also verify `getUser()` and the current Super Admin profile on every operation. This follows the official [JWT claims](https://supabase.com/docs/guides/auth/jwt-fields) and [session](https://supabase.com/docs/guides/auth/sessions) models; a session row alone is insufficient.
- Reauthentication UI attempts are limited to five per fifteen minutes per Super Admin; Supabase retains its own Auth API limits. Passwords are sent only to existing Supabase Auth, never to role-management RPCs or audit records.
- Applications allow 10–1,000 characters, one pending request and two submissions per thirty days. Applicants see only their own message/status/decision/timestamps, including after approval. No reviewer UUID, private staff record, email or application is added to public directory responses. Only Super Admin can inspect the queue/audit. No automatic application/audit deletion schedule is introduced.
- Public badges expose only an opted-in opaque member key and the whitelisted presentation labels Admin/Super Admin. Private/unlisted members stay hidden. No public owner UUID, staff directory or internal permission list is added.

## Verification and recovery

Use separate member, ordinary Admin, legacy moderator and owner sessions after manual setup. Verify grants/revokes, expired/replayed authentication, rejected/duplicate applications, private status visibility, public opt-out and badges, old-session demotion, and existing publishing/editing/storage/lifecycle access. Confirm role/audit records show actor, target, previous/new role, reason and timestamp. Use consent-cleared test data; never test deleting the real owner.

If the owner loses access, use authorized Supabase account/password recovery first. There is deliberately **no website/API backdoor** for replacing the owner or deleting audit history. Any irrecoverable owner transfer requires a separately reviewed, explicitly authorized manual recovery migration after identity verification and backup; do not disable triggers or rerun bootstrap casually. Confirm actual Supabase Auth recovery and deletion behavior in a non-production project.

Local SQL tests do not establish hosted Auth/session/provider behavior. Production SQL, owner bootstrap and authenticated end-to-end testing remain manual.
