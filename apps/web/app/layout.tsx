import type { Metadata } from "next";
import type { ReactNode } from "react";
import "katex/dist/katex.min.css";
import "./style.css";
import "./reader.css";
import "./ambience.css";
import "./mobile.css";
export const metadata: Metadata = {
  title: "Study OS",
  description:
    "Study a topic through linked readings, worked examples, notes and review.",
  robots: { index: false, follow: false },
  icons: { icon: "/assets/logo.svg" },
};
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
