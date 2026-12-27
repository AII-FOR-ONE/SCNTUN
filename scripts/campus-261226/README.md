# SCNTUN campus release

Cloudflare Pages forwards requests to the scntun Worker. The deployed frontend is built from the v85 journal bundle in R2, with these changes applied to the React components and styles. The older Next application on main has a separate deployment workflow.

1. Obtain app.js and app.css from the scntun bucket under scntun-site/journal-f24133-v3.
2. Run `node scripts/campus-261226/build.mjs journal-f24133-v3 council-guide-108`. The script verifies both inputs. Run `node --check council-guide-108/app.js`.
3. Apply visits.sql once in Supabase. It stores aggregate Bangkok-day counts only. The browser stores the last day seen locally. A new browser or cleared storage counts as a new visit.
4. Upload the two assets to scntun-site/council-guide-108 in R2 and verify their digests. In the v107 Worker source replace the four council-guide-107 prefixes with council-guide-108. The guest footer shows the latest school year and the council address. Publish with the original runtime, bindings and secrets. The homepage only receives published, non-future announcements and public cover images.
5. To roll back, redeploy scntun Worker version 103 (20e0bf8e-ef6a-4517-9adf-e48ffe1b6d21). Retain both asset prefixes and the database counters.

Smoke checks cover guest and student layouts, grouped navigation, calendar filters, overflow at 320–1440 CSS pixels and theme transitions in both directions. Use a test session to check restricted account actions separately.

Four optimized WebP variants remain at scntun-site/campus-261226-r2. To regenerate from the current public site row, resize crest, crown, logo and image to widths 64, 80, 92 and 1040px using Sharp at quality 90 for transparent marks and 78 for the photograph. Only known original filenames use these variants. Replacing an image in the admin panel takes priority. Upload with image/webp metadata.

Version 88 (council-cover-88) moved the school insignia into the photo cover and removed the external school service index. Version 89 adds menu groups and compact directory, guide and admin navigation. The room search shows suggestions after input. Keep the WebP files at the paths in portal.mjs.

Version 92 uses the transparent school crest for loading. Site contact settings apply to the menu, footer and school links. Set the school URL to https://ntun.ac.th in site settings. The Worker assigns postedAt and preserves it on edit. For older news, the member view falls back to the existing update timestamp. Expiry uses Bangkok time with 23:59 as the default. A blank date means no expiry.

Version 95 displays only admin-published portfolios. Keep the consent, redaction, cover and PDF checks. The contact menu keeps the contact page link and shows only pinned social links and numbers. Enter a phone number in the social URL field to store a normalized tel link. The footer uses the existing school settings. To upgrade the v94 Worker in place, run phone95(src) and switch the four asset prefixes from council-shelf-94 to council-owned-95.

Keep the hourly Worker schedule at minute 17. Discovery uses discovery-v3.json in the site prefix with a 72-hour maximum verification age and Bangkok expiry. The CampHub index refreshes the first five entries and rotates through twelve more. TumPort can supply overlapping links. Dek-D provides event dates only. TCASter articles must have a detectable deadline. Keep dated results separate from unconfirmed applications. The signed-in client checks for fresh data every minute while visible. To diagnose a stale source inspect data[source].at and individual data.checked timestamps in R2.

Version 96 shares the site theme, start and end with guests. Automatic mode follows the Bangkok calendar. A manually selected scene applies immediately unless dates are set. Both boundaries are inclusive. Outside that interval the calendar resumes. Mourning is manual. The normal home cover keeps its photograph. Other pages use comet trails by default. The admin preview shows the selection before saving. Verify guest and member covers, both color modes, a future and expired range, and reduced motion. The Loi Krathong date list currently ends in 2030.

Version 97 adds an articulated pink mascot to both home covers and the inner page headings. The miniature canvas ignores clicks. A nearby tap or pointer movement triggers a greeting. Check the landing page login dialog, 320px and desktop layouts, return navigation, theme switching, reduced motion and mourning mode. The mascot pauses out of view. No external downloads, storage or changes to account settings are required.

Version 98 moves the same mascot into a pointer-transparent viewport layer. Its local state machine reacts to scroll direction, taps on empty space, pointer proximity, recent play and fatigue. It rests in the original lane under reduced motion. No network requests or persistent interaction history are added. Smoke check the hop after scrolling, a tap followed by a second greeting, a nap and wake-up, opening a dialog, focusing a field, returning to the top and navigating back. Check only one canvas remains after changing routes.

Version 99 dresses the companion according to the resolved calendar or admin theme. Switching the page to dark mode adds the moon cap with a matching holiday pin, including in reduced motion. Test all ten festive outfits and both modes. The default day appearance and the quiet mourning mode are unchanged.

Tap the mascot or focus it and press Enter to hear a short Thai guide for the current page or tab. The browser uses speech synthesis, preferring a local Thai voice. Only preset text is spoken. Without Thai speech the bubble still works. Test replay, stop, Escape, scrolling and navigation on mobile and desktop.
On iOS, check media volume during the short pop and narration. The audio session returns to its previous default on stop. Use the hearing help button and replay to test a second Thai voice or platform selection.
The guide chooses the section near the reading position at each tap. The optional second hint is remembered only in the current page mount. Test scrolling through news, calendar, statistics and grade panels, reduced motion and header docking on small screens.

## Recorded mascot lines
Add cleared Thai narration to the public scntun bucket under `mascot/` (lowercase filename, MP3, M4A or WAV). Set the matching audio content type. Add a separate entry to `voices.json` for each spoken variant and rebuild. Example entry:
```json
{"text":"สวัสดีค่ะ กดเข้าสู่บริการตรงนี้ แล้วใช้บัญชีโรงเรียนได้เลยนะ","file":"https://pub-cf2942af0b924250bed0728cf15c4623.r2.dev/mascot/welcome-v1.mp3"}
```
Exact text matching prevents an outdated clip being played for an edited hint. Missing entries or failed media use the device voice. The alternate voice button bypasses recordings. The default manifest is empty.

## Version 104
Open the star game from the home cover or a guide bubble. Collect five stars to unlock the twin-star pin, then verify that the pin, narration speed and automatic speech preference persist after navigation. Test escape, keyboard play, reduced motion, dark mode and the mourning theme. Stars have no timer, currency or online leaderboard. Service shortcuts are pinned using the home edit button after sign-in. The browser stores only the chosen service IDs and companion preferences for these features. Shared devices share these preferences. No account or database migration is required.

## Version 105
Desktop uses the faceted space cover. Switch to the original school picture using the bottom-left control. Small screens keep the campus photo. art.css embeds the two original optimized WebP assets. Use 1100px and wider for the expanded header. Menus must close on Escape and outside clicks.
Open the puzzle from the cover or companion help. Select or drag a shape and fill rows or columns. An opening horizontal three, square and horizontal two can clear the first row for 29 points. Clear one line to unlock the star pin. The browser stores the board, available points, outfits and best under sc-friend-puzzle-v1 on this origin. No payments, accounts or transfers. A chosen outfit overrides seasonal clothing until the theme option is selected.

## Version 106
Restore the school photo on desktop and remove the space image, spacecraft and cover switch. Keep the existing compact cover, game progress and wardrobe. art.css now contains only the service icons.

## Version 107
Home services use the compact inline icons again. Keep shortcut ordering and the school cover. The archived art stylesheet is no longer bundled.

## Version 108
The gamepad opens the companion room from the home header before search or the guest theme switch. The paper plane and trail have been removed.
