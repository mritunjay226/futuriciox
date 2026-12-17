"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQuery } from "convex/react";
import { Minus, Plus, Search, Trash2, X } from "lucide-react";
import { api } from "@convex/_generated/api";
import { formatINR } from "@futuristiciox/shared/format";
import type {
  PaymentMethod,
  PaymentStatus,
  QuoteStatus,
} from "@futuristiciox/shared/types";
import { useRevalidation } from "./RevalidationContext";

interface DraftLineItem {
  sku: string;
  name: string;
  price: number;
  stock: number;
  qty: number;
}

export function OrderCreateDrawer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  if (!open) return null;
  return <OrderCreateForm onClose={onClose} />;
}

function OrderCreateForm({ onClose }: { onClose: () => void }) {
  const createOrder = useMutation(api.admin.createOrderAdmin);
  const { markCatalogChanged, notify } = useRevalidation();

  const [skuSearch, setSkuSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const searchResults = useQuery(api.admin.searchProductsForOrder, {
    query: debouncedSearch,
  });

  const [items, setItems] = useState<DraftLineItem[]>([]);
  const [fulfillment, setFulfillment] = useState<"delivery" | "pickup">(
    "delivery"
  );
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [gstOrOrg, setGstOrOrg] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [pincode, setPincode] = useState("");
  const [notes, setNotes] = useState("");

  const [status, setStatus] = useState<QuoteStatus>("confirmed");
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>("unpaid");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("upi");
  const [amountPaid, setAmountPaid] = useState("0");
  const [discountAmount, setDiscountAmount] = useState("0");
  const [shippingCharge, setShippingCharge] = useState("0");
  const [courierName, setCourierName] = useState("");
  const [trackingId, setTrackingId] = useState("");
  const [adminNotes, setAdminNotes] = useState("");
  const [deductStock, setDeductStock] = useState(true);
  const [allowBackorder, setAllowBackorder] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedSearch(skuSearch), 160);
    return () => window.clearTimeout(t);
  }, [skuSearch]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  function addProduct(prod: {
    sku: string;
    name: string;
    price: number;
    stock: number;
  }) {
    setItems((prev) => {
      const existing = prev.find((i) => i.sku === prod.sku);
      if (existing) {
        return prev.map((i) =>
          i.sku === prod.sku ? { ...i, qty: i.qty + 1 } : i
        );
      }
      return [...prev, { ...prod, qty: 1 }];
    });
  }

  const subtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0);
  const discount = Math.max(0, Number(discountAmount) || 0);
  const shipping = Math.max(0, Number(shippingCharge) || 0);
  const grandTotal = Math.max(0, subtotal - discount + shipping);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (items.length === 0) {
      setError("Add at least one SKU to the order.");
      return;
    }

    setSaving(true);
    try {
      const res = await createOrder({
        fulfillment,
        fullName: fullName.trim(),
        phone: phone.trim(),
        email: email.trim() || undefined,
        address: fulfillment === "delivery" ? address.trim() || undefined : undefined,
        city: fulfillment === "delivery" ? city.trim() || undefined : undefined,
        pincode: fulfillment === "delivery" ? pincode.trim() || undefined : undefined,
        gstOrOrg: gstOrOrg.trim() || undefined,
        notes: notes.trim() || undefined,
        items: items.map((i) => ({
          sku: i.sku,
          name: i.name,
          price: i.price,
          qty: i.qty,
        })),
        discountAmount: discount,
        shippingCharge: shipping,
        amountPaid:
          paymentStatus === "paid"
            ? grandTotal
            : Math.max(0, Number(amountPaid) || 0),
        paymentStatus,
        paymentMethod,
        status,
        courierName: courierName.trim() || undefined,
        trackingId: trackingId.trim() || undefined,
        adminNotes: adminNotes.trim() || undefined,
        deductStock,
        allowBackorder,
      });

      if (deductStock) {
        markCatalogChanged(
          `Created order ${res.orderRef} (${formatINR(res.grandTotal)}) and deducted inventory.`
        );
      } else {
        notify(
          `Created order ${res.orderRef} (${formatINR(res.grandTotal)}).`,
          "success"
        );
      }
      onClose();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to create order.";
      setError(msg);
      notify(msg, "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-order-title"
    >
      <div className="fixed inset-0 bg-zinc-950/40" onClick={onClose} />
      <div className="relative z-10 flex h-full w-full max-w-4xl flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-zinc-200 px-6 py-4">
          <div>
            <h2
              id="create-order-title"
              className="text-base font-bold text-zinc-950"
            >
              Create Order / Walk-In &amp; Phone Dispatch
            </h2>
            <p className="text-xs text-zinc-500">
              Pick catalog SKUs, record payment &amp; shipping, and optionally
              deduct live stock.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close create order drawer"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex flex-1 flex-col overflow-hidden"
        >
          <div className="grid flex-1 grid-cols-1 gap-6 overflow-y-auto p-6 lg:grid-cols-12">
            {/* Left: SKU Picker + Line Items */}
            <div className="space-y-4 lg:col-span-7">
              <div>
                <label
                  htmlFor="order-sku-search"
                  className="block text-xs font-semibold text-zinc-800"
                >
                  Add Catalog SKUs
                </label>
                <div className="relative mt-1.5">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
                    aria-hidden="true"
                  />
                  <input
                    id="order-sku-search"
                    type="search"
                    value={skuSearch}
                    onChange={(e) => setSkuSearch(e.target.value)}
                    placeholder="Search SKU (F01297) or part name (ESP32, LoRa)..."
                    className="block w-full rounded-lg border border-zinc-300 py-2 pl-9 pr-3 text-sm focus:border-[#c81e4a] focus:outline-none"
                  />
                </div>

                <div className="mt-2 max-h-44 overflow-y-auto rounded-xl border border-zinc-200 divide-y divide-zinc-100">
                  {searchResults === undefined ? (
                    <div className="p-3 text-xs text-zinc-500">
                      Searching catalog...
                    </div>
                  ) : searchResults.length === 0 ? (
                    <div className="p-3 text-xs text-zinc-500">
                      No matching SKUs found.
                    </div>
                  ) : (
                    searchResults.map((p) => (
                      <div
                        key={p.sku}
                        className="flex items-center justify-between gap-2 px-3 py-2 text-xs hover:bg-zinc-50"
                      >
                        <div className="min-w-0">
                          <span className="font-mono-tech font-semibold text-zinc-900">
                            {p.sku}
                          </span>{" "}
                          <span className="truncate text-zinc-700">
                            {p.name}
                          </span>
                          <div className="font-mono-tech text-[11px] text-zinc-500">
                            {formatINR(p.price)} · Stock: {p.stock}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => addProduct(p)}
                          className="shrink-0 rounded-md border border-zinc-300 bg-white px-2.5 py-1 font-semibold text-zinc-800 hover:bg-zinc-100"
                        >
                          + Add
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Selected Line Items */}
              <div className="overflow-hidden rounded-xl border border-zinc-200">
                <div className="border-b border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-semibold text-zinc-700">
                  Order Line Items ({items.length})
                </div>
                {items.length === 0 ? (
                  <div className="p-6 text-center text-xs text-zinc-500">
                    Click &ldquo;+ Add&rdquo; on any component above to build the
                    order.
                  </div>
                ) : (
                  <div className="divide-y divide-zinc-100">
                    {items.map((item) => (
                      <div
                        key={item.sku}
                        className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-xs"
                      >
                        <div className="min-w-0 flex-1">
                          <span className="font-mono-tech font-semibold text-zinc-900">
                            {item.sku}
                          </span>
                          <p className="truncate text-zinc-700">{item.name}</p>
                        </div>

                        <div className="flex items-center gap-2">
                          <input
                            aria-label={`Unit price for ${item.sku}`}
                            type="number"
                            min={0}
                            value={item.price}
                            onChange={(e) => {
                              const next = Math.max(0, Number(e.target.value) || 0);
                              setItems((prev) =>
                                prev.map((x) =>
                                  x.sku === item.sku ? { ...x, price: next } : x
                                )
                              );
                            }}
                            className="w-20 rounded border border-zinc-300 px-2 py-1 font-mono-tech text-xs"
                          />

                          <div className="inline-flex items-center rounded border border-zinc-300 bg-white">
                            <button
                              type="button"
                              aria-label={`Decrease quantity for ${item.sku}`}
                              onClick={() =>
                                setItems((prev) =>
                                  prev.map((x) =>
                                    x.sku === item.sku
                                      ? { ...x, qty: Math.max(1, x.qty - 1) }
                                      : x
                                  )
                                )
                              }
                              className="p-1 text-zinc-600 hover:bg-zinc-100"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="w-8 text-center font-mono-tech font-semibold">
                              {item.qty}
                            </span>
                            <button
                              type="button"
                              aria-label={`Increase quantity for ${item.sku}`}
                              onClick={() =>
                                setItems((prev) =>
                                  prev.map((x) =>
                                    x.sku === item.sku
                                      ? { ...x, qty: x.qty + 1 }
                                      : x
                                  )
                                )
                              }
                              className="p-1 text-zinc-600 hover:bg-zinc-100"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>

                          <span className="w-20 text-right font-mono-tech font-semibold text-zinc-900">
                            {formatINR(item.price * item.qty)}
                          </span>

                          <button
                            type="button"
                            aria-label={`Remove ${item.sku}`}
                            onClick={() =>
                              setItems((prev) =>
                                prev.filter((x) => x.sku !== item.sku)
                              )
                            }
                            className="p-1 text-zinc-400 hover:text-red-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Totals Breakdown */}
              <div className="grid grid-cols-3 gap-3 rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-xs">
                <div>
                  <label className="block font-semibold text-zinc-700">
                    Discount (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={discountAmount}
                    onChange={(e) => setDiscountAmount(e.target.value)}
                    className="mt-1 w-full rounded border border-zinc-300 bg-white px-2.5 py-1.5 font-mono-tech"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-zinc-700">
                    Shipping (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={shippingCharge}
                    onChange={(e) => setShippingCharge(e.target.value)}
                    className="mt-1 w-full rounded border border-zinc-300 bg-white px-2.5 py-1.5 font-mono-tech"
                  />
                </div>
                <div className="text-right">
                  <span className="block font-semibold text-zinc-600">
                    Grand Total
                  </span>
                  <span className="mt-1.5 block font-mono-tech text-lg font-bold text-[#9f1239]">
                    {formatINR(grandTotal)}
                  </span>
                </div>
              </div>
            </div>

            {/* Right: Customer, Payment & Fulfillment */}
            <div className="space-y-4 lg:col-span-5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-800">
                    Customer Name *
                  </label>
                  <input
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Rahul Sharma"
                    className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-800">
                    Phone / WhatsApp *
                  </label>
                  <input
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98XXXXXXXX"
                    className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono-tech text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-800">
                    Fulfillment
                  </label>
                  <select
                    value={fulfillment}
                    onChange={(e) =>
                      setFulfillment(e.target.value as "delivery" | "pickup")
                    }
                    className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs"
                  >
                    <option value="delivery">Courier Delivery</option>
                    <option value="pickup">Gurgaon Pickup</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-800">
                    Org / GSTIN
                  </label>
                  <input
                    value={gstOrOrg}
                    onChange={(e) => setGstOrOrg(e.target.value)}
                    placeholder="Optional"
                    className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs"
                  />
                </div>
              </div>

              {fulfillment === "delivery" && (
                <div className="space-y-2.5">
                  <input
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Street address"
                    className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs"
                  />
                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="City"
                      className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs"
                    />
                    <input
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value)}
                      placeholder="PIN Code"
                      className="w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono-tech text-xs"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 border-t border-zinc-100 pt-3">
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
                    <option value="cash">Cash (Workshop)</option>
                    <option value="cod">COD</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                {paymentStatus === "partial" && (
                  <div>
                    <label className="block text-xs font-semibold text-zinc-800">
                      Amount Paid (₹)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={amountPaid}
                      onChange={(e) => setAmountPaid(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono-tech text-xs"
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <input
                  value={courierName}
                  onChange={(e) => setCourierName(e.target.value)}
                  placeholder="Courier (Delhivery, DTDC)"
                  className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs"
                />
                <input
                  value={trackingId}
                  onChange={(e) => setTrackingId(e.target.value)}
                  placeholder="Tracking AWB #"
                  className="w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono-tech text-xs"
                />
              </div>

              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Customer email (optional)"
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs"
              />

              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Customer instructions..."
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs"
              />

              <textarea
                rows={2}
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                placeholder="Internal staff note..."
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs"
              />

              <div className="space-y-2 rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-xs">
                <label className="flex items-center gap-2 font-semibold text-zinc-900">
                  <input
                    type="checkbox"
                    checked={deductStock}
                    onChange={(e) => setDeductStock(e.target.checked)}
                    className="h-4 w-4 accent-[#c81e4a]"
                  />
                  <span>Deduct stock from Convex inventory immediately</span>
                </label>
                {deductStock && (
                  <label className="flex items-center gap-2 text-zinc-600">
                    <input
                      type="checkbox"
                      checked={allowBackorder}
                      onChange={(e) => setAllowBackorder(e.target.checked)}
                      className="h-4 w-4 accent-[#c81e4a]"
                    />
                    <span>Allow backorder if live stock is lower than qty</span>
                  </label>
                )}
              </div>

              {error && (
                <p
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-900"
                >
                  {error}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-zinc-200 px-6 py-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-zinc-300 px-4 py-2 text-xs font-semibold text-zinc-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || items.length === 0}
              className="rounded-lg bg-[#c81e4a] px-4 py-2 text-xs font-semibold text-white hover:bg-[#b1173f] disabled:opacity-50"
            >
              {saving ? "Creating Order..." : `Create Order (${formatINR(grandTotal)})`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
