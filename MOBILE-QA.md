# Tamai mobile QA and refinement

Historical QA record for the earlier mobile refinement. These results do not cover the subsequent History, Institutions, Textile or publishing-interface changes. Current desktop/mobile browser visual checks for those changes remain unverified.

## Changes
- Enlarged language, menu, account and footer touch targets; compact phone menu trigger retains its accessible name and expanded state.
- Added outside-click dismissal to the main menu and Escape/link dismissal to the account menu. Active mobile links are visibly marked.
- Made long mobile menus scroll within the viewport and gallery close controls remain reachable while scrolling.
- Improved mobile card widths, caption/body readability, Bangla labels, form sizing, checkbox label targets, upload controls and button wrapping.
- Collapsed advanced community filters behind a bilingual button on phones; search stays visible and desktop filters remain expanded.
- Reduced decorative hero height on phones and placed homepage textile copy before its artwork.
- Added safe-area-aware gutters and footer/dialog spacing. No dependencies or large assets added; existing archive images remain lazy-loaded.

## Verification
- TypeScript, production build, route guard tests and database security tests passed.
- 18 routes × 2 languages × 10 widths = 360 layout checks, with no horizontal page overflow.
- Widths: 320, 360, 375, 390, 412, 430, 768, 820, 1024, 1440 pixels.
- Routes: /, /history, /culture, /lungi-textile, /institutions, /people-stories, /gallery, /contribute, /community, /archive, /auth/sign-up, /auth/sign-in, /auth/forgot-password, /auth/reset-password, /dashboard, /dashboard/profile, /dashboard/contributions/new, /admin.
- Existing canonical routes are /auth/sign-up and /auth/sign-in. Contributions are listed on /dashboard; this project has no /dashboard/contributions index route. No new routes were added.
- 100 additional checks rendered the actual profile, contribution editor, dashboard, admin queue and review panel components with isolated sample data in English and Bangla at all ten widths.
- Tested menu open/close, Escape, dismissal after link selection, gallery focus return, close-button reachability while scrolling, collapsible directory filters and minimum 16px input text.
- Visually inspected desktop/mobile homepage and Bangla profile screenshots. Desktop composition remains intact.

## Limits
- The in-app browser was unavailable; checks used local headless Chromium. Physical iOS/Android devices and virtual keyboards were not available.
- Protected routes were checked signed out. Protected component layout checks used isolated sample data, not a real authenticated moderation session. Database reads in public browser tests used empty fixtures. No accounts, files or submissions were created remotely.
- Hosted migrations, credentials, auth guards, RLS, SEO and deployment configuration were not changed. These are layout/interaction checks, not a new end-to-end verification of hosted Supabase workflows.

## Files changed
- src/app/mobile.css (new)
- src/app/layout.tsx
- src/components/site-shell.tsx
- src/components/account-navigation.tsx
- src/components/community-directory.tsx
- src/content/community.ts
- MOBILE-QA.md

Ignored QA scripts, reports and screenshots are under .qa/.