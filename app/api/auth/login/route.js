import { AUTH_ENDPOINT } from "@/constants";

// Đăng nhập bằng tài khoản trong .env.local (PRINTWAY_EMAIL / PRINTWAY_PASSWORD).
// Client có thể gửi email/password khác; nếu không gửi thì dùng tài khoản env.
export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const email = body.email || process.env.PRINTWAY_EMAIL;
    const password = body.password || process.env.PRINTWAY_PASSWORD;

    if (!email || !password) {
      return Response.json({ error: "Thiếu PRINTWAY_EMAIL / PRINTWAY_PASSWORD" }, { status: 500 });
    }

    const response = await fetch(AUTH_ENDPOINT, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok || !data.success || !data.data?.accessToken) {
      return Response.json(
        { error: data.message || `Login failed: ${response.statusText}` },
        { status: response.status || 401 }
      );
    }

    // Trả về dạng { token, user } cho client
    return Response.json({
      token: data.data.accessToken,
      user: { id: data.data.userId },
    });
  } catch (error) {
    console.error("Auth route error:", error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}
