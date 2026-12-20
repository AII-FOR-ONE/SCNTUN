export const publicOrigin = "https://scntun.pages.dev";
export const loginOrigin = "https://scntun.ferbilaygarlamer.workers.dev";
export const siteTitle = "สภานักเรียน SCNTUN";
export const siteDescription =
  "ข่าวสาร กิจกรรม และบริการนักเรียน โรงเรียนนวมินทราชินูทิศ เตรียมอุดมศึกษาน้อมเกล้า";
export const homeImage = {
  url: "/scntun-home.jpg",
  width: 1200,
  height: 630,
  alt: "หน้าแรกเว็บไซต์สภานักเรียน SCNTUN",
};

// Only constants and paths from the route allowlist are interpolated here.
export function shareTags(path: string) {
  const directory = path === "/directory";
  const title = directory ? "ทำเนียบสภานักเรียน SCNTUN" : siteTitle;
  const description = directory
    ? "รู้จักคณะกรรมการสภานักเรียน โรงเรียนนวมินทราชินูทิศ เตรียมอุดมศึกษาน้อมเกล้า"
    : siteDescription;
  const image = publicOrigin + homeImage.url;
  const tags = {
    "og:type": "website",
    "og:locale": "th_TH",
    "og:site_name": "SCNTUN",
    "og:title": title,
    "og:description": description,
    "og:url": publicOrigin + path,
    "og:image": image,
    "og:image:type": "image/jpeg",
    "og:image:alt": homeImage.alt,
    "og:image:width": homeImage.width,
    "og:image:height": homeImage.height,
    description,
    "twitter:card": "summary_large_image",
    "twitter:title": title,
    "twitter:description": description,
    "twitter:image": image,
  };
  return (
    "<title>" +
    title +
    "</title>" +
    Object.entries(tags)
      .map(
        ([key, value]) =>
          `<meta ${key.startsWith("og:") ? "property" : "name"}="${key}" content="${value}">`,
      )
      .join("\n")
  );
}
