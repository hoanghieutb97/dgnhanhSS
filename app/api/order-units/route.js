import { loadOrder } from "@/app/lib/orderMapper";

export async function GET(request) {
  const pwOrderId = new URL(request.url).searchParams.get("pwOrderId");
  const token = request.headers.get("authorization")?.replace("Bearer ", "");
  if (!token || !pwOrderId) return Response.json({ error: "Missing pwOrderId or token" }, { status: 400 });

  try {
    const result = await loadOrder(pwOrderId.trim(), token);
    if (result?.error) return Response.json({ error: result.error }, { status: 401 });
    if (!result) return Response.json({ error: "Not found" }, { status: 404 });
    return Response.json({ order: result.order, units: result.cards, vendorCount: result.vendorCount });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
