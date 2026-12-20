import { publicOrigin, siteTitle, siteDescription, homeImage } from "./share";
import { Anuphan, IBM_Plex_Sans_Thai } from "next/font/google";
import "./style.css";
import "./hub.css";
import "./interface.css";
import "./campus.css";
import "./portfolio.css";
const hub = IBM_Plex_Sans_Thai({
  subsets: ["thai", "latin"],
  weight: ["400", "600"],
  display: "swap",
  preload: false,
  variable: "--hub-type",
});
const font = Anuphan({ subsets: ["thai", "latin"], display: "swap" });
export const metadata = {
  metadataBase: new URL(publicOrigin),
  title: siteTitle,
  description: siteDescription,
  openGraph: {
    title: siteTitle,
    description: siteDescription,
    type: "website",
    locale: "th_TH",
    siteName: "SCNTUN",
    images: [homeImage],
  },
  twitter: {
    card: "summary_large_image",
    title: siteTitle,
    description: siteDescription,
    images: [homeImage],
  },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th">
      <body className={font.className + " " + hub.variable}>{children}</body>
    </html>
  );
}
