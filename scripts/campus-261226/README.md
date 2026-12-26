# SCNTUN campus release

Cloudflare Pages forwards requests to the scntun Worker. The deployed frontend is built from the v85 journal bundle in R2, with these changes applied to the React components and styles. The older Next application on main has a separate deployment workflow.

1. Obtain app.js and app.css from the scntun bucket under scntun-site/journal-f24133-v3.
2. Run `node scripts/campus-261226/build.mjs journal-f24133-v3 council-menu-89`. The script verifies both inputs. Run `node --check council-menu-89/app.js`.
3. The published assets are under scntun-site/council-menu-89. Worker version 89 references this release in the two HTML asset URLs and the two R2 keys. No changes to API handlers or database schema.
4. To restore the previous release, redeploy version 85 (27acd9e1-4915-4078-b780-6aaa7e11393c) of the scntun Worker. Keep the previous R2 prefix intact.

Smoke checks cover guest and student layouts, grouped navigation, calendar filters, overflow at 320–1440 CSS pixels and theme transitions in both directions. Use a test session to check restricted account actions separately.

Four optimized WebP variants remain at scntun-site/campus-261226-r2. To regenerate from the current public site row, resize crest, crown, logo and image to widths 64, 80, 92 and 1040px using Sharp at quality 90 for transparent marks and 78 for the photograph. Only known original filenames use these variants. Replacing an image in the admin panel takes priority. Upload with image/webp metadata.

Version 88 (council-cover-88) moved the school insignia into the photo cover and removed the external school service index. Version 89 adds menu groups and compact directory, guide and admin navigation. The room search shows suggestions after input. Keep the WebP files at the paths in portal.mjs.
