export const schoolDomain = "ntun.ac.th";
export function schoolAddress(email: string) {
  return /^[^@\s]+@ntun\.ac\.th$/i.test(email);
}
