import { AUTH_ENDPOINT } from "@/constants";

// Đăng nhập bằng tài khoản do người dùng nhập (không dùng tài khoản mặc định trên server)
export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const email = body.email;
    const password = body.password;

    if (!email || !password) {
      return Response.json({ error: "Thiếu email hoặc mật khẩu" }, { status: 400 });
    }

    const response = await fetch(AUTH_ENDPOINT, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok || !data.success || !data.data?.accessToken) {
      return Response.json(
        { error: data.message || "Sai tài khoản hoặc mật khẩu" },
        { status: response.ok ? 401 : response.status }
      );
    }

    return Response.json({
      token: data.data.accessToken,
      user: { id: data.data.userId },
    });
  } catch (error) {
    console.error("Auth route error:", error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}
