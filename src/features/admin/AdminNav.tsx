"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/kudos", label: "Kudos" },
  { href: "/admin/members", label: "Members" },
  { href: "/admin/islands", label: "Islands" },
  { href: "/admin/banner", label: "Banner" },
  { href: "/admin/moderation", label: "Blocked words" },
];

export function AdminNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Admin" className="flex gap-1 md:flex-col">
      {links.map(({ href, label }) => {
        const current = href === "/admin" ? pathname === href : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            prefetch="shell"
            aria-current={current ? "page" : undefined}
            className={`flex min-h-10 items-center px-3 text-sm font-semibold ${
              current ? "bg-ink text-paper" : "text-ink hover:bg-[var(--wash)]"
            }`}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
