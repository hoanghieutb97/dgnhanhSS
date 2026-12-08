import { getToken } from "@/app/lib/auth";

// GET có đính token; nếu 401 thì refresh token và thử lại 1 lần
async function apiGet(url, token, onTokenRefresh = null) {
  const response = await fetch(url, {
    method: "GET",
    headers: { authorization: `Bearer ${getToken() || token}`, accept: "application/json" },
  });
  const data = await response.json().catch(() => ({}));

  if (response.status === 401) {
    if (onTokenRefresh) {
      const newToken = await onTokenRefresh();
      if (newToken) return apiGet(url, newToken, null);
    }
    return null;
  }
  return response.ok ? data : null;
}

// Tra cứu theo barcode -> { unit, item, order, units, vendorCount }
export async function fetchSubBarcodeLookup(barcode, token, onTokenRefresh = null) {
  try {
    return await apiGet(`/api/barcode-order?code=${encodeURIComponent(barcode)}`, token, onTokenRefresh);
  } catch (error) {
    console.error("Barcode lookup error:", error);
    return null;
  }
}

// Lấy toàn bộ unit của một đơn (PWN...) -> { order, units, vendorCount }
export async function fetchOrderUnits(pwOrderId, token, onTokenRefresh = null) {
  try {
    return await apiGet(`/api/order-units?pwOrderId=${encodeURIComponent(pwOrderId)}`, token, onTokenRefresh);
  } catch (error) {
    console.error("Order units error:", error);
    return null;
  }
}
