import { AuthProvider } from "@/app/context/AuthContext";
import Navbar from "@/app/components/Navbar";
import "./globals.css";

export const metadata = {
  title: "Đóng Gói",
  description: "Trang quản lý đóng gói",
};

export default function RootLayout({ children }) {
  return (
    <html lang="vi" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <AuthProvider>
          <Navbar />
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
