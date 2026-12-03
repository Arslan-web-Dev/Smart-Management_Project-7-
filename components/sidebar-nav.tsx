"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { signOutAction } from "@/lib/actions/auth";
import { initials } from "@/lib/format";

const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: "▦" },
  { href: "/budget", label: "Budget Maker", icon: "▣" },
  { href: "/feasibility", label: "Feasibility Advisor", icon: "◈" },
  { href: "/assessments", label: "Assessments", icon: "▤" },
  { href: "/settings", label: "Settings", icon: "⚙" },
];

export function SidebarNav({
  name,
  email,
}: {
  name: string;
  email: string;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        className="mobile-nav-toggle"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls="app-sidebar"
      >
        <span className="brand-mark small">SM</span>
        <span>SmartManage</span>
        <span aria-hidden="true">{open ? "×" : "☰"}</span>
      </button>

      <aside id="app-sidebar" className={`app-sidebar${open ? " open" : ""}`}>
        <Link href="/dashboard" className="app-brand" onClick={() => setOpen(false)}>
          <span className="brand-mark">SM</span>
          <span>
            <strong>SmartManage</strong>
            <small>SMB WORKSPACE</small>
          </span>
        </Link>

        <div className="app-nav-label">Workspace</div>
        <nav className="app-nav" aria-label="Main navigation">
          {NAV.map((item) => {
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={active ? "active" : undefined}
                aria-current={active ? "page" : undefined}
                onClick={() => setOpen(false)}
              >
                <span aria-hidden="true">{item.icon}</span>
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="app-sidebar-foot">
          <div className="app-user">
            <span className="avatar">{initials(name)}</span>
            <span className="app-user-text">
              <strong>{name}</strong>
              <small>{email}</small>
            </span>
          </div>
          <form action={signOutAction}>
            <button type="submit" className="btn secondary full-width">
              Sign out
            </button>
          </form>
        </div>
      </aside>
    </>
  );
}
