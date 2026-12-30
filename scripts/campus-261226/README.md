# SCNTUN campus release

Cloudflare Pages forwards requests to the scntun Worker. The deployed frontend is built from the v85 journal bundle in R2, with these changes applied to the React components and styles. The older Next application on main has a separate deployment workflow.

## Campus 118 · Star academy

The site editor under /admin#site accepts a wide Hero, an optional alternate image up to 700 CSS pixels, a video, shortcut artwork, route covers and footer art. Leave artwork blank to use the illustrated defaults. Clearing a page cover restores the shared cover. The existing school photo appears under contact. Use the statistics tab for display overrides only. Blank values follow the live counter, including after an override is removed. A literal zero overrides the count. Manual display values are flagged and never change the underlying totals.

Run `node --test scripts/campus-261226/*.test.mjs`, then `node scripts/campus-261226/build.mjs journal-f24133-v3 council-guide-118` using the same four original inputs as Campus 111. Check the generated JS and verify both map digests match release 117. Upload only app.js, app.css, academy118.webp and atlas118.webp under the new versioned R2 prefix. Apply `workerPatch(src, keys, pictures, counts, validStory)` from story-fields.mjs to the verified 117 module, keeping all bindings, routes and schedules. Check the response hashes through Pages. For a rollback restore the previous version and leave all versioned assets intact.

## Campus 111

The active map uses the previous place IDs plus the small cafeteria, a poolside view and 24 dining locations. Stall categories follow the school’s [2568 concession notice](https://fth1.com/uppic/10106510/news/10106510_1_20250305-121442.pdf). Stall placement and architectural details are estimates. Confirm tenants and dimensions with the school before updating the directory in `campus-map.mjs`.

Manual content deletion keeps the same ID in a staff-only bin for 48 hours. Restore from the record list for the corresponding content type. Old shared R2 links can remain reachable until cleanup. The hourly sweep takes expired rows out of the bin before deleting owned, unshared uploads. Storage errors leave a hidden marker for retry. Account, case and community workflows use their own rules.

Automatic retirement skips the bin. Dated camps expire after their last Bangkok day. Exam summaries need at least 365 days since their last update and a replacement from the last 365 days with the same grade, subject and title. The Worker excludes exam preparation resources, protected collections, attached quizzes, practice, certified and multipart sheets. To keep an exam summary explicitly, choose เก็บไว้ข้ามรอบสอบ. No blanket bucket purge runs. The previously withdrawn 110 set was retired separately. Do not replay that maintenance job.

1. Add the two original HALLDATA72 and HALL3D72 bundles under their full bundle-*.js filenames from `scntun-site/identity-c096b1df-v2/` to the v85 journal input directory. The builder verifies all four inputs.
2. Run `node --test scripts/campus-261226/*.test.mjs` and `node scripts/campus-261226/build.mjs journal-f24133-v3 council-guide-111`. Publish the four outputs under `scntun-site/council-guide-111/`. Keep the 110 voice assets.
3. Use `patchWorker` from `cleanup.mjs` on the original v110 module. Preserve bindings, compatibility and schedules. Verify the JS and CSS hashes through Pages and check map cameras and a staged restore. Earlier versions lack support for retired rows and bins.

## Campus 110

Tap the mascot once to start a guided tour. Speech follows the section in focus after a 460 ms scroll pause. The guide remembers finished topics until dismissed. Stop or dismiss to end automatic playback. Text and audio use a single manifest in `voice/th`. Build verification covers both the Thai text and MP3 bytes. The voice is original synthetic Thai speech. This release does not use the legacy Tatoeba cues, browser speech synthesis, or audio from a reference song.

New single and batch sheet uploads start in สรุปก่อนสอบ. Check the grade and subject, then choose เก็บไว้ข้ามรอบสอบ for permanent content. Student search and grouping leave sheet IDs and quiz associations intact. The original server review and confirmation still govern deletion. The archive in `archive.mjs` withdraws sheets last updated on or before 29 December 2026 at 20:10:02.356 ICT from student listings. It keeps files, admin records and attached quizzes. Authorized staff can edit and save a withdrawn row to publish again. This affects visibility in the app and does not revoke previously shared PDF URLs.

1. Run `node --test scripts/campus-261226/puzzle.test.mjs`. Use the original journal assets described below as input to `node scripts/campus-261226/build.mjs journal-f24133-v3 council-guide-110` and check syntax with `node --check council-guide-110/app.js`.
2. Publish the new JS and CSS under `scntun-site/council-guide-110/` and the MP3 files from `voice/th` under its `voice/` subdirectory. Verify hashes. The intro and game clips are also embedded to avoid startup delay.
3. Apply `release110` from `archive.mjs` to the active v109 Worker. Preserve all bindings, compatibility settings, routes and schedules. Check assets and test both roles. Rolling back to v109 will also restore pre-cutoff sheets to the student view.

## Upgrade from campus 108 to 109

1. Obtain app.js and app.css from the scntun bucket under `scntun-site/journal-f24133-v3`. Their original SHA-256 values are checked by the build.
2. Run `node --test scripts/campus-261226/puzzle.test.mjs`, then `node scripts/campus-261226/build.mjs journal-f24133-v3 council-guide-109` and `node --check council-guide-109/app.js`.
3. Upload only the two built assets to the new R2 prefix `scntun-site/council-guide-109/`. Compare downloaded SHA-256 values with the build output before switching the Worker. Keep 108 intact. Version 109 requires no new Supabase migration, secrets, schedule, or Pages changes.
4. Record the active Worker version for rollback. Starting with the active scntun Worker module, verify that all four asset prefix references still point to `council-guide-108`. Change those four references to `council-guide-109` and retain the runtime, bindings, other modules and secrets. The Next deployment from main is a different application.
5. Verify the HTML references the new CSS and JS and that both digests match. Test a guest session, opening and closing the game, playback, mute, a line clear and the theme switch. For rollback, restore the prior Worker version.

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

## Version 109

Tap the mascot or use Enter to open the Thai hint for the nearest section. The default voice uses [short recorded Thai phrases](voice/README.md). Complete instructions stay visible. The optional “อ่านด้วยเครื่อง” action explicitly requests device narration of the entire hint. Playback failures never invoke device speech. Replay, stop, Escape, changing pages, opening the room and muting should interrupt or suppress playback. The speed and sound preferences apply to cheers too.

Select a piece, then tap any dashed cell, slide on the board or drag from the tray. The whole row or column lights up before a clear. Drop outside to cancel. Try the bottom-right corner with a square. Three opening suggestions yield 29 points. New trays are dealt from simulated moves on the current board, with a small piece reserved for the third slot. Alternate choices can still end the round. Old shape IDs, saved board, high score, wallet, outfits and unlocks stay in `sc-friend-puzzle-v1` and existing preference keys.

## Recorded mascot lines
Add cleared Thai narration to the public scntun bucket under `mascot/` (lowercase filename, MP3, M4A or WAV). Set the matching audio content type. Add a separate entry to `voices.json` for each spoken variant and rebuild. Example entry:
```json
{"text":"แตะ “เข้าสู่บริการนักเรียน” แล้วใช้บัญชีโรงเรียนได้เลยนะคะ","file":"https://pub-cf2942af0b924250bed0728cf15c4623.r2.dev/mascot/welcome-v1.mp3"}
```
Exact text matching prevents an outdated clip being played for an edited hint. Missing entries or failed media use the matching short cue. The full-line manifest is optional and empty by default.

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
