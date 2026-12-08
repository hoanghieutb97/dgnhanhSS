"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/app/context/AuthContext";

const NAV_ITEMS = [{ href: "/donggoi", label: "Đóng Gói" }];

export default function Navbar() {
  const pathname = usePathname();
  const { isAuthenticated, logout } = useAuth();

  // Trang đăng nhập không cần thanh điều hướng
  if (pathname === "/login") return null;

  return (
    <nav className="bg-zinc-900 text-white px-6 py-1 flex items-center gap-2">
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
      {isAuthenticated && (
        <button
          onClick={logout}
          className="ml-auto px-3 py-1 text-sm rounded-lg font-semibold bg-red-600 hover:bg-red-700 transition"
        >
          Đăng xuất
        </button>
      )}
    </nav>
  );
}
