import { loadByBarcode } from "@/app/lib/orderMapper";

export async function GET(request) {
  const code = new URL(request.url).searchParams.get("code");
  const token = request.headers.get("authorization")?.replace("Bearer ", "");
  if (!token || !code) return Response.json({ error: "Missing code or token" }, { status: 400 });

  try {
    const result = await loadByBarcode(code.trim(), token);
    if (result?.error) return Response.json({ error: result.error }, { status: 401 });
    if (!result) return Response.json({ error: "Not found" }, { status: 404 });
    return Response.json(result);
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
