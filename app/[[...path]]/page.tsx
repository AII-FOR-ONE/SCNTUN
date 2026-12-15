import { pageData } from "../page-data";
import seed from "../seed.json";
import Portal from "../portal";
import { notFound, redirect } from "next/navigation";
import { readFile } from "node:fs/promises";
export const dynamic = "force-dynamic";
export default async function Page({
  params,
}: {
  params: Promise<{ path?: string[] }>;
}) {
  const route = (await params).path?.join("/") || "";
  if (route==="festival") redirect("/#hub");
  if (
    ![
      "",
      "admin",
      "announcements",
      "calendar",
      "directory",
      "policies",
      "feedback",
      "contact",
      "pdpa",
      "guide",
      "terms",
      ...seed.filter((r) => r.kind === "policy").map((r) => "policies/" + r.id),
    ].includes(route)
  )
    notFound();
  const { ready, ...props } = await pageData(route);
  if (route === "admin" && props.role === "student") redirect("/");
  if (route === "admin" && props.role === "super_admin" && !ready)
    props.extra.sql = await readFile("supabase/schema.sql", "utf8");
  return <Portal {...props} />;
}
