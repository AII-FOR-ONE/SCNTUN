export const themes: Record<string, string> = {
  default: "อัตโนมัติตามเทศกาล",
  plain: "ปกติตลอดปี",
  newyear: "ปีใหม่",
  children: "วันเด็ก",
  lunar: "ตรุษจีน",
  valentine: "วาเลนไทน์",
  songkran: "สงกรานต์",
  motherday: "วันแม่",
  science: "สัปดาห์วิทยาศาสตร์",
  halloween: "ฮาโลวีน",
  loykrathong: "ลอยกระทง",
  christmas: "คริสต์มาส",
  mourning: "ไว้อาลัย",
};
export function season(
  day: string,
  site: { theme?: string; start?: string; end?: string },
) {
  if (
    site.theme &&
    site.theme !== "default" &&
    (!site.start || day >= site.start) &&
    (!site.end || day <= site.end)
  )
    return site.theme === "plain" ? "default" : site.theme;
  const md = day.slice(5),
    d = new Date(day + "T12:00:00Z");
  if (md >= "12-29" || md <= "01-03") return "newyear";
  if (md >= "01-08" && md <= "01-14" && d.getUTCDay() === 6) return "children";
  if (md === "02-14") return "valentine";
  if (md >= "04-12" && md <= "04-16") return "songkran";
  if (md === "08-12") return "motherday";
  if (md >= "08-16" && md <= "08-20") return "science";
  if (md >= "10-29" && md <= "10-31") return "halloween";
  if (md >= "12-20" && md <= "12-26") return "christmas";
  if (md < "03-01") {
    try {
      const lunar = new Intl.DateTimeFormat("en-u-ca-chinese", {
        day: "numeric",
        month: "numeric",
        timeZone: "Asia/Bangkok",
      });
      if (
        lunar.resolvedOptions().calendar === "chinese" &&
        /^1\/[1-3]$/.test(lunar.format(d))
      )
        return "lunar";
    } catch {}
  }
  // Thai lunar dates move each year. Use verified dates or a council date override.
  if (
    [
      "2026-11-24",
      "2027-11-13",
      "2028-11-02",
      "2029-11-21",
      "2030-11-10",
    ].includes(day)
  )
    return "loykrathong";
  return "default";
}
