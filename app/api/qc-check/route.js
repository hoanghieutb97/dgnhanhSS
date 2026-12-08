import { API_BASE_URL } from "@/constants";

// Kiểm tra unit có QC được không trước khi pass (xưởng có hỗ trợ bước này không...)
export async function GET(request) {
  const barcode = new URL(request.url).searchParams.get("barcode");
  const token = request.headers.get("authorization")?.replace("Bearer ", "");
  if (!token || !barcode) return Response.json({ error: "Missing barcode or token" }, { status: 400 });

  try {
    const res = await fetch(`${API_BASE_URL}/qc/check-barcode?barcode=${encodeURIComponent(barcode)}`, {
      headers: { accept: "application/json", authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    const data = await res.json().catch(() => ({}));
    return Response.json(data, { status: res.status });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
