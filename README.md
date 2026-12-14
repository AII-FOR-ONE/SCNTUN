# สภานักเรียน SCNTUN

Next.js App Router, TypeScript, Tailwind, Supabase Auth และ Cloudflare R2 ใช้ Node.js 24 กับ npm

## เริ่มใช้งาน

1. รัน `npm ci` แล้วสร้าง `.env.local` จาก `.env.example` ใส่ค่าจริงในเครื่องหรือ Environment Variables บน Vercel เฉพาะสองตัวที่ขึ้นต้นด้วย NEXT_PUBLIC ใช้ในเบราว์เซอร์ ตั้ง TICKET_SECRET เป็นค่าสุ่มถาวรตั้งแต่ก่อนรับเรื่องจริง เช่น ผลของ `openssl rand -hex 32` หากไม่ตั้ง ระบบใช้ service key แทน การเปลี่ยนคีย์ที่ใช้สร้างรหัสย่อยจะทำให้ติดตามเรื่องเดิมไม่ได้ ตั้ง CRON_SECRET เป็นค่าสุ่มแยกกัน
2. ติดตั้งฐานใหม่โดยเปิด Supabase → SQL Editor → New query วางเนื้อหาทั้งไฟล์ [schema.sql](supabase/schema.sql) แล้วกด Run โปรเจกต์ที่ตั้งค่าในงานนี้ติดตั้งแล้ว ไฟล์รันซ้ำได้ แต่รายการตั้งต้นที่ลบไปจะถูกสร้างกลับ หากเปลี่ยนข้อมูลสำรองให้แก้ scripts/seed.mjs แล้วรัน `node scripts/seed.mjs` เพื่อสร้าง schema และ seed.json พร้อมกัน
3. เปิด Google ใน Supabase Authentication → Providers กรอก Google client ID และ secret ในแดชบอร์ดของ Supabase ตั้ง Authorized redirect URI ที่ Google Cloud เป็น URL callback ของ Supabase ซึ่งลงท้ายด้วย /auth/v1/callback ใน Supabase URL Configuration ตั้ง Site URL เป็นโดเมนเว็บจริงและอนุญาต URL ของเว็บที่ลงท้ายด้วย /auth/callback และ /auth/callback?admin=1 สำหรับทั้ง localhost และ production ค่าตัวแปร Google ในเครื่องไม่ได้ตั้ง provider ให้โดยอัตโนมัติ
4. เปิด R2 public access สำหรับไฟล์เผยแพร่ ใช้ `npm run r2` ด้วยคีย์ที่มีสิทธิ์แก้ bucket CORS และเขียน/ลบ object สคริปต์จะไม่เขียนทับไฟล์ตรวจสุขภาพที่มีอยู่ หากเป็น object-only key ให้ผู้ดูแลตั้ง CORS ใน Cloudflare ตาม scripts/setup-r2.mjs โดยตรง คีย์ของงานนี้ใช้กับ object ได้ และตั้ง CORS จาก Cloudflare API แล้ว เปลี่ยน r2.dev เป็น custom domain ก่อนเปิดใช้งานจริงในวงกว้าง
5. เริ่มด้วย `npm run dev` หรือ `npm run build && npm start` เข้า /admin ด้วย Google ที่ระบุใน bootstrap_profile การโอนเจ้าของจะลดบทบาทเจ้าของเดิมลงเป็น student ในธุรกรรมเดียวกัน เริ่มต้นด้วยหมวดวิชาและบริการนักเรียนโดยไม่มีข้อมูลบุคลากรหรือเอกสารสาธิต ตั้ง URL เกมจริงที่เมนู Roblox ภาพปกเปลี่ยนได้ในเมนูเว็บไซต์
6. Import repo ไป Vercel และกำหนด environment ก่อน build แล้วตรวจ URL ที่อนุญาตใน Supabase อีกครั้ง ตารางเวลาใน vercel.json ทำงานบน production deployment เท่านั้น การ ping ไม่รับประกันนโยบายพักฐานข้อมูลของผู้ให้บริการ

## การจัดการเว็บ

- ติดตั้งฐานเดิมที่มีตารางของ SCNTUN แล้วด้วย [ไฟล์อัปเดตสิทธิ์](supabase/migrations/20261215_staff_access.sql) ครั้งเดียว สำหรับฐานใหม่ใช้ schema.sql ได้เลย
- เจ้าของเว็บเข้าแผงผู้ดูแล → ข้อมูลและสิทธิ์ → สิทธิ์ผู้ใช้ ใส่อีเมล Google และเลือกบทบาท หากเป็นบัญชีใหม่ ระบบจะให้สิทธิ์เมื่อเข้าสู่ระบบครั้งแรก โดยไม่มีการส่งอีเมล บัญชีที่ไม่มีสิทธิ์เข้าแผงจะถูกนำกลับหน้าแรก นักเรียนยังเข้าบอร์ดด้วย Google จากหน้าคอมมูนิตี้ได้
- ทำเนียบใช้ภาพ PNG พื้นโปร่งใส ใส่ลำดับคน 1 สำหรับผู้นำ ตามด้วย 2, 3 และลำดับถัดไป ในคณะสีให้ใส่ชื่อสีเดียวกันทุกคนและตั้งลำดับคณะสีที่ประธาน
- เพิ่มชีทหลายไฟล์ตามลำดับที่ต้องการให้อ่าน แล้วเพิ่มข้อสอบโดยเลือกชื่อชีทเดียวกัน ตั้งธีมและช่วงวันที่ได้ที่ เว็บไซต์ → ตั้งค่าเว็บไซต์ → ธีมและสี

## แหล่งข้อมูลอัตโนมัติ

Worker ใช้ Cron Triggers สองรายการ ตั้ง `17 * * * *` สำหรับอ่าน RSS และตรวจปฏิทิน กับ `0 3 */3 * *` สำหรับตรวจการเชื่อมต่อ Supabase แยกกัน เก็บผลล่าสุดของแต่ละแหล่งใน R2 ที่ `scntun-site/discovery-v1.json` หากอ่านไม่ได้จะคงข้อมูลเดิมไว้และกรองกิจกรรมที่หมดเขตแล้ว หน้า Next.js แยกใช้แคชของ fetch ตามเวลาที่ตั้งใน app/feeds.ts

- [CAMPHUB](https://www.camphub.in.th/feed/) กรองกิจกรรมที่ระบุระดับมัธยม และ [Contest Thailand](https://contest-thailand.com/feed/) กรองการประกวดที่มีหมวดนักเรียน แสดงหัวข้อและลิงก์ไปยังผู้เผยแพร่ รายการที่ไม่พบวันปิดรับชัดเจนจะอยู่ในหน้ารวมประมาณสองสัปดาห์หลังลงข่าว ให้ตรวจเงื่อนไขกับผู้จัดก่อนสมัคร
- [วันหยุดไทย](https://calendar.google.com/calendar/ical/th.th%23holiday%40group.v.calendar.google.com/public/basic.ics) ตรวจรายวัน กรองเฉพาะวันหยุดนักขัตฤกษ์ และเพิ่มวันเข้าพรรษาถัดจากวันอาสาฬหบูชาเมื่อขาดในฟีด กำหนดหยุดเรียนให้ยึดประกาศโรงเรียน เพิ่มกิจกรรมโรงเรียนได้ที่ ข่าวและกิจกรรม → ปฏิทิน

## ทดสอบ

- `npx tsc --noEmit` และ `npm run build`
- `npm test` ตรวจบทบาท ตัวกรอง และรัน schema สองครั้งใน PGlite โดยจำลอง auth.users
- `npm run smoke` หลังเปิด production server ที่ localhost:3000 ตั้ง CHROMIUM_PATH หาก Chromium อยู่ที่อื่น
- `node scripts/ticket-check.mjs` ส่งเรื่องทดสอบที่มี UUID ไปยังเซิร์ฟเวอร์ในเครื่องและตรวจจากฐานจริงที่ตั้งค่าไว้ สคริปต์ลบเฉพาะเรื่องทดสอบของตัวเองเมื่อจบ
- สร้าง Worker ด้วย `npm ci --prefix scripts/edge` ตามด้วย `npm run build && node scripts/edge/build.mjs` แล้วใช้ `node scripts/edge/assets.mjs` อัปโหลดไฟล์สาธารณะไปยัง R2 เท่านั้น ใช้ไฟล์ scripts/edge/worker.mjs เป็นโมดูลของ Worker เปิด nodejs_compat ผูก bucket ชื่อ FILES และตั้งค่าคีย์ลับใน Cloudflare Secrets
- หลังสร้าง Worker ให้รัน `node scripts/edge/navigation-check.mjs` เพื่อตรวจเมนู การย้อนกลับและการดึงลงเพื่อรีเฟรช กำหนด TEST_URL เป็นโดเมน Cloudflare หากต้องการทดสอบเว็บจริง ส่วน `node scripts/edge/callback-check.mjs` จำลองการแลกรหัสเข้าสู่ระบบเฉพาะในเครื่อง

## ข้อมูลส่วนบุคคล

RLS จำกัดการเขียนผ่าน backend ซึ่งตรวจบัญชีกับ Supabase และอ่านบทบาทใหม่ทุกคำขอ เนื้อหาใน content และไฟล์ R2 เป็นสาธารณะ ห้ามอัปโหลดต้นฉบับที่ยังไม่ปิดข้อมูลส่วนบุคคล การลบรายการจาก CMS ไม่ลบ object ที่ URL เดิม ให้ลบไฟล์ที่ต้องถอนออกจาก R2 ด้วย

โหมดไม่ระบุตัวตนไม่ส่งคุกกี้ในคำขอส่งเรื่องและไม่ผูกบัญชีผู้ส่ง รหัสติดตามเก็บในรูป HMAC กลไกจำกัดความถี่ใช้ HMAC ของ IP ตามช่วงเวลาแยกจากตารางเรื่องร้องเรียน ผู้ดูแลที่มีสิทธิ์อ่านข้อความได้ โหมดนี้ไม่ใช่การเข้ารหัสแบบ zero-knowledge และผู้ให้บริการโครงสร้างพื้นฐานอาจมีบันทึกการเชื่อมต่อ กำหนดระยะเก็บข้อมูลและมาตรการดูแลไฟล์ส่งออกก่อนใช้งานจริง ไฟล์ส่งออกไม่รวมบัญชี Auth คีย์ รหัสย่อยติดตาม หรือไฟล์ R2

## เว็บต้นแบบเดิม

ไฟล์และคู่มือของเว็บ Cloudflare Worker เดิมอยู่ใน [legacy](legacy/README.md) หากต้องการทดสอบรุ่นเดิม ให้รันคำสั่งจากภายในโฟลเดอร์นั้น ข้อมูลเดิมใน ntun_entries ไม่ถูกย้ายเข้าตารางใหม่โดยอัตโนมัติ

## เครดิตภาพ

ตรา สก. จาก [เว็บไซต์โรงเรียน](https://www.ntun.ac.th/_files/webconfig/10106510_0_20220323-150408.png) และภาพ [Prakiow.jpg](https://commons.wikimedia.org/wiki/File:Prakiow.jpg) โดย BunBn ใช้ตาม [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) โดยเก็บไฟล์ต้นฉบับและจัดกรอบด้วย CSS
