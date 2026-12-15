import fs from "node:fs";
const rows = [];
const add = (kind, title, fields = {}, id = kind + rows.length) =>
  rows.push({ kind, id, data: { title, ...fields } });
add(
  "site",
  "สภานักเรียน",
  {
    name: "SCNTUN",
    school: "โรงเรียนนวมินทราชินูทิศ เตรียมอุดมศึกษาน้อมเกล้า",
    body: "เสียงของนักเรียน พลังของการเปลี่ยนแปลง",
    image: "/school.png",
    color: "#2458df",
    theme: "default",
    contact:
      "ห้องสภานักเรียน • 248/89 หมู่บ้านสัมมากร ถนนรามคำแหง แขวงสะพานสูง เขตสะพานสูง กรุงเทพมหานคร 10240",
    url: "https://www.ntun.ac.th/",
    ...JSON.parse(fs.readFileSync("app/docs.json", "utf8")),
    hero: "คณะกรรมการสภานักเรียน",
    webTitle: "สภานักเรียน SCNTUN",
    subtitle: "Student Council",
    crest: "/school-crest.png",
    crown: "/phra-kiao.jpg",
  },
  "site",
);
[
  "ติวยังไงให้ได้ 4",
  "เก็บพอร์ตเก็บค่าย",
  "คอมมูนิตี้ใกล้ฉัน",
  "ฝุ่นตัวร้าย",
  "โรงเรียนในฝัน",
].forEach((v, i) =>
  add(
    "policy",
    v,
    {
      body: [
        "คำนวณเกรด ชีทสรุป และแบบทดสอบ",
        "รวมพอร์ตรุ่นพี่ ค่าย และการแข่งขัน",
        "แจ้งของหาย หาเพื่อนร่วมทีม ตั้งโพล และคุยกัน",
        "เช็กสภาพอากาศและค่าฝุ่นก่อนออกสนาม",
        "แผนที่ห้องเรียนและจุดสำคัญภายในโรงเรียน",
      ][i],
    },
    ["academic", "portfolio-camp", "community", "pm25", "school-map"][i],
  ),
);
for (const title of [
  "คณิตศาสตร์",
  "วิทยาศาสตร์",
  "ภาษาอังกฤษ",
  "สอวน.คอม",
  "สอวน.คณิต",
  "TGAT/TPAT",
])
  add("subject", title, {}, "subject" + (rows.length + 3));
fs.writeFileSync("app/seed.json", JSON.stringify(rows, null, 2));
fs.writeFileSync(
  "supabase/schema.sql",
  fs.readFileSync("scripts/base.sql", "utf8") +
    fs.readFileSync("supabase/migrations/20261215_staff_access.sql", "utf8") +
    fs.readFileSync("supabase/migrations/20261216_community.sql", "utf8") +
    fs.readFileSync("supabase/migrations/20261217_lake_search.sql", "utf8") +
    "\ninsert into public.content(id,kind,data) values\n" +
    rows
      .map(
        (r) =>
          "('" +
          r.id +
          "','" +
          r.kind +
          "','" +
          JSON.stringify(r.data).replaceAll("'", "''") +
          "')",
      )
      .join(",\n") +
    " on conflict do nothing;\ncommit;\n",
);
