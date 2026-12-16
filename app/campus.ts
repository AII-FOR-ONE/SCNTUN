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
      x: +x,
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
export const places = [
  { title: "ทั้งโรงเรียน", x: -10, z: 6, y: 0, span: 427 },
  { title: "อาคาร 1", x: 58, z: -10, y: 28, span: 132 },
  { title: "อาคาร 2", x: -19, z: -18, y: 28, span: 67 },
  { title: "อาคาร 3", x: 135, z: -20, y: 9, span: 68 },
  { title: "สนามฟุตบอล", x: -137, z: -9, y: 0, span: 117 },
  { title: "สนามบาสและวอลเลย์", x: -66, z: -10, y: 15, span: 83 },
  { title: "ประตูโรงเรียน", x: 49, z: 38, y: 5, span: 51 },
  { title: "เซเว่น", x: 24, z: 59, y: 6, span: 41 },
  { title: "ลานหน้าเสาธง", x: 58, z: 0, y: 2, span: 67 },
  { title: "ยิม", x: -110, z: 34, y: 6, span: 42 },
  { title: "อัฒจันทร์", x: -137, z: -46, y: 7, span: 84 },
  { title: "อาคารข้างยิม", x: -151, z: 34, y: 6, span: 42 },
];
export type View = { place: number; floor: number; room?: Room };
// From the entrance, building 2 is on the left. Page 1 has it on the
// right, hence the reversed horizontal axis. Building 3 runs lengthwise.
export function footprint(r: Room) {
  const [x0, y0] = floorInfo(r.building, r.floor).crop;
  const { x, y, w, h } = r,
    u = x + w / 2,
    v = y + h / 2;
  if (r.building === 1)
    return {
      x: 58 + ((485 - u) * 104) / 900,
      z: -34 + ((v - 125) * 50) / 434,
      w: (w * 104) / 900,
      d: (h * 50) / 434,
    };
  if (r.building === 2)
    return {
      x: -38 + ((u - x0 - 7) * 38) / 398,
      z: -31 + ((v - y0 - 6) * 26) / 121,
      w: (w * 38) / 398,
      d: (h * 26) / 121,
    };
  return {
    x: 112 + ((v - 90) * 46) / 540,
    z: -34 + ((u - x0 - 7) * 28) / 361,
    w: (h * 46) / 540,
    d: (w * 28) / 361,
  };
}
