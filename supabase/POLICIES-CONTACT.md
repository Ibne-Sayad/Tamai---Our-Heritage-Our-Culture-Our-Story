# Policies and private contact: rollout checklist

No hosted data/configuration, authentication settings, migration, commit or deployment was changed automatically.

## Audited behavior

- `src/components/auth-form.tsx` collects required name, email, password, para, profession and current address at signup. Public listing starts unchecked. Signup details are also sent to Auth user metadata. `save_profile` updates the profile table, not original Auth metadata. Registration and email verification behavior have not been changed by these policy pages.
- `src/components/profile-form.tsx`, `src/lib/profile-details.ts`, and migrations `202612060006/7` implement directory opt-in and per-field sharing. Current address, birth year, email and the separate profession field are not in public member DTOs. Basic directory fields share overall opt-in; additional biography/education/workplace/social fields require individual consent. Authorized staff retain private access.
- `202612060002_archive_discovery.sql` publishes contribution source information, narrative/location/period and opt-in attribution. Announcement source/permission statements remain private. Upload buckets remain private; the existing public image proxies authorize current publication and consent. Private owner/staff access and public access are distinct.
- `202612070004` (from the preceding task) adds archived/unpublished announcements and private removal requests. These policies describe that implementation, so apply its migration before releasing the combined changes. It has not been independently production-verified here.
- `src/lib/language.ts` and `language-provider.tsx` default to Bangla, remember a one-year language cookie and persistent localStorage choice. Supabase SSR uses essential session cookies. No application analytics, advertising or new tracking dependency was found/added. Provider logging/regions/backup retention require dashboard confirmation.
- There is no self-service account deletion or complete export workflow. New contact requests only create private records; they do not delete, export, unpublish, send email or alter accounts.

## SQL and configuration

1. Review the correct Supabase project and prior migrations. If `202612070004_announcement_lifecycle.sql` is not applied, follow `ANNOUNCEMENT-LIFECYCLE.md` first; do not rerun an applied migration. Automatic archiving/cron activation is optional and separate from Contact.
2. In SQL Editor, manually run the **entire** new `supabase/migrations/202612070005_private_contact.sql` once. It is transactional/additive: two private RLS tables, indexes, append-only audit trigger and narrowly granted validated RPCs. Existing Auth, profiles, contribution workflow, Storage and public visibility rules are unchanged.
3. Keep the existing server-only `COMMUNITY_AVATAR_PROXY_SECRET` and corresponding private database hash configured as in `AVATAR-PRIVACY.md`. No new environment variable, paid service, email account or public contact email is required. Do not copy secret values into source or SQL history.
4. Release only after the manual database prerequisites are confirmed. If configuration/migration is missing, the contact form reports failure rather than pretending a request was stored. Nothing from this task has been deployed.

## Private administration

Verified database administrators use `/admin/contact-requests` (linked from `/admin`). Moderators and members cannot read requests or audit records, nor review through direct RPCs. The queue is paginated, with private review/resolve/reject decisions and reasons. Decisions only change request status. **Resolved does not mean data was deleted.** Perform any authorized data correction/export/deletion separately after verification, and record what was actually done in private notes. Never export private data merely because someone supplied an email address.

Guest requests need no account. A signed-in requester ID comes from the authenticated database context, never form input. Only topic, message, optional public page reference and optional reply email are requested. Reference URLs are normalized to known Tamai public paths without query tokens. No file upload, outbound webhook or automatic email is involved. Admins may follow up manually using the supplied address after checking its authority; sensitive exports require a separately agreed secure channel.

The shared server intake uses Vercel's overwritten client-IP header and a daily keyed hash, matching the existing announcement-removal boundary. Both channels share 3/hour and 10/day-hash limits with an advisory transaction lock. Hashes older than two days are cleaned on subsequent intake, not at a guaranteed expiry time. Before another host is used, configure an equally trusted IP source. See [Vercel request-header documentation](https://vercel.com/docs/headers/request-headers). Missing secret/trusted production IP fails closed. No IP or hash is returned to the browser or stored in contact records; provider logs may still contain connection data.

## Approved operator and release scope

The owner explicitly approved **Ibne Sayad / ইবনে সায়াদ** as operator on 2026-12-09. The public contact channel is **/contact**. No personal email, phone number or postal address is approved for publication. The policy does not invent a jurisdiction, legal certification or deletion guarantee.

The operator must monitor the private queue, verify request authority and arrange any manual follow-up. No response deadline is promised. Accounts, requests, audits and uploads have no general automatic deletion schedule; infrastructure regions, logs and backup retention still need operational review. The published policy describes those limits rather than promising erasure.

The owner confirms migrations 202612070004 and 202612070005 were applied manually. Read-only hosted checks on 2026-12-09 confirmed the lifecycle feed RPC responds and anonymous access to contact/removal request tables is denied. These checks do not inspect full hosted function bodies or replace authenticated end-to-end testing.

Unfinished Phase 4 account export/deletion changes were excluded and preserved under ignored .qa/phase4-preserved-1796772005616. Migration 202612070006 is not part of this release. The released contact workflow continues to require manual handling of export/deletion requests. No cron is activated.

Provider references are [Supabase's privacy policy](https://supabase.com/privacy) and [Vercel's privacy notice](https://vercel.com/legal/privacy-notice); these are provider information, not a substitute for Tamai's own practices or operator details.

## Post-setup verification

- Check the four public routes in Bangla and English, their footer/context links, production canonicals, sitemap inclusion and HTML language. Private queue must remain noindex and `private, no-store` through the existing admin proxy.
- In a fresh signed-out browser submit a non-sensitive test question, then a signed-in test request. Confirm receipt only after successful storage, shared rate limits, no request data returned, and no secret in client bundles.
- Use separate member/moderator accounts and direct RPCs: private reads/review must fail. A database-verified admin must see the request, private reply address, authenticated requester where present, and immutable audit events. Reject requires an explanation.
- Verify queue monitoring and an authorized manual reply process. Test actual identity verification and agreed secure delivery before claiming that export/deletion service works end-to-end. Use test data; do not delete production accounts as a smoke test.
- Review phone/tablet/desktop, keyboard labels/focus, English/Bangla copy and failure states. Local SQL/fixture tests are not hosted end-to-end proof.
