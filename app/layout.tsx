import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "SmartManage | Business Planning Workspace", description: "A premium SMB workspace for feasibility and budget planning" };
export default function RootLayout({children}:{children:React.ReactNode}) {
  return <html lang="en"><body>{children}</body></html>;
}
