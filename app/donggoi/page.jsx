"use client";

import { NOTE_CONTENT_BLACKLIST } from "@/constants";
import { useAuth } from "@/app/context/AuthContext";
import { fetchSubBarcodeLookup, fetchOrderUnits, qcCheckUnit, qcPassUnit, packageUnit } from "@/app/lib/barcodeService";
import { login } from "@/app/lib/auth";
import { useRef, useEffect, useState } from "react";
import ImageViewer from "@/app/components/ImageViewer";

export default function DonggoiPage() {
  const { isAuthenticated, isLoading, token } = useAuth();
  const inputRef = useRef(null);
  const [barcode, setBarcode] = useState("");
  const [scannedList, setScannedList] = useState([]);
  const [displayUnits, setDisplayUnits] = useState([]);
  const [originalBarcode, setOriginalBarcode] = useState("");
  const [scanResult, setScanResult] = useState(null);
  const [scanResultTimeout, setScanResultTimeout] = useState(null);
  const [loading, setLoading] = useState(false);
  const [vendorCount, setVendorCount] = useState(0);
  // Mã unit vừa quét (để badge trên thẻ hiện trạng thái của unit đó)
  const [scannedUnitCode, setScannedUnitCode] = useState(null);
  // Thông tin đơn đang hiển thị: mã đơn và tên đơn
  const [orderInfo, setOrderInfo] = useState(null);

  // Token refresh queue - prevent multiple login calls
  const tokenRefreshPromiseRef = useRef(null);

  // Focus input khi mount và auto-focus lại khi loading xong
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!loading) {
      inputRef.current?.focus();
    }
  }, [loading]);

  // Auto-scroll to selected card when changed
  useEffect(() => {
    if (originalBarcode && displayUnits.length > 0) {
      const selectedCard = document.querySelector(`[data-card-code="${originalBarcode}"]`);
      if (selectedCard) {
        selectedCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }
  }, [originalBarcode, displayUnits.length]);

  // Phím tắt: Enter = đóng hộp thông báo; phím ; = QC pass thẻ đang chọn
  // Mã barcode không chứa ";" nên máy quét không kích hoạt nhầm
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Enter" && scanResult) {
        e.preventDefault();
        setScanResult(null);
        if (scanResultTimeout) clearTimeout(scanResultTimeout);
        return;
      }
      if (e.code === "Semicolon" && !e.ctrlKey && !e.altKey && !e.metaKey && !e.shiftKey) {
        e.preventDefault();
        handleQcPass();
      }
      if (e.code === "Quote" && !e.ctrlKey && !e.altKey && !e.metaKey && !e.shiftKey) {
        e.preventDefault();
        handlePackage();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [scanResult, scanResultTimeout, displayUnits, originalBarcode, token]);

  const handleBarcodeChange = (e) => {
    const value = e.target.value;
    setBarcode(value);
  };

  // Component để hiển thị units trong grid
  const UnitsGrid = ({ units, scannedBarcode, onSelectUnit, vendorCount }) => {
    if (!units || units.length === 0) return null;

    console.log("🎯 UnitsGrid vendorCount:", vendorCount, "show badge?", vendorCount > 1);

    return (
      <div className="mt-8 flex flex-col overflow-y-auto" style={{ height: 'calc(100vh - 220px)' }}>
        {orderInfo && (
          <p className="mb-2">
            <span className="inline-block bg-white text-black font-black text-4xl px-4 py-1 rounded-lg">{orderInfo.pwOrderId}</span>
          </p>
        )}
        <h5 className="text-2xl font-semibold text-white mb-4">
          Tổng:  <span className="text-5xl text-red-600 font-bold">{units.filter((u) => !isBrokenCard(u)).length}</span>
          {vendorCount > 1 && (
            <span className="ml-4 px-3 py-1 rounded-lg text-2xl font-bold" style={{ backgroundColor: "lab(36 72.92 -88.87)" }}>
              Đơn Ghép
            </span>
          )}
        </h5>
        <div className="grid grid-cols-1 gap-0 w-full overflow-y-auto">
          {units.filter((u) => !isBrokenCard(u)).map((unit, index) => {
            const shownUnit = unit.units?.find((u) => u.code === scannedUnitCode) || pickActiveUnit(unit);
            const badgeStatus = shownUnit?.status || unit.status;
            return (
            <div
              key={unit.id}
              data-card-code={unit.code}
              onClick={(e) => {
                onSelectUnit(unit.code);
                e.currentTarget.scrollIntoView({ behavior: 'smooth', block: 'center' });
              }}
              className={`w-full h-[200px] p-0 rounded-lg overflow-hidden border transition cursor-pointer relative ${unit.code === scannedBarcode
                  ? "border-red-500 border-8"
                  : "border-zinc-700 hover:border-zinc-500"
                }`}
              style={{ backgroundColor: "lab(74 0 -0.01)" }}
            >
              {/* Image */}
              {unit.details?.designUrls?.[0] && (
                <img
                  src={unit.details.designUrls[0]}
                  alt={unit.code}
                  className="w-full h-full object-contain block"
                  onError={(e) => {
                    e.target.style.display = "none";
                  }}
                />
              )}

              {/* Card Number - Absolute top-left */}
              <span className="absolute top-2 left-2 text-6xl font-bold" style={{ color: '#0006ff' }}>
                {index + 1}
              </span>

              {/* Status Badge - Absolute top-right */}
              {badgeStatus && (
                <span className={`absolute top-2 right-2 px-3 py-2 rounded text-base font-semibold text-white ${
                  badgeStatus === "print" ? "bg-blue-500" :
                  badgeStatus === "cut" ? "bg-green-500" :
                  badgeStatus === "qc" || badgeStatus === "qc_pass" ? "bg-purple-500" :
                  badgeStatus === "package" || badgeStatus === "packaged" ? "bg-red-500" :
                  "bg-gray-500"
                }`}>
                  {badgeStatus}
                </span>
              )}

              {/* NOTE Badge - Right middle if notes exist */}
              {hasNotes(unit) && (
                <span className="absolute right-2 top-1/2 transform -translate-y-1/2 px-3 py-2 rounded text-base font-bold text-white bg-red-600">
                  NOTE
                </span>
              )}
            </div>
            );
          })}
        </div>
      </div>
    );
  };

  // Check if unit has any notes (excluding blacklisted content)
  const hasNotes = (unit) => {
    if (!unit?.details) return false;
    const d = unit.details;
    const hasProductionNote = d.productionNote !== null && d.productionNote !== undefined;
    const hasPartnerNote = d.partnerNote !== "" && d.partnerNote !== undefined;
    const hasPartnerAccessories = Array.isArray(d.partnerAccessories) && d.partnerAccessories.length > 0;
    const hasReasonSeller = d.reasonSeller !== null && d.reasonSeller !== undefined && d.reasonSeller !== "";
    const hasPackageNote = d.packageNote !== null && d.packageNote !== undefined && d.packageNote !== "";
    const hasAccessoryMedia = d.hasAccessoryMedia === true;

    if (!(hasProductionNote || hasPartnerNote || hasPartnerAccessories || hasReasonSeller || hasPackageNote || hasAccessoryMedia)) {
      return false;
    }

    // Get note content and check against blacklist
    const noteContent = getNoteContent(unit);
    if (NOTE_CONTENT_BLACKLIST.includes(noteContent)) {
      return false;  // Blacklisted, don't show NOTE
    }

    return true;
  };

  // Get note content string
  const getNoteContent = (unit) => {
    if (!unit?.details) return "";
    const notes = [];
    const d = unit.details;
    if (d.productionNote !== null && d.productionNote !== undefined) notes.push(d.productionNote);
    if (d.partnerNote !== "" && d.partnerNote !== undefined) notes.push(d.partnerNote);
    if (Array.isArray(d.partnerAccessories) && d.partnerAccessories.length > 0) {
      notes.push(d.partnerAccessories.map(a => a.name).join(", "));
    }
    if (d.reasonSeller) notes.push(d.reasonSeller);
    if (d.packageNote) notes.push(d.packageNote);
    if (d.hasAccessoryMedia) notes.push("[ảnh phụ kiện]");
    return notes.join(' <=> ');
  };

  // Token refresh callback with queue to prevent multiple simultaneous login calls
  const handleTokenRefresh = async () => {
    // If token refresh is already in progress, wait for it
    if (tokenRefreshPromiseRef.current) {
      console.log("⏳ Token refresh already in progress, waiting...");
      return tokenRefreshPromiseRef.current;
    }

    try {
      console.log("🔄 Refreshing token...");

      // Create and store the refresh promise
      tokenRefreshPromiseRef.current = login()
        .then((result) => {
          if (result.success) {
            console.log("✅ Token refreshed successfully");
            return result.token;
          }
          return null;
        })
        .catch((error) => {
          console.error("Token refresh failed:", error);
          return null;
        })
        .finally(() => {
          // Clear the promise when done
          tokenRefreshPromiseRef.current = null;
        });

      return tokenRefreshPromiseRef.current;
    } catch (error) {
      console.error("Token refresh error:", error);
      tokenRefreshPromiseRef.current = null;
      return null;
    }
  };

  // Thẻ broken = mọi unit trong thẻ đều broken: không hiển thị, không đếm, không active
  const isBrokenCard = (card) => !(card?.units || []).some((u) => u.status !== "broken");

  // Chọn unit đang active của thẻ: ưu tiên unit chưa packaged và không broken
  const pickActiveUnit = (card) => {
    const live = (card?.units || []).filter((u) => u.status !== "broken");
    return live.find((u) => u.status !== "packaged") || live[0] || null;
  };

  // QC pass cho thẻ đang chọn, rồi tải lại đơn để cập nhật trạng thái
  const handleQcPass = async () => {
    const card = displayUnits.find((u) => u.code === originalBarcode);
    if (!card) {
      setScanResult({ success: false, message: "❌ Chọn card trước" });
      return;
    }
    const unit = pickActiveUnit(card);
    if (!unit) {
      setScanResult({ success: false, message: "❌ Card không có unit đang hoạt động" });
      return;
    }
    // Card đã packaged thì không cần QC nữa
    if (unit.status === "packaged") {
      setScanResult({ success: false, message: "❌ Card đã packaged, không cần QC" });
      return;
    }

    setLoading(true);
    try {
      // Kiểm tra trước: nếu xưởng không hỗ trợ bước QC thì báo lỗi và không pass
      const check = await qcCheckUnit(unit.code, token, handleTokenRefresh);
      if (!check.success) {
        setScanResult({ success: false, message: "❌ " + check.message });
        return;
      }

      const result = await qcPassUnit(unit.code, token, handleTokenRefresh);
      // Thành công: không hiện dialog (API trả về key dịch thô). Thất bại: báo lỗi.
      if (!result.success) {
        setScanResult({ success: false, message: "❌ " + result.message });
      }
      if (result.success && card.pwOrderId) {
        const fresh = await fetchOrderUnits(card.pwOrderId, token, handleTokenRefresh);
        if (fresh?.units) {
          setVendorCount(fresh.vendorCount || 0);
          setDisplayUnits(fresh.units.filter((u) => !isBrokenCard(u)));
        }
      }
    } finally {
      setLoading(false);
    }
  };

  // Đóng gói thẻ đang chọn (phím '), rồi tải lại đơn
  const handlePackage = async () => {
    const card = displayUnits.find((u) => u.code === originalBarcode);
    if (!card) {
      setScanResult({ success: false, message: "❌ Chọn card trước" });
      return;
    }
    const unit = pickActiveUnit(card);
    if (!unit) {
      setScanResult({ success: false, message: "❌ Card không có unit đang hoạt động" });
      return;
    }
    if (unit.status === "packaged") {
      setScanResult({ success: false, message: "❌ Card đã packaged" });
      return;
    }

    setLoading(true);
    try {
      const result = await packageUnit(unit.code, token, handleTokenRefresh);
      // Thành công: không hiện dialog (API trả về key dịch thô). Thất bại: báo lỗi.
      if (!result.success) {
        setScanResult({ success: false, message: "❌ " + result.message });
        return;
      }
      if (card.pwOrderId) {
        const fresh = await fetchOrderUnits(card.pwOrderId, token, handleTokenRefresh);
        if (fresh?.units) {
          setVendorCount(fresh.vendorCount || 0);
          setDisplayUnits(fresh.units.filter((u) => !isBrokenCard(u)));
        }
      }
    } finally {
      setLoading(false);
    }
  };

  // Đơn (PWN...) hoặc barcode -> danh sách unit để hiển thị
  const processBarcodeInput = async (barcodeValue) => {
    const value = barcodeValue.trim();
    if (!value) return;

    setLoading(true);
    try {
      // Mã đơn (PWN...): tải cả đơn, không chọn unit cụ thể
      if (value.toUpperCase().startsWith("PWN")) {
        const data = await fetchOrderUnits(value, token, handleTokenRefresh);
        if (!data?.order) {
          setScanResult({ success: false, message: `❌ Không tìm thấy đơn (${value})` });
          return;
        }
        const allUnits = data.units.filter((u) => !isBrokenCard(u));
        setVendorCount(data.vendorCount || 0);
        setScannedList([...scannedList, {
          barcode: value,
          timestamp: new Date().toLocaleTimeString(),
          productName: "N/A",
          sku: "N/A",
          status: "N/A",
          orderId: data.order.pwOrderId,
          orderName: data.order.orderName,
          orderStatus: data.order.status,
          orderType: data.order.orderType,
          totalItems: data.order.items.length,
          units: allUnits,
        }]);
        setDisplayUnits(allUnits);
        setOrderInfo({ pwOrderId: data.order.pwOrderId, orderName: data.order.orderName });
        setScannedUnitCode(null);
        setOriginalBarcode(allUnits[0]?.code || "");
        return;
      }

      // Barcode unit: API trả unit + item + đơn + toàn bộ unit cùng đơn
      const data = await fetchSubBarcodeLookup(value, token, handleTokenRefresh);
      if (data?.unit && data?.order) {
        if (isBrokenCard(data.unit)) {
          setScanResult({ success: false, message: "❌ Unit đã broken" });
          return;
        }
        const allUnits = data.units.filter((u) => !isBrokenCard(u));
        setVendorCount(data.vendorCount || 0);
        setScannedList([...scannedList, {
          barcode: value,
          timestamp: new Date().toLocaleTimeString(),
          productName: data.unit.details?.productName || "N/A",
          sku: data.unit.details?.sku || "N/A",
          status: data.unit.status || "N/A",
          orderId: data.order.pwOrderId,
          orderName: data.order.orderName,
          orderStatus: data.order.status,
          orderType: data.order.orderType,
          totalItems: data.order.items.length,
          units: allUnits,
        }]);
        setDisplayUnits(allUnits);
        setOrderInfo({ pwOrderId: data.order.pwOrderId, orderName: data.order.orderName });
        setOriginalBarcode(data.unit.code);
        setScannedUnitCode(value);
      } else {
        setScanResult({ success: false, message: `❌ Mã vạch không hợp lệ hoặc không tìm thấy (${value})` });
      }
    } catch (error) {
      console.error("Barcode scan error:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleBarcodeKeyDown = async (e) => {
    if (e.key === "Enter") {
      // If modal showing, don't consume Enter - let global handler close it
      if (scanResult) {
        return;
      }

      await processBarcodeInput(barcode);
      setBarcode(""); // Clear input
      e.preventDefault();
    }
  };


  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p>Đang tải...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-6" style={{ backgroundColor: "lab(29 0 0)" }}>
      {/* Loading Spinner Overlay */}
      {loading && (
        <div className="fixed inset-0 flex items-center justify-center z-50" style={{ backgroundColor: 'rgba(255, 255, 255, 0.3)' }}>
          <div className="w-20 h-20 border-8 border-gray-300 border-t-blue-500 rounded-full animate-spin"></div>
        </div>
      )}

      <div className="w-full">
        {/* <h1 className="text-4xl font-bold mb-2">{DONGGOI_TITLE}</h1> */}


        {isAuthenticated ? (
          <div>
            {/* Top Section: Input & Buttons */}
            <div className="flex gap-6 mb-8">
              {/* Left: Barcode Input (1/3) */}
              <div className="w-1/4">
                <div className="bg-white dark:bg-zinc-900 rounded-lg shadow p-2">
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    📱 Quét mã vạch
                  </label>
                  <input
                    ref={inputRef}
                    type="text"
                    inputMode="none"
                    value={barcode}
                    onChange={handleBarcodeChange}
                    onKeyDown={handleBarcodeKeyDown}
                    placeholder="Quét mã vạch"
                    disabled={loading}
                    className="w-full px-4 py-3 text-lg border-2 border-blue-500 rounded-lg focus:outline-none focus:border-blue-600 dark:bg-zinc-800 dark:text-white dark:border-blue-400 disabled:opacity-50 disabled:bg-gray-200 disabled:dark:bg-zinc-700 disabled:cursor-not-allowed"
                    autoComplete="off"
                    autoFocus
                  />
                </div>
              </div>

              {/* Notes Display - Overlay on buttons area */}
              {originalBarcode && (() => {
                const unit = displayUnits.find(u => u.code === originalBarcode);
                if (!unit || !hasNotes(unit)) return null;

                const noteContent = getNoteContent(unit);
                return (
                  <p className="text-red-600 font-bold text-2xl w-2/3 px-2 py-1 bg-red-100 rounded">
                    NOTE: {noteContent}
                  </p>
                );
              })()}

            </div>

            {/* Scan Result Dialog */}
            {scanResult && (
              <div className="fixed inset-0 flex items-center justify-center z-50">
                <div className="absolute inset-0 bg-black/50"></div>
                <div className={`relative px-12 py-16 rounded-2xl text-white font-bold text-center ${scanResult.success
                    ? "bg-green-500"
                    : "bg-red-500"
                  }`}>
                  <p className="text-5xl">{scanResult.message}</p>
                </div>
              </div>
            )}

            {/* Display Units Grid + Large Image */}
            <div className="flex gap-4 flex-1 overflow-y-auto min-h-0">
              {/* Left: Card list (1/4) */}
              <div className="w-1/6">
                <UnitsGrid units={displayUnits} scannedBarcode={originalBarcode} onSelectUnit={setOriginalBarcode} vendorCount={vendorCount} />
              </div>

              {/* Right: Large image (3/4) */}
              <div className="w-5/6 h-full">
                <ImageViewer
                  imageSrc={originalBarcode && displayUnits.find(u => u.code === originalBarcode)?.details?.designUrls?.[0] || null}
                  alt="Selected unit"
                  cards={displayUnits}
                  currentCardCode={originalBarcode}
                  onCardChange={setOriginalBarcode}
                  onExitZoomMode={() => setBarcode("")}
                  productName={originalBarcode && displayUnits.find(u => u.code === originalBarcode)?.details?.productName || ""}
                  sku={originalBarcode && displayUnits.find(u => u.code === originalBarcode)?.details?.sku || ""}
                />
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-6">
            <h2 className="text-xl font-semibold text-red-900 dark:text-red-100">
              ✗ Chưa xác thực
            </h2>
            <p className="text-red-800 dark:text-red-300 mt-2">
              Vui lòng kiểm tra credentials
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
