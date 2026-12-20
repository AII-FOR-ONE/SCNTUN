export const houseColors = ["สีเหลือง", "สีแดง", "สีส้ม", "สีเขียว", "สีม่วง"];

export function houseColor(value?: string) {
  const name = value?.trim().replace(/^(?:คณะ)?สี\s*/, "");
  return name ? "สี" + name : "";
}
