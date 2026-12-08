// Chuyển dữ liệu API industry-apis sang cấu trúc trang đóng gói.
// Mỗi THẺ (card) = một item trong data.children của đơn; unit (sub-barcode) nằm trong thẻ.
import { API_BASE_URL } from "@/constants";

const WF_BASE_TYPE = { PRINT: "print", CUT: "cut", QC: "qc_pass", PACKAGE: "package" };

async function apiGet(path, token) {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    headers: { accept: "application/json", authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  const json = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, json };
}

// Danh sách sub-barcode cần startDate/endDate (server tự tính: 365 ngày gần nhất)
function listQuery(q) {
  const end = new Date(Date.now() + 86400000).toISOString();
  const start = new Date(Date.now() - 365 * 86400000).toISOString();
  const params = new URLSearchParams({
    startDate: start,
    endDate: end,
    q,
    pageIndex: "1",
    totalItem: "200",
    currentTab: "total",
    excludeShipping: "false",
    priority: "false",
    orderType: "basic",
  });
  return `/orders/get-list-sub-barcode?${params}`;
}

function toUnit(row) {
  return {
    id: row._id,
    code: row.subBarcode,
    status: row.status,
    pwOrderId: row.pwOrderId,
    orderItemId: row.orderItemId,
    workflow: (row.workflow || []).map((w) => ({
      id: w._id,
      code: w.code,
      name: w.name,
      baseType: WF_BASE_TYPE[w.code] || String(w.code).toLowerCase(),
    })),
  };
}

// Có nội dung thật sự (không null, không rỗng)
const hasText = (v) => v !== null && v !== undefined && v !== "";

// Mỗi child của đơn -> một thẻ, kèm các unit thuộc item đó
function toCards(order, rows) {
  const units = rows.filter((r) => r.pwOrderId === order.pwOrderId).map(toUnit);

  return order.items.map((child) => {
    const childUnits = units.filter((u) => u.orderItemId === child.itemId);
    const representative = childUnits.find((u) => u.status !== "broken") || childUnits[0];

    return {
      id: child.itemId,
      code: child.barcode,
      status: child.itemStatus,
      pwOrderId: order.pwOrderId,
      orderItemId: child.itemId,
      workflow: representative?.workflow || [],
      units: childUnits,
      // API chưa trả thông tin bước đã quét -> để rỗng
      progress: [],
      details: {
        designUrls: (child.design || []).map((d) => d.media?.url).filter(Boolean),
        productName: child.productName || "",
        sku: child.sku || "",
        // Ghi chú: null hoặc "" nghĩa là không có ghi chú
        productionNote: hasText(child.industryNote) ? child.industryNote : null,
        partnerNote: hasText(child.itemNote) ? child.itemNote : "",
        partnerAccessories: hasText(child.accessoryNote) ? [{ name: child.accessoryNote }] : [],
        reasonSeller: hasText(child.reasonSeller) ? child.reasonSeller : null,
        packageNote: hasText(child.packageNote) ? child.packageNote : null,
        hasAccessoryMedia: Array.isArray(child.accessoryMedia) && child.accessoryMedia.length > 0,
        stepNotes: null,
      },
    };
  });
}

function toOrderHeader(detail) {
  return {
    pwOrderId: detail.pwOrderId,
    orderName: detail.orderName || "N/A",
    status: detail.statusShipping || "N/A",
    orderType: detail.orderType || "N/A",
    items: detail.children || [],
  };
}

// Lấy đơn theo pwOrderId -> { order, cards, vendorCount }
export async function loadOrder(pwOrderId, token, rows = null) {
  let listRows = rows;
  let detailRes;
  if (!listRows) {
    const [listRes, dRes] = await Promise.all([
      apiGet(listQuery(pwOrderId), token),
      apiGet(`/orders/detail-order?pwOrderId=${encodeURIComponent(pwOrderId)}`, token),
    ]);
    if (listRes.status === 401 || dRes.status === 401) return { error: "Invalid token", status: 401 };
    listRows = listRes.json?.data || [];
    detailRes = dRes;
  } else {
    detailRes = await apiGet(`/orders/detail-order?pwOrderId=${encodeURIComponent(pwOrderId)}`, token);
    if (detailRes.status === 401) return { error: "Invalid token", status: 401 };
  }

  const detail = detailRes.json?.data;
  if (!detail) return null;

  const order = toOrderHeader(detail);
  const factories = new Set(order.items.map((i) => i.factoryData?.code).filter(Boolean));
  return { order, cards: toCards(order, listRows), vendorCount: factories.size };
}

// Tra theo mã (sub-barcode hoặc barcode item) -> thẻ chứa mã đó + toàn bộ thẻ của đơn
export async function loadByBarcode(code, token) {
  const listRes = await apiGet(listQuery(code), token);
  if (listRes.status === 401) return { error: "Invalid token", status: 401 };
  const rows = listRes.json?.data || [];
  const row = rows.find((r) => r.subBarcode === code) || rows[0];
  if (!row) return null;

  const loaded = await loadOrder(row.pwOrderId, token);
  if (!loaded || loaded.error) return loaded;

  const selected =
    loaded.cards.find((c) => c.units.some((u) => u.code === code)) ||
    loaded.cards.find((c) => c.code === code) ||
    null;
  if (!selected) return null;

  return {
    unit: selected,
    order: loaded.order,
    units: loaded.cards,
    vendorCount: loaded.vendorCount,
  };
}
