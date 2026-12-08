// Lưu trong localStorage: token, tài khoản, mật khẩu
const TOKEN_KEY = "auth_token";
const EMAIL_KEY = "auth_email";
const PASSWORD_KEY = "auth_password";

// Đăng nhập bằng tài khoản người dùng nhập, lưu token + tài khoản + mật khẩu
export async function login(email, password) {
  try {
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = await response.json().catch(() => ({}));

    if (!response.ok || !data.token) {
      throw new Error(data.error || "Đăng nhập thất bại");
    }

    localStorage.setItem(TOKEN_KEY, data.token);
    localStorage.setItem(EMAIL_KEY, email);
    localStorage.setItem(PASSWORD_KEY, password);
    return { success: true, token: data.token, user: data.user };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

export function getToken() {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

// Xóa token, tài khoản và mật khẩu khỏi localStorage (đăng xuất)
export function clearAuth() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(EMAIL_KEY);
  localStorage.removeItem(PASSWORD_KEY);
}
