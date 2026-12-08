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

// QC pass cho một unit (sub-barcode)
export async function qcPassUnit(barcode, token, onTokenRefresh = null) {
  try {
    const response = await fetch(`/api/qc-pass?barcode=${encodeURIComponent(barcode)}`, {
      method: "GET",
      headers: { authorization: `Bearer ${getToken() || token}`, accept: "application/json" },
    });
    const data = await response.json().catch(() => ({}));

    if (response.status === 401) {
      if (onTokenRefresh) {
        const newToken = await onTokenRefresh();
        if (newToken) return qcPassUnit(barcode, newToken, null);
      }
      return { success: false, message: "Hết phiên đăng nhập" };
    }
    return { success: response.ok && data.success !== false, message: data.message || data.error || "QC thất bại", data };
  } catch (error) {
    console.error("QC pass error:", error);
    return { success: false, message: "Lỗi kết nối QC" };
  }
}

// Đóng gói một unit (sub-barcode)
export async function packageUnit(barcode, token, onTokenRefresh = null) {
  try {
    const response = await fetch("/api/package-scan", {
      method: "POST",
      headers: { authorization: `Bearer ${getToken() || token}`, "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({ barcode }),
    });
    const data = await response.json().catch(() => ({}));

    if (response.status === 401) {
      if (onTokenRefresh) {
        const newToken = await onTokenRefresh();
        if (newToken) return packageUnit(barcode, newToken, null);
      }
      return { success: false, message: "Hết phiên đăng nhập" };
    }
    return { success: response.ok && data.success !== false, message: data.message || data.error || "Đóng gói thất bại", data };
  } catch (error) {
    console.error("Package error:", error);
    return { success: false, message: "Lỗi kết nối đóng gói" };
  }
}

// Kiểm tra trước khi QC pass -> { success, message }
export async function qcCheckUnit(barcode, token, onTokenRefresh = null) {
  try {
    const response = await fetch(`/api/qc-check?barcode=${encodeURIComponent(barcode)}`, {
      method: "GET",
      headers: { authorization: `Bearer ${getToken() || token}`, accept: "application/json" },
    });
    const data = await response.json().catch(() => ({}));

    if (response.status === 401) {
      if (onTokenRefresh) {
        const newToken = await onTokenRefresh();
        if (newToken) return qcCheckUnit(barcode, newToken, null);
      }
      return { success: false, message: "Hết phiên đăng nhập" };
    }
    return { success: response.ok && data.success === true, message: data.message || data.error || "Không kiểm tra được QC" };
  } catch (error) {
    console.error("QC check error:", error);
    return { success: false, message: "Lỗi kết nối kiểm tra QC" };
  }
}
