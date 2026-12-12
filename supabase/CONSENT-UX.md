# Simplified publishing consent

Before releasing these form changes, apply
`migrations/202612120004_consent_ux.sql` manually in Supabase SQL Editor,
after `202612120003_super_admin_post_deletion.sql`. Run the entire file as
the database owner. Do not rerun earlier migrations. Unexpected function
bodies or security attributes cause the transaction to fail; investigate
instead of bypassing these checks.

This changes validation only: ordinary source/permission prose becomes
optional. Explicit consent, death-news written evidence and family consent,
role/ownership checks, private media access and audits remain enforced.
No existing records, table permissions, RLS or Storage settings change.
The single contribution checkbox explicitly records both good-faith and
photo permission on user interaction; it never defaults to checked.
For children or sensitive personal material, the helper reminds submitters
to obtain guardian/explicit consent; staff must verify this during review.

After applying, test an ordinary member submission and admin publication
with the checkbox checked and optional details blank; unchecked consent
must fail. Death news must still require source, permission details and
family authorization. Confirm private audit events and unchanged original
authorship. Verify homepage photographs, text-only cards, mobile layout,
and denial of removed/unpublished photographs through their proxy URLs.
