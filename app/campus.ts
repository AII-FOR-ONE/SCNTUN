import floors from "./floors.json";

// Rectangles are in the supplied 970-wide plan coordinate system. Preserve
// both 2502 entries (page 8); the room number alone isn't a unique key.
export const levels = [0, 7, 7, 2];
export function floorInfo(b: number, f: number) {
  return floors[`${b}${f}` as keyof typeof floors];
}
export const rooms = Object.entries(floors).flatMap(([key, data]) =>
  data.rooms.map(([n, name, x, y, w, h], i) => {
    const building = Number(key[0]),
      floor = Number(key[1]),
      code = n ? String(n) : "";
    return {
      id: key + "-" + (code || "p" + i),
      building,
      floor,
      code,
      name: String(name),
      title: (code ? code + " · " : "") + name,
      where: "อาคาร " + building + " ชั้น " + floor,
      // The original sheet has the two lift captions exchanged. Keep
      // stable room IDs and assign the actual shafts as seen from the gate.
      x:
        building === 1 && name === "ลิฟต์ใหญ่"
          ? 847
          : building === 1 && name === "ลิฟต์เล็ก"
            ? 104
            : +x,
      y: +y,
      w: +w,
      h: +h,
    };
  }),
);
export type Room = (typeof rooms)[number];
export function numbers(s: string) {
  return s.replace(/[๐-๙]/g, (d) => String(d.charCodeAt(0) - 3664));
}
export function matchesRoom(r: Room, s: string) {
  const text = (r.title + " " + r.where).toLowerCase().replace(/\s|\./g, "");
  const terms = numbers(s.toLowerCase())
    .replace(/ห้อง\s*(?=ม?\.?\s*\d)/g, "")
    .replace(/\s*\/\s*/g, "/")
    .replace(/(ชั้น|อาคาร|ม\.?)\s+(?=\d)/g, "$1")
    .replace(/\./g, "")
    .trim()
    .split(/\s+/);
  return terms.every((t) =>
    /^ม?\d\/\d+$/.test(t)
      ? r.name === "ม." + t.replace(/^ม/, "")
      : /^\d{3,}$/.test(t)
        ? r.code.startsWith(t)
        : text.includes(t),
  );
}
// School-local axes (measured from the relative positions in the aerial views).
// Building 1 is the anchor. Use the same footprint for the structure and room slices.
export const blocks = {
  // Seen from the entrance, the long EP facade faces the lawn on the right.
  // The ridge of the multipurpose hall runs towards the gate on the left.
  two: { x: 139, z: -25.5, width: 50, depth: 17 },
  three: { x: -16, z: -13, width: 32, depth: 44 },
};
export const aiHouse = { x: blocks.two.x, z: 9, width: 15, depth: 6.4 };
export const links = [
  {
    building: 2,
    x1: 110,
    x2: blocks.two.x - blocks.two.width / 2,
    z: -21,
    floors: [1, 3, 4, 5, 6],
  },
  {
    building: 3,
    x1: blocks.three.x + blocks.three.width / 2,
    x2: 6,
    z: -21,
    floors: [1, 2],
  },
];
export const accessView = 12;
export const places = [
  { title: "ทั้งโรงเรียน", x: 10, z: 43, y: 0, span: 437 },
  { title: "อาคาร 1", aliases: "ตึก 1", x: 58, z: -10, y: 28, span: 132 },
  {
    title: "อาคาร 2",
    ...blocks.two,
    y: 28,
    span: 70,
    aliases: "ตึก 2 ตึกอีพี EP อาคารอีพี",
  },
  {
    title: "อาคาร 3",
    ...blocks.three,
    y: 15,
    span: 71,
    aliases: "ตึก 3 อาคารอเนกประสงค์",
  },
  {
    title: "สนามฟุตบอล",
    aliases: "สนามบอล ลู่วิ่ง",
    x: -108,
    z: 6,
    y: 0,
    span: 129,
  },
  { title: "สนามบาสและวอลเลย์", x: -56, z: -9, y: 15, span: 99 },
  { title: "ประตูโรงเรียน", x: 43, z: 25, y: 5, span: 57 },
  { title: "เซเว่น", x: 43, z: 55, y: 6, span: 44 },
  { title: "ลานหน้าเสาธง", x: 53.5, z: 8, y: 4, span: 72 },
  { title: "ยิม", x: -96, z: 53, y: 6, span: 49 },
  {
    title: "อัฒจันทร์",
    aliases: "อัศจันทร์ อัฒจรรย์ สแตนด์ เชียร์",
    hint: "อยู่ริมสนามฟุตบอลฝั่งเหนือ แบ่งเป็นสองช่วง",
    x: -146,
    z: 5,
    y: 7,
    span: 83,
  },
  { title: "อาคารข้างยิม", x: -128, z: 53, y: 6, span: 50 },
  {
    title: "ทางเข้า–ออก",
    x: 49,
    z: 39,
    y: 0,
    span: 225,
    aliases: "วนรถ รับส่ง รับ-ส่ง ทางรถ ถนน ซอยรามคำแหง 110 สัมมากร หมู่บ้าน ทางออก",
    hint: "แนวถนนโดยประมาณจากซอยรามคำแหง 110 ผ่านป้อมยามไปลานวนรถ · ให้ยึดป้ายจราจรและคำแนะนำของโรงเรียน",
  },
  {
    title: "ป้อมยาม",
    x: 29,
    z: 25,
    y: 4,
    span: 34,
    aliases: "จุดคัดกรอง รปภ",
    hint: "ทางเข้าคนเดินอยู่ข้างป้อมหลังคาแดง",
  },
  {
    title: "ป้ายรถเมล์",
    x: 83,
    z: 39,
    y: 4,
    span: 52,
    aliases: "รถโดยสาร ศาลา ป้ายรถประจำทาง",
    hint: "ข้างสวนและบ่อน้ำ ใกล้ลานรับส่ง",
  },
  {
    title: "สวนและบ่อน้ำ",
    x: 111,
    z: 27,
    y: 1,
    span: 74,
    aliases: "แอ่งน้ำ สวนหย่อม",
  },
  {
    title: "บ้านไม้ AI",
    ...aiHouse,
    y: 5.8,
    span: 30,
    aliases: "บ้านไม้เอไอ เรือนไม้ บ้านเอไอ บ้าน AI",
    hint: "สนามหญ้าหน้าอาคาร 2 ฝั่งสวน · บ้านไม้หลังคาสีเข้มติดแผงโซลาร์",
  },
  { title: "ลานรับส่ง", x: 88, z: 58, y: 1, span: 77, aliases: "ที่จอดรถ จุดรับส่ง" },
  ...links.map((l) => ({
    title: "ทางเชื่อม 1–" + l.building,
    aliases: "ทางเชื่อมอาคาร " + l.building + " ทางไปตึก " + l.building,
    x: (l.x1 + l.x2) / 2,
    z: l.z,
    y: Math.max(...l.floors) * 3.75,
    span: 55,
    hint:
      l.building === 3
        ? "ทางเดินมีหลังคาระหว่างอาคาร 1 และ 3 · สะพานเชื่อมชั้น 2"
        : "ผังอาคาร 1 ระบุทางไปอาคาร " +
          l.building +
          " ที่ชั้น " +
          l.floors.join(" · "),
  })),
  {
    title: "หอนาฬิกา",
    x: 91.6,
    z: 2,
    y: 23,
    span: 49,
    aliases: "นาฬิกา ตึกนาฬิกา",
    hint: "ปีกขวาของอาคาร 1 เมื่อมองจากประตูโรงเรียน",
  },
  {
    title: "ศาลาไม้",
    x: 21.7,
    z: 31.76,
    y: 4,
    span: 24,
    aliases: "ศาลาพักคอย ศาลาริมทาง",
    hint: "ศาลาพักคอยริมทาง · ตำแหน่งโดยประมาณ",
  },
  {
    title: "แนวถังน้ำ",
    x: -73.6,
    z: 44,
    y: 3,
    span: 30,
    aliases: "ถังเก็บน้ำ แทงก์น้ำ ลานจอดรถ",
    hint: "ข้างแนวที่จอดรถฝั่งยิม",
  },
  {
    title: "โถงชั้นล่าง",
    x: 11,
    z: -21,
    y: 3,
    span: 42,
    aliases: "โถงทางเดิน ใต้ตึก",
    hint: "มุมจำลองโถงทางเดินชั้นล่าง",
  },
  {
    title: "ม้านั่งใต้ต้นไม้",
    x: 26,
    z: -11,
    y: 3,
    span: 30,
    aliases: "ม้านั่งล้อมต้นไม้ ที่นั่ง จุดพัก",
    hint: "จุดพักริมลาน · ตำแหน่งโดยประมาณ",
  },
  {
    title: "ป้ายโรงเรียน",
    x: 53.5,
    z: 25,
    y: 6,
    span: 39,
    aliases: "ซุ้มประตู หน้าโรงเรียน ศาลพระ",
    hint: "ป้ายด้านหน้าลานเสาธง มองจากทางเข้าหลัก",
  },
];
export type View = { place: number; floor: number; room?: Room };
// Looking in from the gate, positive X points towards Building 2.
export function footprint(r: Room) {
  const [x0, y0] = floorInfo(r.building, r.floor).crop;
  const { x, y, w, h } = r,
    u = x + w / 2,
    v = y + h / 2;
  if (r.building === 1)
    return {
      x: 58 + ((u - 485) * 104) / 900,
      z: -34 + ((v - 125) * 50) / 434,
      w: (w * 104) / 900,
      d: (h * 50) / 434,
    };
  // Pages 8 and 9 already share the same orientation as the gate view.
  // Discard the page margins before mapping room centres into the footprint.
  const ep = r.building === 2;
  const block = ep ? blocks.two : blocks.three;
  const sx = block.width / (ep ? 398 : 361);
  const sz = block.depth / (ep ? 121 : 540);
  return {
    x: block.x - block.width / 2 + (u - x0 - 7) * sx,
    z: block.z - block.depth / 2 + (v - y0 - (ep ? 6 : 8)) * sz,
    w: w * sx,
    d: h * sz,
  };
}
