# Public avatar privacy rollout

Apply migrations/202612050002_public_avatar_privacy.sql manually after reviewing hosted directory/storage definitions. It preserves existing data, bucket settings, function owners/grants, profile RLS, avatar writes and all contribution access rules. It restricts public avatar reads to the backend proxy. Unexpected function bodies abort the transaction.

Generate a random secret with at least 32 characters locally. Configure it as server-only COMMUNITY_AVATAR_PROXY_SECRET (never NEXT_PUBLIC). Using the same value, run the following separately in SQL Editor; replace the placeholder privately. Do not send the value to chat or commit it. The placeholder is deliberately rejected:

~~~sql
begin;
do $setup$
declare token text := 'REPLACE_WITH_RANDOM_SERVER_ONLY_SECRET';
begin
 if token='REPLACE_WITH_RANDOM_SERVER_ONLY_SECRET' or length(token)<32 then
  raise exception 'Supply the actual server-only secret privately';
 end if;
 insert into private.avatar_proxy_config(singleton,secret_hash)
 values(true,encode(sha256(convert_to(token,'UTF8')),'hex'))
 on conflict(singleton) do update set secret_hash=excluded.secret_hash;
end;
$setup$;
commit;
~~~

Missing/mismatched configuration fails closed: directory text remains available, public avatar requests fail. Coordinate SQL and application release; the old UI cannot display the new references. Do not push pending migrations blindly because migration 002's columns were manually reconciled.

No service-role key, paid service or public bucket is required. Public browsers receive only opaque member references and image bytes; no Storage redirect, signed URL or original path. The endpoint uses the normal typed server client and a narrowly scoped header; SQL checks the secret digest, explicit opt-in and current avatar on every read. Do not expose this header in logs or client code. Anonymous Storage listing can no longer disclose avatar paths. Previously issued signed links may remain usable for at most 60 seconds; images already downloaded cannot be revoked. Mounted public previews recheck every 45 seconds. Owner uploads/previews/replacement/removal keep using the existing private UUID paths.

Before release, verify with an owner and a signed-out browser: avatar display; replacement/removal; opt-out; stale reference returns 404; original object listing/download/signing denied; private avatars and draft contribution images inaccessible; EN/BN phone and desktop layouts. The proxy consumes existing hosting and Storage bandwidth; hosted capacity and transfers remain to be verified.
