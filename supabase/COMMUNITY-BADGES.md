Community promotion and verified badges

Manual setup before deployment

1. Confirm the existing profile migrations are applied, including the public member-key index (`202612060006_public_member_profile.sql`). Existing public profile details and directory RPCs remain unchanged.
2. In Supabase Production → SQL Editor → New query, paste the entire `supabase/migrations/202612070002_public_community_badges.sql` file and run it once. It adds two read-only RPCs; it does not change profile values, staff assignments, existing grants/functions, RLS or Storage. No automatic hosted execution was performed.
3. Check only public outputs:

```sql
select * from public.featured_community_members();
select * from public.public_member_badges(
 array(select member_key from public.featured_community_members())
);
```

The first query returns at most four opted-in members, alphabetically ordered using the existing partial directory index. The second returns `member_key` and `is_admin=true` only for currently opted-in database admins. Other members and private profiles produce no badge row. No raw role, Auth UUID, email, phone, current address or private staff attributes are returned. The badge lookup accepts at most thirteen valid opaque public keys.

Account badges use the existing `getUser()` + own database profile flow and require the database profile's ID to match the authenticated user. Auth metadata, full names, social text and editable profile content never grant a badge or any permission. Regular moderator roles do not receive an Admin badge.

The homepage uses one server-side RPC returning four public members. React cache is request-scoped; no shared CDN or persistent member cache is added. Existing opaque avatar proxies and their no-store/authorization behavior are preserved. Badge lookups fail closed if the migration is absent or unavailable; the directory remains usable. The homepage shows a bilingual setup/error/empty state rather than invented profiles. No new environment variables are required.

After applying, verify the homepage → directory → profile links, an existing opted-in admin, an ordinary member and an opted-out account. Confirm the badge disappears from new public responses after opt-out or authorized role removal. Perform hosted authenticated checks in both languages and on mobile; local security fixtures do not certify hosted configuration.

The homepage hero and News & Announcements remain in their original positions. Community appears directly after announcements, with an Explore link for everyone and the existing signup flow for signed-out visitors. Main desktop/mobile navigation includes Community without removing existing links.

Local verification: security and authorization suites, TypeScript, production build and focused EN/BN badge/directory/profile/account tests passed. Chrome passed 24 real homepage/History image/navigation checks and 12 isolated four-card layout fixtures at 360/390/430/768/1024/1440px, without horizontal overflow. The fixtures are ignored local test artifacts, not application demo records. Hosted admin/member previews remain unverified until this migration is applied manually.
