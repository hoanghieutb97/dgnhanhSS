// API Endpoints (server-side). Có thể ghi đè bằng biến môi trường API_BASE_URL.
export const API_BASE_URL =
  process.env.API_BASE_URL || "https://industry-apis.beprint.work/api/v1";
export const AUTH_ENDPOINT = `${API_BASE_URL}/auth/login`;

// Token constants
export const TOKEN_STORAGE_KEY = "auth_token";

// Donggoi constants
export const DONGGOI_TITLE = "Đóng Gói";
export const DONGGOI_DESCRIPTION = "Trang quản lý đóng gói";

// Note content blacklist - if noteContent matches any of these, don't display NOTE
export const NOTE_CONTENT_BLACKLIST = [
  "Custom 3-4 Layered Wooden Art"
];
