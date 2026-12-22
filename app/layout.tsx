import { Anuphan } from "next/font/google";
import PageTransition from "./PageTransition";
import "./style.css";
import "./redesign.css";

const font = Anuphan({ subsets: ["thai", "latin"], display: "swap" });

export const metadata = {
  icons: { icon: "/sk-crest.png", apple: "/sk-crest.png" },
  title: "สภานักเรียน SCNTUN",
  description: "พื้นที่ข่าวสาร บริการ และเสียงของนักเรียน เตรียมอุดมศึกษาน้อมเกล้า",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th">
      <body className={font.className}>
        <PageTransition>{children}</PageTransition>
      </body>
    </html>
  );
}
