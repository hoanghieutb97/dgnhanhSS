"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ITEMS = [{ href: "/donggoi", label: "Đóng Gói" }];

export default function Navbar() {
  const pathname = usePathname();

  return (
    <nav className="bg-zinc-900 text-white px-6 py-1 flex gap-2">
      {NAV_ITEMS.map((item) => {
        const isActive = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`px-3 py-1 text-sm rounded-lg font-semibold transition ${isActive ? "bg-blue-500" : "hover:bg-zinc-700"}`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
