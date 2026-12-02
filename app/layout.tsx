import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "BizPlan AI | Business Feasibility Planner", description: "Business startup budgeting and feasibility planning dashboard" };
export default function RootLayout({children}:{children:React.ReactNode}) {
  return <html lang="en"><body>{children}</body></html>;
}
