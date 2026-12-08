import { API_BASE_URL } from "@/constants";

// Đóng gói một unit (sub-barcode)
export async function POST(request) {
  const token = request.headers.get("authorization")?.replace("Bearer ", "");
  const body = await request.json().catch(() => ({}));
  if (!token || !body.barcode) return Response.json({ error: "Missing barcode or token" }, { status: 400 });

  try {
    const res = await fetch(`${API_BASE_URL}/package/scan-to-package`, {
      method: "POST",
      headers: { accept: "application/json", "content-type": "application/json", authorization: `Bearer ${token}` },
      body: JSON.stringify({ barcode: body.barcode }),
      cache: "no-store",
    });
    const data = await res.json().catch(() => ({}));
    return Response.json(data, { status: res.status });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
