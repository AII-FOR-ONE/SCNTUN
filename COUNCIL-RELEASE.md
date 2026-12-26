# SCNTUN council release

The production site at https://scntun.pages.dev/council-policies uses the scntun Worker and R2, with the Pages deployment 2bad7fa1-2afd-4e84-87fa-ec248187c2a8. The main branch is an older Next.js application. Its automatic deployment can overwrite the production Worker. Reconcile the deployments before merging this branch into main.

## Restore the previous version

In Cloudflare Workers & Pages, open scntun (Worker) → Deployments. Roll back to version 58 (89e0e1fb-ac71-4145-adef-e78bc039c82d) at 100% traffic. The original asset scntun-site/v1797750934830/app.js remains in R2. The GitHub backup branch backup/pre-council-policies-98b362d preserves the pre-change Next.js source. No changes to Supabase schema or existing content are required. Rolling back hides new pledge records but leaves them intact.

## Published version

Worker version 59 (e5c6f48f-c321-4255-98c4-55e697ffa5a0), deployment 0fbe6e57-19c3-4cbb-9c96-07ba45846591. R2 object scntun-site/council-89e0e1fb-v1/app.js has SHA-256 0cb185897f04b1e2e2b4029d205950188a481db7e23b08dd9c8cb8778b339d28.

The production bundle has no matching source in main. Run `node scripts/council-release.mjs --check /path/to/original/worker.mjs /path/to/original/app.js` with the original version's module and asset to reproduce the two patched files locally. This adapter depends on the specific compiled bundle. Use the original Worker bindings and runtime. Do not commit the downloaded bundles or any credentials.

The live editor is at https://scntun.pages.dev/admin#pledge for president and super_admin. New content uses kind pledge with id pledge-{year}-{number}. Selecting a year and number already in use requires editing the existing entry.

## Admin navigation and title update (version 60)

The active release superseding v59 is Worker b010a448-130f-4603-af14-63ef22d0f210, deployment 584f5d39-5b41-40b3-8b58-8aca9685342a. Its R2 object scntun-site/admin-e5c6f48f-v1/app.js has SHA-256 1886766b40a89b5ba0156f59aa3726d8cae70a5f5eb1e7e743e1508cf68853a9. Roll back to v59 to undo only this update. The source before this update is in backup/pre-admin-speed-d005c83.

Reproduce this release with `node scripts/admin-release.mjs --check /path/to/v59/worker.mjs /path/to/v59/app.js`. The adapter leaves the original files untouched. It renders a pending state while loading admin data, checks permissions before querying private records, and runs independent reads concurrently.

The existing site.webTitle field is now at the top of the site editor. Clear it and save to follow the council title and name, or enter a custom browser title. Deployment does not change the saved title or any existing data.

## Saved policies and portrait fix (version 61)

Worker 3bfdc6fa-a283-4abf-97d7-f97451a96e0b supersedes v60. Deployment 24cc0685-0f6d-45b4-829f-a1bef4da8c0f uses scntun-site/policies-b010a448-v1/app.js (SHA-256 3dd3d045fe695a3e5b9d4e264d2f774f972ffcac96de17e9a9fd64e1b3768601). Only saved pledge rows render. The fallback icon stays hidden behind transparent portraits.

Run `node scripts/council-release.mjs --refresh /path/to/v60/worker.mjs /path/to/v60/app.js` to reproduce. Use the backup/pre-policy-display-d45b51a branch to reproduce earlier releases. Roll back to Worker v60 to undo this change without modifying any data.

## Multiple council members (version 63)

Production Worker 31a737f7-99e1-4bf8-a25f-8e2b760bc87f, deployment e9aa2f87-e624-4a26-9ac4-d38d240a4edf, uses scntun-site/policy-groups-3bfdc6fa-v2/app.js (SHA-256 f8a6fda3993038be53865ca880b0677ac20bf2341bc230ccc472ee35c1acd66c). Version 62 was a preview. Roll back to v61 to restore the previous site. Avoid editing pledges from the older form after a rollback because that form omits memberIds.

Run `node scripts/policy-groups.mjs /path/to/v61/worker.mjs /path/to/v61/app.js` to reproduce v63. For v61 and earlier scripts use their matching source snapshots. The pre-change source is backup/pre-policy-empty-12b8a14.

Pledge data can store memberIds as a comma-separated list in selection order. Only current-year council members resolve. An absent or empty list keeps automatic rotation. No migration is needed. Body text with คำโปรย and คำอธิบาย on separate heading lines is presented as a summary with expandable details. Other body text is shown in full.

## Directory portraits and immediate staff navigation (version 64)

Worker c7cd1c67-607e-4ee4-866c-59fc63662890, deployment f243ee4d-801a-404b-abef-958c03941aae, uses scntun-site/portraits-31a737f7-v1/app.js (SHA-256 bf94ddba080f445d35e4643692de55eeec4b7a7a57bdcbc6efc328de1f144a8d). Roll back to v63 to restore the previous client. The pre-change source is backup/pre-instant-admin-4b4a800.

Run `node scripts/instant-admin.mjs /path/to/v63/worker.mjs /path/to/v63/app.js` to reproduce this version. It uses the directory's existing portrait component for the public gallery. In-app navigation uses the last server-confirmed staff role and public content in the current tab to open the panel during the fresh admin request. Direct visits still require a fresh response. Private data and writes remain protected by server-side checks.

## Policy editing (version 65)

Worker dd075a2e-406f-4eab-8212-6803d299623a, deployment e7e8122a-f1e0-4c55-b6f7-0eb0aac5eccd, uses scntun-site/policy-edit-c7cd1c67-v1/app.js (SHA-256 a840d87ce8fdd24277abb9454960e4aa4d5757126fbab214269ff3153aa1cbb7). Run `node scripts/policy-edit-release.mjs /path/to/v64/worker.mjs /path/to/v64/app.js` to reproduce. The previous Worker is v64 and the pre-change source is backup/pre-policy-pencil-b414e58. If rolling back, avoid editing dated pledges using the v64 form which omits date.

The admin list at /admin#pledge opens a prefilled editor per row. The optional date is a display date, with immediate publication on save. Existing rows without dates still work. Changing the year or number updates the original row and its unique key in the same statement. Duplicate keys return HTTP 409.

## Future academic years and archives (version 66)

Worker c61340c3-d953-4605-89ae-16afc7f3ad4b, deployment 07876ed3-590b-4eb4-9669-b52ee43741d7, serves scntun-site/academic-years-dd075a2e-v1/app.js (SHA-256 1656c75a3fc0815024d23d78ea755ddaaeac229ce4ca9bfdaa60695092687e05). Reproduce with `node scripts/future-years.mjs /path/to/v65/worker.mjs /path/to/v65/app.js`. Source backup is backup/pre-future-years-4ed61c1. Redeploy v65 for a client rollback.

Supabase was updated separately in a single transaction. Year 2570 is active with independent copies of five council members and three pledges linked to the new member IDs. Year 2569 remains in the archive. School administrators stay in 2569. A Worker rollback keeps the database changes. The public client selects the highest opened year, so changing just the current_year flag cannot restore the older default.

Admin editors offer five future years from the active year. Saving a row does not open that year. The year selector on the public site lists opened years only. Future entries are still readable through the content API.

## Handover (version 67)

Worker e595d15e-b247-4635-9074-258e344c7bd9, deployment 00e03818-c40d-40b5-bb5d-12efbcfcb10d, serves scntun-site/handover-c61340c3-v1/app.js (SHA-256 bfa240eca98ecfa02b40f450060d5647f534f094d7e6c6db909fb826d27a15c7). Source backup is backup/pre-handover-e5c793e. Rebuild with `node scripts/handover.mjs /path/to/v66/worker.mjs /path/to/v66/app.js` and check the generated Worker with `node scripts/check-handover.mjs /path/to/v66/worker.mjs.v67.mjs`. Use v66 for a Worker rollback. This does not undo data changes.

The database now contains one open year, 2570. Five school administrators moved to 2570, and the duplicate council and policy records were removed after checking the new copies and member links. The R2 cleanup removed 1,235 duplicates from earlier numbered site builds with matching relative paths, sizes and single-part ETags. The current static prefix v1797750934830 and v66 remain available. Older numbered builds may be incomplete.

The Thai [handover guide](COUNCIL-GUIDE.pdf) covers editing, preparing a new year, managing application deadlines, and ownership transfer. Each dirty editor stays mounted in its own admin section until saved or discarded. Drafts do not persist beyond the open panel. The Worker uses the existing midnight Bangkok and hourly schedules to remove expired manual camp records by date. Feed updates filter out closed listings both before and after refresh. School calendar events and user-uploaded files are outside this cleanup.

## Directory filters (version 68)

Worker 79a902e0-ee2e-402e-a6c0-32ada086f3f5, deployment 3792378f-e7c9-48f0-bb27-92760c68cef6, serves scntun-site/house-colors-e595d15e-v1/app.js (SHA-256 3b0728787953424d61fdb7b6dd344355a07d3789d26d09a4e9422a81766b9400). Rebuild with `node scripts/house-colors.mjs /path/to/v67/worker.mjs /path/to/v67/app.js`. The previous Worker is v67 and the source backup is backup/pre-house-colors-1549a71.

The two personnel tabs retain search and year selection. The house tab and admin form use the shared list from app/house-colors.ts. The directory defaults to yellow even if no members are listed. No data migration is required.

## Campus and mobile navigation (version 70)

Cloudflare deployment f5d4bfb2-1402-4e0d-8d15-57530015997e uses Worker 48983b4c-f64b-4c2e-b9ef-dad0afeda062. The release assets are in scntun-site/campus-79a902e0-v2/ and app.js has SHA-256 3d8bae99846e81f54869a93a67715fe5de22f47c7d97d622c2d635415e69c5ef. Version 69 was a preview. Roll back to v68 if necessary. The database is unchanged.

Use the original v68 worker.mjs, the v68 app.js from house-colors-e595d15e-v1 and the original app.css, bundle-Y6MTAISY.js and bundle-RDGCMPAG.js from v1797750934830. Place the five files in a temporary directory outside Git. Run node scripts/check-campus-mobile.mjs /path/to/inputs to rebuild in a temporary directory and test the scene and floor plans. The exported campusRelease function in scripts/campus-mobile.mjs takes a filename-to-text object and the text of app/campus-mobile.css. It returns the updated Worker and four assets. Retain the previous Worker runtime, bindings and scheduled triggers.

The third floor at /policies/school-map#floor-3-3 is based on the supplied description. Its dimensions and access points are approximate. The original two plans remain unchanged. Test the admin theme dates on iOS Safari with the indefinite option both checked and unchecked.

## Student portal (version 71)

Worker c096b1df-71ab-4c11-9f86-844da6538f9e, deployment bc64aa67-1893-4716-85aa-253a8dcc8908. The R2 prefix is scntun-site/student-48983b4c-v1/ and the app.js SHA-256 is 2b726afce172e814c4960efc8c6dc6860ab66ce1a68b47a8df16879f68acb3fc.

Use Node 24 with the v70 worker.mjs and its four R2 assets in a directory outside Git. Keep the v70 assets for recovery. The input files are worker.mjs, app.js, app.css, bundle-CAMPUS3D70.js and bundle-CAMPUSDATA70.js.

```sh
node scripts/build-student-portal.mjs /path/to/v70 /path/to/v71
node scripts/check-student-portal.mjs /path/to/v71
```

The Worker verifies the Google session with Supabase before serving portal data. Guests receive only home presentation fields. A report uses the verified profile ID. The history endpoint returns only that account's reports, newest first, and omits the account ID and digest. Previously anonymous reports stay unlinked. Version 70 would restore guest access and code lookup, so fix forward for normal maintenance. The Supabase migration removes anonymous read grants on content and years and updates the guide and privacy text. A Worker rollback does not reverse database changes.

The optional IQAIR_API_KEY secret is read only by the Worker. When available, the nearest-city US AQI is displayed separately from local PM2.5 concentrations. Without it, the IQAir district link and the existing attributed concentration sources remain available. The auditorium diagram follows the supplied sketch, with estimated dimensions.

## School identity and air index (version 73)

Worker 5db4848a-5d86-44dd-aa75-aa2430afd4b3, deployment 7654fc5c-7c65-4f9c-b573-6690d31459d9. R2 uses scntun-site/identity-c096b1df-v2/. Version 72 was a preview. Roll back to version 71 to revert this change while keeping the login gate. No database migration is needed.

Rebuild from the v71 Worker and its R2 files app.js, app.css, bundle-HALLPLAN71.js and bundle-HALLMODEL71.js. The adapter checks the exact edit sites. The release keeps v71 lazy imports reachable for already open tabs.

```sh
node scripts/build-identity.mjs /path/to/v71 /path/to/v73
node scripts/check-identity.mjs /path/to/v73
```

Guests see the configured school cover and the original Google sign-in flow. The iOS edge guard applies only to cancelable single touches. System navigation may still take precedence. Test on a physical iPhone after changing the scroll containers.

The map uses the school information report for 2567, the existing NTUN floor plans and the supplied auditorium sketch. Keep map dimensions, garden and clubhouse geometry approximate. Google Maps place IDs for the clubhouse and convenience store are in scripts/school-identity.mjs.

US AQI source order is IQAir nearest city, a PM2.5 subindex computed from Air4Thai or GISTDA 24-hour averages, then the modeled Open-Meteo PM2.5 subindex. The latter two are labeled estimates where appropriate. An instantaneous concentration alone cannot produce the displayed score. The 2024 EPA breakpoints and source precedence are covered in the release checks.

## หน้าแรกและคุณภาพอากาศ รุ่น 74

Cloudflare Worker `8a71b7a2-29a6-416e-bacc-bbbbb557a148` ใช้งานผ่าน deployment `098da0f5-828f-4dcf-a056-6e72d8916433` โดยอ่าน app.js และ app.css จาก `scntun-site/campus-5db4848a-v1/` ใน R2 ส่วนไฟล์แผนที่ยังใช้ของรุ่น 73 ไม่มีการเปลี่ยนฐานข้อมูล หากต้องย้อนกลับให้เลือก Worker รุ่น 73 แล้วเก็บไฟล์ทั้งสองรุ่นไว้จนแคชหมดอายุ

### จุดเริ่มต้นสำหรับผู้พัฒนาต่อ

| งาน | ไฟล์ | สิ่งที่ต้องระวัง |
| --- | --- | --- |
| ปกโรงเรียนและทางลัด | app/campus/home.mjs | หน้าแรกใช้ Cover ร่วมกัน หน้า Welcome ต้องไม่มีลิงก์ไปบริการภายใน |
| การจัดวางและภาพไล่จาง | app/campus/home.css | ล็อกเฉพาะหน้า guest และเปิดให้เลื่อนภายในเมื่อขยายตัวอักษร |
| นโยบาย บริการ และการเคลื่อนไหว | app/campus/portal.css | ตรวจทั้งโหมดมืดและการลดการเคลื่อนไหว |
| US AQI | app/campus/air.mjs | airIndex ทำงานที่ Worker ส่วน createAirPanel ใช้ในหน้าเว็บ |
| เชื่อมกับโค้ดรุ่นเดิม | scripts/campus/adapter.mjs | ชื่อย่อของบันเดิลเก่าอยู่ที่นี่ หากตำแหน่งที่ใช้เชื่อมเปลี่ยน ให้หยุดและตรวจรุ่นตั้งต้น |

### สร้างและทดสอบ

ใช้ Node 24 และไฟล์รุ่น 73 ที่เก็บแยกจาก Git ตามขั้นตอนก่อนหน้า รวม worker.mjs, app.js, app.css, bundle-HALLDATA72.js และ bundle-HALL3D72.js

```sh
node scripts/campus/build.mjs /path/to/v73 /path/to/v74
node --check /path/to/v74/app.js
node --check /path/to/v74/worker.mjs
node scripts/campus/check-home.mjs
node scripts/check-identity.mjs /path/to/v74
```

ฟังก์ชันที่ส่งเข้า adapter ต้องใช้ค่าจากพารามิเตอร์หรือตัวแปรภายในเท่านั้น เพราะบิลด์จะนำซอร์สฟังก์ชันไปประกอบกับบันเดิลเดิม รุ่นใหม่ต้องใช้ชื่อ revision ใหม่ทุกครั้งเพื่อแยกแคชและเก็บทางย้อนกลับ ห้ามนำไฟล์บันเดิลจริงหรือคีย์ขึ้น Git

ทดสอบด้วยข้อมูลจำลองก่อนเผยแพร่ แล้วเปิด URL ตัวอย่างของ Worker เพื่อตรวจตำแหน่งปุ่ม Google และยืนยันว่าผู้เยี่ยมชมเห็นเพียงหน้าแรก ลองเปิดข่าว ปฏิทิน บริการ และเรื่องของฉันด้วยบัญชีทดสอบที่ได้รับสิทธิ์ ตรวจว่าเมื่อลงชื่อออกแล้วปุ่มย้อนกลับไม่แสดงข้อมูลส่วนตัว

รุ่นนี้ยกเลิกการเรียก IQAir และใช้แหล่งข้อมูลเดิมตามลำดับ Air4Thai ภายใน 10 กม. ค่าเฉลี่ย 24 ชม. จาก GISTDA และดัชนี PM2.5 แบบ US AQI จาก Open-Meteo/CAMS เมื่อข้อมูลขาดหายให้แสดงว่ายังไม่มีข้อมูล ห้ามแสดงค่ารายชั่วโมงเป็นดัชนีโดยตรง

## SCNTUN รุ่น 75

Worker `f9e158b9-dd06-41eb-8e27-f5aa2e472bd4` · deployment `51b3bd96-a628-4429-bc90-4e1c58230981` · R2 `scntun-site/orbit-8a71b7a2-v1/`

รุ่นนี้ใช้สิทธิ์เดิมของ Supabase และไฟล์แผนที่เดิม ย้อนกลับได้ด้วย Worker รุ่น 74

| จุดแก้ไขใน app/orbit | หน้าที่ |
| --- | --- |
| cover.mjs | หน้าเข้าสู่ระบบและหน้าปกหลังเข้าสู่ระบบ |
| sky.mjs, space.mjs | วาดพื้นผิวหลุมดำครั้งเดียวต่อชุดสี ยาน และการขยับตามหน้า ใช้ชื่อธีมและตารางเวลาจากการตั้งค่าเว็บไซต์ |
| orbit.css, portal.css | ภาพปก การจัดวางหน้าภายใน กราฟ และการลดการเคลื่อนไหว |
| reports.mjs | ประเภทเรื่อง ข้อมูลเหตุการณ์ การทบทวนก่อนส่ง และประวัติส่วนตัว |
| conditions.mjs | ชุดข้อมูล 12 ชั่วโมงตามเวลาไทยและหน้าคุณภาพอากาศ |

กราฟใช้ฟิลด์ us_aqi_pm2_5 ของ Open-Meteo/CAMS ตัดชั่วโมงอนาคตออก และเว้นช่องที่ไม่มีข้อมูล ค่าที่แสดงเป็นดัชนีย่อย PM2.5 จากแบบจำลอง บางชั่วโมงอาจได้เลขซ้ำ เมื่อไม่มีค่าล่าสุดจึงใช้ดัชนีที่คำนวณจากค่าเฉลี่ย 24 ชั่วโมงแยกต่างหาก อย่าปะปนค่าสำรองลงในกราฟ

เรื่องที่ส่งยังเป็นข้อมูลส่วนตัวใน tickets และเก็บหมวดในบรรทัดแรกของ body ผู้ส่งอ่านได้เฉพาะของตนเอง สิทธิ์เจ้าหน้าที่ใช้กฎเดิมของ Worker การทดสอบควรใช้ข้อมูลจำลองเท่านั้น

สร้างจากชุดไฟล์รุ่น 74 ด้วย Node 24 และใช้ revision ใหม่ทุกครั้งที่อัปโหลด ห้ามเก็บชุดไฟล์จากระบบจริงไว้ใน Git

```sh
node scripts/orbit/build.mjs /path/to/v74 /path/to/v75
node --check /path/to/v75/app.js
node --check /path/to/v75/worker.mjs
node scripts/orbit/check.mjs
node scripts/check-identity.mjs /path/to/v75
```

เมื่อเปลี่ยนธีม ให้ทดสอบหน้าผู้เยี่ยมชม หน้าแรกนักเรียน และหน้าภายใน รวมทั้งเวลาที่เริ่มและสิ้นสุดธีม ก่อนเผยแพร่ให้ตรวจกราฟข้ามเที่ยงคืน เลือกแท่งด้วยแป้นพิมพ์ และทดสอบการกลับไปแก้ไขเรื่องก่อนส่ง

## SCNTUN รุ่น 76

Worker `142e4381-11cf-44dd-b7ba-ad258cd81761` · deployment `e7c54795-343a-4a01-91c3-e4f5e1ba9137` · R2 `scntun-site/tide-1cb8f9-v1/`

ใช้ไฟล์ตั้งต้นรุ่น 74 และตัวเชื่อมเดิมของรุ่น 75 สำหรับระบบสิทธิ์ แจ้งเรื่อง และคุณภาพอากาศ โดยเปลี่ยนส่วนแสดงผลเป็นธีมใต้ทะเล เก็บรุ่นเก่าไว้สำหรับย้อนกลับ

- app/tide/cover.mjs แยกหน้าผู้เยี่ยมชมออกจากทางลัดนักเรียน
- app/tide/sea.css กำหนดสี ฉากแต่ละหมวด ภาพเคลื่อนไหว และโหมดลดการเคลื่อนไหว เลือกโหมดมืดครั้งแรกและเคารพค่าที่ผู้ใช้บันทึกไว้
- ภาพ WebP แนวตั้ง แนวนอน และแนวปะการังอยู่ใน app/tide ภาพหน้าแรกใช้ตามแนวจอ สีปรับตามธีมที่ตั้งไว้ รูปและวิดีโอปกโรงเรียนที่บันทึกไว้เดิมยังอยู่ในระบบ แต่ไม่ได้แสดงทับฉากทะเล
- ก่อนเผยแพร่ครั้งต่อไป เปลี่ยน revision และใช้ชื่อไฟล์ภาพใหม่หากแก้ภาพ เพราะเบราว์เซอร์เก็บภาพเดิมได้นานหนึ่งปี

```sh
node scripts/tide/build.mjs /path/to/v74 /path/to/v76
node --check /path/to/v76/app.js
node --check /path/to/v76/worker.mjs
node scripts/tide/check.mjs
node scripts/check-identity.mjs /path/to/v76
```

ทดสอบเฉพาะข้อมูลจำลองในหน้าสมาชิก ตรวจเมนูที่จอแคบ โหมดสี หน้าแจ้งเรื่อง แผงผู้ดูแล และการเปลี่ยนแนวจอ จากนั้นตรวจหน้าผู้เยี่ยมชมบน URL ทดสอบและ URL จริง

## หน้าบริการนักเรียนและการแจ้งปัญหา รุ่น 83

Worker `f241331b-b56a-404b-839b-81af9043391f` · deployment `97d324a9-f600-4e08-9dc5-e6254066b315` · R2 `scntun-site/service-desk-c42677-v1/`

- เปิดบริการนักเรียนที่ /policies แล้วเลือกแจ้งปัญหา ลิงก์ /feedback และ /feedback#mine ยังใช้ได้
- รูปตรา สก. อยู่ที่ public/sk-crest.png ใช้เป็นไอคอนแท็บทุกหน้า
- โค้ดอยู่ใน app/desk, app/council/home.mjs และ app/orbit/reports.mjs ใช้สิทธิ์และ API ของรุ่น 82 ไม่มีการเปลี่ยนตารางในฐานข้อมูล
- หากต้องย้อนกลับ ให้เลือก Worker รุ่น 82 (`c42677ea-12e7-45bb-831e-0254f4ee351d`) ที่ 100% เก็บไฟล์เดิมที่ `scntun-site/council-92dc79-v1/` ไว้
- การสร้างซ้ำใช้ app.js และ app.css จาก R2 รุ่น 82 พร้อม worker.mjs ของรุ่น 82 ในโฟลเดอร์เดียวกัน เก็บไฟล์ Worker นอก Git และเปลี่ยนชื่อรุ่นไฟล์ทุกครั้งที่แก้ไข

```sh
node scripts/desk/build.mjs /path/to/v82 /path/to/v83
node --check /path/to/v83/app.js
node --check /path/to/v83/worker.mjs
node scripts/desk/check.mjs https://scntun.pages.dev
```

สคริปต์ตรวจหน้าเว็บใช้ Playwright กับ Chromium จำลองข้อมูลสมาชิกและการส่งเรื่องในเบราว์เซอร์ ปิดคำขอเขียนข้อมูลออกไปยังเซิร์ฟเวอร์

## รุ่น 84 · ประกาศ ท้องฟ้า และห้องประจำชั้น

Cloudflare Worker `e0d9221c-17f7-4b82-bfe6-fea6d15198eb` ใช้ชุดไฟล์ R2 `scntun-site/journal-f24133-v1/` หากต้องย้อนกลับให้ใช้รุ่น `f241331b-b56a-404b-839b-81af9043391f` ซึ่งยังใช้ไฟล์เดิมอยู่

ผู้ดูแลที่แก้หมุดได้ เข้า [ห้องประจำชั้นและหมุด](https://scntun.pages.dev/admin#pin) เพื่อเลือก PDF ตารางนักเรียนแบบเลือกข้อความได้ 1–6 ไฟล์ ใช้ฉบับเต็มของแต่ละระดับชั้น ระบบอ่านในเบราว์เซอร์ ตรวจภาคเรียนและเลขห้อง แก้เลขห้องในรายการก่อนกดเผยแพร่ได้ ไม่ส่ง PDF หรือตารางรายคาบไปยังเซิร์ฟเวอร์

- เทอมเดียวกันจะแทนที่เฉพาะระดับที่นำเข้า เมื่อเปลี่ยนเทอมให้เลือกไฟล์ทุกระดับพร้อมกัน ระบบจะแสดงเฉพาะชั้นของเทอมใหม่
- เก็บชุดปัจจุบันใน Supabase ตาราง content แถว campus-homerooms พร้อม revision เพื่อป้องกันการเขียนทับจากหน้าเก่า ตรวจสอบว่าเลขห้องตรงกับตำแหน่งเดียวบนผังอาคารปี 2565 ก่อนบันทึก
- ข้อมูลตั้งต้นมาจาก [ตาราง 2/2569](https://drive.google.com/drive/folders/1kDD2JNxLGb031u9vccYAW2u3dBLx5E4a?usp=sharing) รวม 86 ห้อง ลิงก์บริการและเบอร์โทรจาก [เว็บไซต์โรงเรียน](https://preview.ntun.ac.th/)
- ผู้เยี่ยมชมเห็นหัวข้อและวันที่ตามสิทธิ์เดิม เมื่อเข้าสู่ระบบแล้วเปิด /announcements เพื่อค้นหาและอ่านข่าวฉบับเต็มได้

สร้างซ้ำโดยเตรียม app.js และ app.css จาก R2 รุ่น 83 พร้อม bundle-HALLDATA72.js ของเวอร์ชันเดียวกัน และ worker.mjs ต้นฉบับในโฟลเดอร์นอก Git ไฟล์ spec.json เป็นข้อมูลสำหรับเผยแพร่ภายในเท่านั้น

```sh
node scripts/campus/journal-check.mjs
node scripts/campus/journal.mjs /path/to/v83 /path/to/v84
node --check /path/to/v84/app.js
node --check /path/to/v84/worker.mjs
```
