const TOKEN_KEY = "auth_token";

// Không truyền email/password => server dùng tài khoản trong .env.local
export async function login(email, password) {
  try {
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(email && password ? { email, password } : {}),
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.token) {
      throw new Error(data.error || `Login failed: ${response.statusText}`);
    }

    if (typeof window !== "undefined") {
      localStorage.setItem(TOKEN_KEY, data.token);
    }
    return { success: true, token: data.token, user: data.user };
  } catch (error) {
    console.error("Login error:", error.message);
    return { success: false, error: error.message };
  }
}

export function getToken() {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function clearToken() {
  if (typeof window !== "undefined") {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export async function refreshToken() {
  clearToken();
  return login();
}
