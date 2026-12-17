import type { Data, Row } from "./model";

export function publishedPortfolio({ kind, data }: Row) {
  const file = /^(?:https:\/\/[a-z0-9.-]+(?::443)?|)\/(?!\/)[^\s\\]+$/i;
  return (
    kind === "portfolio" &&
    data.consent === true &&
    data.redacted === true &&
    file.test(data.url) &&
    /\.pdf$/i.test(data.url) &&
    file.test(data.image) &&
    /\.(png|jpe?g|webp)$/i.test(data.image)
  );
}

const universities = [
  [
    "จุฬาลงกรณ์มหาวิทยาลัย",
    "จุฬา",
    "มจุฬา",
    "จุฬาลงกรณ์",
    "chula",
    "cu",
    "chulalongkorn university",
  ],
  ["มหาวิทยาลัยธรรมศาสตร์", "ธรรมศาสตร์", "มธ", "tu", "thammasat university"],
  [
    "มหาวิทยาลัยเกษตรศาสตร์",
    "เกษตรศาสตร์",
    "ม.เกษตร",
    "มก",
    "ku",
    "kasetsart university",
  ],
  ["มหาวิทยาลัยมหิดล", "มหิดล", "mu", "mahidol university"],
  ["มหาวิทยาลัยเชียงใหม่", "เชียงใหม่", "มช", "cmu", "chiang mai university"],
  ["มหาวิทยาลัยขอนแก่น", "ขอนแก่น", "มข", "kku", "khon kaen university"],
  ["มหาวิทยาลัยศรีนครินทรวิโรฒ", "มศว", "swu"],
  ["มหาวิทยาลัยศิลปากร", "ศิลปากร", "su", "silpakorn university"],
  ["มหาวิทยาลัยเทคโนโลยีพระจอมเกล้าธนบุรี", "บางมด", "มจธ", "kmutt"],
  [
    "มหาวิทยาลัยเทคโนโลยีพระจอมเกล้าพระนครเหนือ",
    "พระจอมเกล้าพระนครเหนือ",
    "มจพ",
    "kmutnb",
  ],
  ["สถาบันเทคโนโลยีพระจอมเกล้าเจ้าคุณทหารลาดกระบัง", "ลาดกระบัง", "สจล", "kmitl"],
];

function clean(s: string) {
  return s
    .normalize("NFC")
    .toLowerCase()
    .replace(/[.ฯ\u200b]/g, "")
    .replace(/วิศวะ?กรรมศาสตร์|วิศวะกรรม|วิศวะ|engineering/gu, "วิศวกรรม");
}
function key(s: string) {
  return clean(s).replace(/\s+/g, "");
}
const names = new Map(
  universities.flatMap(([full, ...aliases]) =>
    [full, ...aliases].map((name) => [key(name), full] as const),
  ),
);
export function universityName(value = "") {
  const name = value.trim();
  return names.get(key(name)) || name;
}
export function facultyName(value = "") {
  const name = value.trim().replace(/^คณะ\s*/, "");
  return key(name) === "วิศวกรรม" ? "วิศวกรรมศาสตร์" : name;
}

// Admission searches require a university supplied by the uploader.
export function portfolioQuery(query: string) {
  const text = clean(query.trim()).replace(
    /^(?:ค้นหา|หา)?(?:พอร์ต(?:ของ)?(?:รุ่นพี่|คน)?(?:ที่)?|คนที่|คน)?(?:สอบ)?ติด/,
    "ติด",
  );
  const admission = text.startsWith("ติด");
  const terms = text
    .replace(/^ติด/, "")
    .replace(/คณะ\s*/g, " ")
    .replace(/วิศวกรรม/g, " วิศวกรรม ")
    .replace(/^(?:หา)?พอร์ต(?:ของ)?/, "")
    .split(/[\s,\/]+/)
    .filter(Boolean)
    .map((term) => ({ word: term, institution: names.get(term) }));
  return (data: Data) => {
    const university = universityName(data.university);
    if (admission && !university) return false;
    const fields = [
      university,
      data.university,
      data.faculty,
      data.track,
      admission ? "" : data.title,
    ]
      .filter(Boolean)
      .map(key);
    return terms.every(({ word, institution }) => {
      if (!institution) return fields.some((field) => field.includes(word));
      if (admission) return university.includes(institution);
      return fields.some(
        (field) =>
          field.includes(institution) ||
          (word.length > 2 && field.includes(word)),
      );
    });
  };
}
