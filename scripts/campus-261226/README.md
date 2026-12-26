# SCNTUN campus release

Cloudflare Pages forwards requests to the scntun Worker. The deployed frontend is built from the v85 journal bundle in R2, with these changes applied to the React components and styles. The older Next application on main has a separate deployment workflow.

1. Obtain app.js and app.css from the scntun bucket under scntun-site/journal-f24133-v3.
2. Run `node scripts/campus-261226/build.mjs journal-f24133-v3 council-crest-92`. The script verifies both inputs. Run `node --check council-crest-92/app.js`.
3. Apply visits.sql once in Supabase. It stores aggregate Bangkok-day counts only. The browser stores the last day seen locally. A new browser or cleared storage counts as a new visit.
4. Upload the two assets to scntun-site/council-crest-92 in R2 and verify their digests. Apply release92() from council.mjs to the v91 Worker source. The guest footer shows the latest school year and the council address. Publish with the original runtime, bindings and secrets. The homepage only receives published, non-future announcements and public cover images.
5. To roll back, redeploy scntun Worker version 91 (6f174bb5-fb30-4782-8565-d9f7a657ec0a). Retain both asset prefixes and the database counters.

Smoke checks cover guest and student layouts, grouped navigation, calendar filters, overflow at 320–1440 CSS pixels and theme transitions in both directions. Use a test session to check restricted account actions separately.

Four optimized WebP variants remain at scntun-site/campus-261226-r2. To regenerate from the current public site row, resize crest, crown, logo and image to widths 64, 80, 92 and 1040px using Sharp at quality 90 for transparent marks and 78 for the photograph. Only known original filenames use these variants. Replacing an image in the admin panel takes priority. Upload with image/webp metadata.

Version 88 (council-cover-88) moved the school insignia into the photo cover and removed the external school service index. Version 89 adds menu groups and compact directory, guide and admin navigation. The room search shows suggestions after input. Keep the WebP files at the paths in portal.mjs.

Version 92 uses the transparent school crest for loading. Site contact settings apply to the menu, footer and school links. Set the school URL to https://ntun.ac.th in site settings. The Worker assigns postedAt and preserves it on edit. For older news, the member view falls back to the existing update timestamp. Expiry uses Bangkok time with 23:59 as the default. A blank date means no expiry.
