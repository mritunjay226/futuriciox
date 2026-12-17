"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useMutation } from "convex/react";
import {
  FileSpreadsheet,
  MessageCircle,
  PackageCheck,
  Printer,
  RotateCcw,
  X,
} from "lucide-react";
import { api } from "@convex/_generated/api";
import type { Doc } from "@convex/_generated/dataModel";
import { formatINR } from "@futuristiciox/shared/format";
import { STORE_INFO } from "@futuristiciox/shared/store-info";
import type {
  PaymentMethod,
  PaymentStatus,
  QuoteStatus,
} from "@futuristiciox/shared/types";
import { useRevalidation } from "./RevalidationContext";

function cleanWaPhone(raw: string): string {
  const digits = raw.replace(/[^\d]/g, "");
  return digits.length === 10 ? `91${digits}` : digits;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function OrderDetailDrawer({
  order,
  onClose,
}: {
  order: Doc<"quotes"> | null;
  onClose: () => void;
}) {
  if (!order) return null;
  return (
    <OrderDetailForm
      key={`${order._id}-${order.updatedAt}`}
      order={order}
      onClose={onClose}
    />
  );
}

function OrderDetailForm({
  order,
  onClose,
}: {
  order: Doc<"quotes">;
  onClose: () => void;
}) {
  const updateOrder = useMutation(api.admin.updateOrderAdmin);
  const { markCatalogChanged, notify } = useRevalidation();

  const [status, setStatus] = useState<QuoteStatus>(order.status);
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>(
    order.paymentStatus ?? "unpaid"
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    order.paymentMethod ?? "upi"
  );
  const [discountAmount, setDiscountAmount] = useState(
    String(order.discountAmount ?? 0)
  );
  const [shippingCharge, setShippingCharge] = useState(
    String(order.shippingCharge ?? 0)
  );
  const [amountPaid, setAmountPaid] = useState(
    String(
      order.amountPaid ??
        (order.paymentStatus === "paid"
          ? (order.grandTotal ?? order.subtotal)
          : 0)
    )
  );
  const [courierName, setCourierName] = useState(order.courierName ?? "");
  const [trackingId, setTrackingId] = useState(order.trackingId ?? "");
  const [adminNotes, setAdminNotes] = useState(order.adminNotes ?? "");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const discount = Math.max(0, Number(discountAmount) || 0);
  const shipping = Math.max(0, Number(shippingCharge) || 0);
  const grandTotal = Math.max(0, order.subtotal - discount + shipping);
  const effectivePaid =
    paymentStatus === "paid"
      ? grandTotal
      : Math.max(0, Number(amountPaid) || 0);
  const balanceDue = Math.max(0, grandTotal - effectivePaid);

  async function saveChanges(stockAction?: "deduct" | "restore") {
    setSaving(true);
    try {
      const res = await updateOrder({
        id: order._id,
        status,
        paymentStatus,
        paymentMethod,
        amountPaid: effectivePaid,
        discountAmount: discount,
        shippingCharge: shipping,
        courierName: courierName.trim() || undefined,
        trackingId: trackingId.trim() || undefined,
        adminNotes: adminNotes.trim() || undefined,
        stockAction,
      });

      if (stockAction) {
        markCatalogChanged(
          stockAction === "deduct"
            ? `Deducted inventory for ${order.orderRef}.`
            : `Restored inventory for ${order.orderRef}.`
        );
      } else if (status === "cancelled" && order.stockDeducted && !res.stockDeducted) {
        markCatalogChanged(
          `Cancelled ${order.orderRef} and restored inventory.`
        );
      } else {
        notify(`Saved order ${order.orderRef}.`, "success");
      }
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Failed to update order.",
        "error"
      );
    } finally {
      setSaving(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void saveChanges();
  }

  function handleDownloadTsv() {
    const rows = [
      `QUOTATION / ORDER\t${order.orderRef}`,
      `Customer\t${order.fullName}\tPhone\t${order.phone}`,
      `Date\t${new Date(order.createdAt).toLocaleString("en-IN")}`,
      "",
      "SNo\tSKU\tItem Name\tUnit Price (INR)\tQty\tLine Total (INR)",
      ...order.items.map(
        (i, idx) =>
          `${idx + 1}\t${i.sku}\t${i.name}\t${i.price.toFixed(2)}\t${i.qty}\t${i.lineTotal.toFixed(2)}`
      ),
      `\t\t\t\tSubtotal\t${order.subtotal.toFixed(2)}`,
      `\t\t\t\tDiscount\t-${discount.toFixed(2)}`,
      `\t\t\t\tShipping\t${shipping.toFixed(2)}`,
      `\t\t\t\tGRAND TOTAL\t${grandTotal.toFixed(2)}`,
    ];
    const blob = new Blob([rows.join("\r\n")], {
      type: "text/tab-separated-values;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${order.orderRef}.tsv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function handlePrintInvoice() {
    const win = window.open("", "_blank", "width=880,height=920");
    if (!win) {
      notify("Allow pop-ups to open the printable invoice.", "error");
      return;
    }

    const itemRows = order.items
      .map(
        (i, idx) => `
          <tr>
            <td>${idx + 1}</td>
            <td style="font-family:monospace;">${escapeHtml(i.sku)}</td>
            <td>${escapeHtml(i.name)}</td>
            <td style="text-align:right;">${formatINR(i.price)}</td>
            <td style="text-align:right;">${i.qty}</td>
            <td style="text-align:right;font-weight:600;">${formatINR(i.lineTotal)}</td>
          </tr>
        `
      )
      .join("");

    win.document.write(`<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Invoice ${escapeHtml(order.orderRef)} — FuturisticIOx</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; color: #09090b; margin: 36px; line-height: 1.45; }
    .header { display: flex; justify-content: space-between; border-bottom: 2px solid #09090b; padding-bottom: 16px; margin-bottom: 24px; }
    .brand { font-size: 22px; font-weight: 800; }
    .muted { color: #52525b; font-size: 12px; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-bottom: 24px; font-size: 13px; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 13px; }
    th, td { border-bottom: 1px solid #e4e4e7; padding: 9px 8px; text-align: left; }
    th { background: #f4f4f5; font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; }
    .totals { margin-top: 20px; margin-left: auto; width: 280px; font-size: 13px; }
    .totals div { display: flex; justify-content: space-between; padding: 4px 0; }
    .grand { border-top: 2px solid #09090b; margin-top: 6px; padding-top: 8px !important; font-size: 16px; font-weight: 800; }
    @media print { body { margin: 16px; } }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">${escapeHtml(STORE_INFO.brand)} (${escapeHtml(STORE_INFO.shortBrand)})</div>
      <div class="muted">${escapeHtml(STORE_INFO.location)}</div>
      <div class="muted">${escapeHtml(STORE_INFO.phoneDisplay)} · ${escapeHtml(STORE_INFO.email)}</div>
    </div>
    <div style="text-align:right;">
      <div style="font-size:18px;font-weight:800;">ORDER / QUOTATION</div>
      <div style="font-family:monospace;font-size:14px;font-weight:700;">${escapeHtml(order.orderRef)}</div>
      <div class="muted">${new Date(order.createdAt).toLocaleString("en-IN")}</div>
    </div>
  </div>
  <div class="grid">
    <div>
      <strong>Bill / Ship To:</strong><br/>
      ${escapeHtml(order.fullName)}<br/>
      ${escapeHtml(order.phone)}${order.email ? ` · ${escapeHtml(order.email)}` : ""}<br/>
      ${order.gstOrOrg ? `Org/GSTIN: ${escapeHtml(order.gstOrOrg)}<br/>` : ""}
      ${order.fulfillment === "pickup" ? "Gurgaon Workshop Pickup" : escapeHtml([order.address, order.city, order.pincode].filter(Boolean).join(", "))}
    </div>
    <div style="text-align:right;">
      <strong>Order Status:</strong> ${escapeHtml(status.toUpperCase())}<br/>
      <strong>Payment:</strong> ${escapeHtml(paymentStatus.toUpperCase())} (${escapeHtml(paymentMethod.toUpperCase())})<br/>
      ${courierName ? `<strong>Courier:</strong> ${escapeHtml(courierName)}<br/>` : ""}
      ${trackingId ? `<strong>Tracking:</strong> ${escapeHtml(trackingId)}` : ""}
    </div>
  </div>
  <table>
    <thead>
      <tr>
        <th>#</th>
        <th>SKU</th>
        <th>Component</th>
        <th style="text-align:right;">Unit Price</th>
        <th style="text-align:right;">Qty</th>
        <th style="text-align:right;">Total</th>
      </tr>
    </thead>
    <tbody>${itemRows}</tbody>
  </table>
  <div class="totals">
    <div><span>Subtotal</span><span>${formatINR(order.subtotal)}</span></div>
    <div><span>Discount</span><span>-${formatINR(discount)}</span></div>
    <div><span>Shipping</span><span>${formatINR(shipping)}</span></div>
    <div class="grand"><span>Grand Total</span><span>${formatINR(grandTotal)}</span></div>
    <div><span>Paid</span><span>${formatINR(effectivePaid)}</span></div>
    <div><span>Balance Due</span><span>${formatINR(balanceDue)}</span></div>
  </div>
  <script>window.onload = () => window.print();</script>
</body>
</html>`);
    win.document.close();
  }

  const waUpdateHref = `https://wa.me/${cleanWaPhone(order.phone)}?text=${encodeURIComponent(
    [
      `*FuturisticIOx Order Update — ${order.orderRef}*`,
      `Hi ${order.fullName}, your order status is now *${status.toUpperCase()}*.`,
      `Grand Total: ${formatINR(grandTotal)} | Payment: ${paymentStatus.toUpperCase()}`,
      balanceDue > 0 ? `Balance Due: ${formatINR(balanceDue)}` : null,
      courierName || trackingId
        ? `Dispatch: ${[courierName, trackingId ? `AWB ${trackingId}` : ""].filter(Boolean).join(" · ")}`
        : null,
    ]
      .filter(Boolean)
      .join("\n")
  )}`;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-detail-title"
    >
      <div className="fixed inset-0 bg-zinc-950/40" onClick={onClose} />
      <div className="relative z-10 flex h-full w-full max-w-4xl flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-zinc-200 px-6 py-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h2
                id="order-detail-title"
                className="font-mono-tech text-base font-bold text-zinc-950"
              >
                {order.orderRef}
              </h2>
              <span
                className={`rounded-full px-2.5 py-0.5 font-mono-tech text-[11px] font-semibold ${
                  order.stockDeducted
                    ? "bg-emerald-50 text-emerald-800"
                    : "bg-zinc-100 text-zinc-600"
                }`}
              >
                {order.stockDeducted ? "Stock Deducted" : "Stock Not Deducted"}
              </span>
            </div>
            <p className="text-xs text-zinc-500">
              {order.fullName} · {order.phone} ·{" "}
              {order.source === "admin" ? "Admin Created" : "Storefront Checkout"}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadTsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
              TSV
            </button>
            <button
              type="button"
              onClick={handlePrintInvoice}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              Print Invoice
            </button>
            <button
              type="button"
              aria-label="Close order details"
              onClick={onClose}
              className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex flex-1 flex-col overflow-hidden"
        >
          <div className="grid flex-1 grid-cols-1 gap-6 overflow-y-auto p-6 lg:grid-cols-12">
            {/* Left: Customer + Line Items */}
            <div className="space-y-4 lg:col-span-7">
              <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="font-bold text-zinc-900">
                    {order.fullName}
                  </span>
                  <span className="font-mono-tech text-zinc-600">
                    {order.fulfillment === "pickup"
                      ? "Gurgaon Workshop Pickup"
                      : "Courier Delivery"}
                  </span>
                </div>
                <p className="font-mono-tech text-zinc-700">
                  {order.phone}
                  {order.email ? ` · ${order.email}` : ""}
                </p>
                {order.gstOrOrg && (
                  <p className="text-zinc-600">Org / GSTIN: {order.gstOrOrg}</p>
                )}
                {order.address && (
                  <p className="text-zinc-600">
                    {order.address}
                    {order.city ? `, ${order.city}` : ""}
                    {order.pincode ? ` - ${order.pincode}` : ""}
                  </p>
                )}
                {order.notes && (
                  <p className="italic text-zinc-500">
                    Customer note: &ldquo;{order.notes}&rdquo;
                  </p>
                )}
              </div>

              <div className="overflow-hidden rounded-xl border border-zinc-200">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-zinc-200 bg-zinc-50 text-[11px] font-semibold text-zinc-600">
                      <th className="px-3 py-2">SKU</th>
                      <th className="px-3 py-2">Component</th>
                      <th className="px-3 py-2 text-right">Price</th>
                      <th className="px-3 py-2 text-right">Qty</th>
                      <th className="px-3 py-2 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {order.items.map((item) => (
                      <tr key={item.sku}>
                        <td className="px-3 py-2 font-mono-tech font-semibold">
                          {item.sku}
                        </td>
                        <td className="px-3 py-2">{item.name}</td>
                        <td className="px-3 py-2 text-right font-mono-tech">
                          {formatINR(item.price)}
                        </td>
                        <td className="px-3 py-2 text-right font-mono-tech">
                          {item.qty}
                        </td>
                        <td className="px-3 py-2 text-right font-mono-tech font-semibold">
                          {formatINR(item.lineTotal)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Inventory Lock Control */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-white p-4 text-xs">
                <div>
                  <p className="font-bold text-zinc-900">
                    Inventory Synchronization
                  </p>
                  <p className="text-zinc-500">
                    {order.stockDeducted
                      ? "Line-item quantities were deducted from product stock."
                      : "Stock has not been deducted yet for this order."}
                  </p>
                </div>
                {order.stockDeducted ? (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void saveChanges("restore")}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 px-3 py-1.5 font-semibold text-zinc-800 hover:bg-zinc-50 disabled:opacity-50"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Restore Stock
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={saving || status === "cancelled"}
                    onClick={() => void saveChanges("deduct")}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3 py-1.5 font-semibold text-white hover:bg-zinc-800 disabled:opacity-50"
                  >
                    <PackageCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    Deduct Stock Now
                  </button>
                )}
              </div>
            </div>

            {/* Right: Status, Billing, Courier */}
            <div className="space-y-4 lg:col-span-5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-800">
                    Order Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as QuoteStatus)}
                    className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-semibold"
                  >
                    <option value="pending">Pending</option>
                    <option value="quoted">Quoted</option>
                    <option value="confirmed">Confirmed</option>
                    <option value="packed">Packed</option>
                    <option value="dispatched">Dispatched</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-800">
                    Payment Status
                  </label>
                  <select
                    value={paymentStatus}
                    onChange={(e) =>
                      setPaymentStatus(e.target.value as PaymentStatus)
                    }
                    className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-semibold"
                  >
                    <option value="unpaid">Unpaid</option>
                    <option value="partial">Partial</option>
                    <option value="paid">Paid</option>
                    <option value="refunded">Refunded</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-800">
                    Payment Method
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) =>
                      setPaymentMethod(e.target.value as PaymentMethod)
                    }
                    className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs"
                  >
                    <option value="upi">UPI</option>
                    <option value="bank_transfer">NEFT / Bank Transfer</option>
                    <option value="cash">Cash</option>
                    <option value="cod">COD</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-800">
                    Amount Paid (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    disabled={paymentStatus === "paid"}
                    value={paymentStatus === "paid" ? grandTotal : amountPaid}
                    onChange={(e) => setAmountPaid(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono-tech text-xs disabled:bg-zinc-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-800">
                    Discount (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={discountAmount}
                    onChange={(e) => setDiscountAmount(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono-tech text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-800">
                    Shipping (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={shippingCharge}
                    onChange={(e) => setShippingCharge(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono-tech text-xs"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3.5 text-xs space-y-1">
                <div className="flex justify-between text-zinc-600">
                  <span>Items Subtotal</span>
                  <span className="font-mono-tech">{formatINR(order.subtotal)}</span>
                </div>
                <div className="flex justify-between font-bold text-zinc-950">
                  <span>Grand Total</span>
                  <span className="font-mono-tech">{formatINR(grandTotal)}</span>
                </div>
                <div className="flex justify-between text-[#9f1239] font-semibold">
                  <span>Balance Due</span>
                  <span className="font-mono-tech">{formatINR(balanceDue)}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-800">
                    Courier Name
                  </label>
                  <input
                    value={courierName}
                    onChange={(e) => setCourierName(e.target.value)}
                    placeholder="Delhivery / BlueDart"
                    className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-800">
                    Tracking / AWB #
                  </label>
                  <input
                    value={trackingId}
                    onChange={(e) => setTrackingId(e.target.value)}
                    placeholder="AWB123456"
                    className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono-tech text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-800">
                  Staff &amp; Dispatch Notes
                </label>
                <textarea
                  rows={3}
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="Packing status, GST invoice #, payment ref..."
                  className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs"
                />
              </div>

              <a
                href={waUpdateHref}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-50"
              >
                <MessageCircle className="h-3.5 w-3.5 text-[#c81e4a]" />
                <span>Send Status Update on WhatsApp</span>
              </a>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-zinc-200 px-6 py-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-zinc-300 px-4 py-2 text-xs font-semibold text-zinc-700"
            >
              Close
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#c81e4a] px-4 py-2 text-xs font-semibold text-white hover:bg-[#b1173f] disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Order Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
