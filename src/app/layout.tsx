import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "My Study OS — Personal Study Workspace",
  description: "Plan your study, track focused time and build consistent learning habits.",
  manifest: "/manifest.json",
  themeColor: "#101b33"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
