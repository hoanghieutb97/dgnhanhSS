"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { clearAuth, getToken } from "@/app/lib/auth";

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const [token, setToken] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // Đọc token từ localStorage mỗi khi đổi trang; chưa có token thì về trang đăng nhập
  useEffect(() => {
    const saved = getToken();
    setToken(saved);
    setIsLoading(false);
    if (!saved && pathname !== "/login") {
      router.replace("/login");
    }
  }, [pathname, router]);

  // Đăng xuất: xóa localStorage và về trang đăng nhập
  const logout = useCallback(() => {
    clearAuth();
    setToken(null);
    router.replace("/login");
  }, [router]);

  const value = {
    token,
    isLoading,
    isAuthenticated: !!token,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}
