import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./app.css";

export const metadata: Metadata = {
  title: {
    default: "SmartManage | SMB Feasibility & Budget Planning",
    template: "%s | SmartManage",
  },
  description:
    "Secure multi-user business feasibility assessment and project budget management for small businesses.",
  applicationName: "SmartManage",
  authors: [{ name: "SmartManage" }],
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#101b32",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
