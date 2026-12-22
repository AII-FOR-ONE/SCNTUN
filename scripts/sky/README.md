# SCNTUN · Sky v78

แก้ข้อความและทางลัดใน app/sky/cover.mjs ส่วนฉากใช้ scene.mjs และ sky.css ร่วมกันทั้งหน้าต้อนรับ หน้าสมาชิก และส่วนจัดการ รูป dawn78.webp และ moon78.webp เป็นคู่ภาพเช้าและกลางคืน

รันจากรากโปรเจกต์ด้วย Node โดยใช้ชุดไฟล์ต้นฉบับ v74 ที่มี app.css, app.js, worker.mjs, bundle-HALLDATA72.js และ bundle-HALL3D72.js

```sh
node scripts/sky/build.mjs v74 v78
node --check v78/app.js
node --check v78/worker.mjs
node scripts/check-identity.mjs v78
node scripts/sky/check.mjs
```

สคริปต์ต่อกับ scripts/orbit/adapter.mjs เพื่อใช้ระบบเดิม เมื่อเปลี่ยนไฟล์ให้ตั้งชื่อ revision ใหม่ใน build.mjs และเปลี่ยนชื่อไฟล์ภาพที่เก็บแคชนานหากแก้ภาพ อัปโหลด app.js, app.css และภาพ WebP ไปที่ R2 scntun-site/<revision>/ แล้วทดสอบ Worker preview ก่อนเปลี่ยน production เก็บ bindings และ scheduled handler เดิมไว้ ตรวจโหมดสว่าง มืด และลดการเคลื่อนไหวบนจอเล็กเสมอ

รุ่นนี้เผยแพร่ผ่าน Worker scntun โดยตรง ตรวจการตั้งค่า CI ก่อนรวมเข้า main เพื่อป้องกันการเผยแพร่เว็บคนละรุ่นทับ
