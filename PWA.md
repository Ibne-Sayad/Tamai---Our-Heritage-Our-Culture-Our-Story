# Home-screen installation

Tamai uses the App Router manifest, Android/iOS metadata and the existing woven
wordmark symbol. Rebuild the four PNGs with `node scripts/generate-pwa-icons.cjs`.
For future icon changes, increment their `v1` filenames and update the manifest
and Apple metadata together so existing browser caches cannot hide changes.

There is deliberately no service worker, offline copy, Cache Storage, background
sync, push service or new dependency. Requests retain the existing network,
session, private-media proxy and no-store behavior. Offline use is unavailable.
Installation does not create an account or grant access to private content.

The footer option opens a native prompt only after a click and when Chrome
provides `beforeinstallprompt`. Browser eligibility/engagement rules can delay
this event. Otherwise it shows manual browser instructions. iPhone/iPad users
use Safari: Share > Add to Home Screen (Open as Web App enabled if offered).
The option hides in standalone mode and after `appinstalled`.

## Before release / manual device checks

- Deploy only after release authorization; HTTPS is required in production.
- Android Chrome: inspect manifest/icon loading; install, launch standalone,
  confirm icon, start URL `/`, theme, navigation and language persistence.
- iPhone Safari: Add to Home Screen, launch, confirm icon and standalone mode.
  Desktop emulation does not prove native iPhone or Android installation.
- In each installed app, test login/logout, account recovery redirects, public
  directory, profile photo upload/viewer, announcement and contribution flows.
  Home-screen apps may require a separate login from the browser.
- Log out and confirm dashboards/private media remain inaccessible. Unpublish
  test content and confirm fresh public requests cannot read it or its media.
- Confirm no service worker registrations or Cache Storage entries originate
  from this implementation. Existing no-store API/auth headers must remain.
- Publish an ordinary update and relaunch online: confirm fresh content loads.

No SQL, Supabase settings, cron, paid service or new environment variables needed.
