"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import {
  ArrowLeft,
  CheckCircle2,
  FileSpreadsheet,
  MapPin,
  MessageCircle,
  Minus,
  Plus,
  Printer,
  Share2,
  ShoppingBag,
  Trash2,
  Truck,
} from "lucide-react";
import { useCart } from "./CartContext";
import { ProductImage } from "./ProductImage";
import {
  buildCartShareUrl,
  buildQuotationTSV,
  buildWhatsAppOrderText,
  buildWhatsAppOrderUrl,
  formatINR,
} from "@/lib/format";
import { STORE_INFO } from "@/lib/store-info";

type FulfillmentMode = "delivery" | "pickup";

export function CheckoutClient() {
  const {
    items,
    hydratedLines,
    subtotal,
    totalItems,
    setItemQty,
    removeItem,
    clearCart,
    showToast,
  } = useCart();

  const [fulfillment, setFulfillment] = useState<FulfillmentMode>("delivery");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [pincode, setPincode] = useState("");
  const [gstOrOrg, setGstOrOrg] = useState("");
  const [notes, setNotes] = useState("");
  const [orderRef, setOrderRef] = useState<string | null>(null);
  const [submittedWaUrl, setSubmittedWaUrl] = useState<string>("");
  const submitQuote = useMutation(api.storefront.submitQuote);

  const shareUrl = buildCartShareUrl(items);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }
    const stamp = new Date().toISOString().slice(2, 10).replace(/-/g, "");
    const rand = Math.floor(1000 + Math.random() * 9000);
    const ref = `FIOX-${stamp}-${rand}`;

    const customerSummary = [
      `*Order Ref:* ${ref}`,
      `*Fulfillment:* ${
        fulfillment === "pickup"
          ? "Gurgaon-122001 Workshop Pickup"
          : "Pan-India Courier Delivery"
      }`,
      `*Customer:* ${fullName}`,
      `*Phone:* ${phone}`,
      email ? `*Email:* ${email}` : null,
      fulfillment === "delivery" ? `*Address:* ${address}, ${city} - ${pincode}` : null,
      gstOrOrg ? `*Org / GSTIN:* ${gstOrOrg}` : null,
      notes ? `*Notes:* ${notes}` : null,
    ]
      .filter(Boolean)
      .join("\n");

    const waText = buildWhatsAppOrderText(hydratedLines, shareUrl, customerSummary);
    setSubmittedWaUrl(buildWhatsAppOrderUrl(waText));
    setOrderRef(ref);
    showToast(`Quotation ${ref} generated!`);

    try {
      await submitQuote({
        orderRef: ref,
        fulfillment,
        fullName,
        phone,
        email: email || undefined,
        address: fulfillment === "delivery" ? address || undefined : undefined,
        city: fulfillment === "delivery" ? city || undefined : undefined,
        pincode: fulfillment === "delivery" ? pincode || undefined : undefined,
        gstOrOrg: gstOrOrg || undefined,
        notes: notes || undefined,
        shareUrl: shareUrl || undefined,
        items: hydratedLines.map((line) => ({
          sku: line.product.sku,
          qty: line.qty,
        })),
      });
    } catch {
      // Keep WhatsApp & local quotation flow uninterrupted if background save fails
    }
  };

  const handleDownloadTSV = () => {
    if (!hydratedLines.length) return;
    const tsv = buildQuotationTSV(hydratedLines, shareUrl);
    const blob = new Blob([tsv], { type: "text/tab-separated-values;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `fiox_quotation_${new Date().toISOString().slice(0, 10)}.tsv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleCopyShareLink = async () => {
    if (!shareUrl) return;
    await navigator.clipboard.writeText(shareUrl);
    showToast("Editable cart link copied!");
  };

  if (hydratedLines.length === 0 && !orderRef) {
    return (
      <div className="bg-[#f6f7f9] px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-xl rounded-2xl border border-zinc-200 bg-white p-10 text-center shadow-xs">
          <div
            className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-zinc-100"
            style={{ color: "var(--ink-accent)" }}
          >
            <ShoppingBag className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-extrabold text-zinc-950">Your checkout cart is empty</h1>
          <p className="mt-2 text-sm text-zinc-600">
            Add components from the FuturisticIOx catalog before generating a quotation or placing an order.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/shop"
              className="pill-btn-accent inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-xs font-bold"
            >
              Browse Catalog
            </Link>
            <Link
              href="/ecosystem"
              className="pill-btn-light inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold"
            >
              Explore DIY Kits
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#f6f7f9] text-zinc-950">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 no-print">
          <div>
            <Link
              href="/shop"
              className="inline-flex items-center gap-1.5 text-xs font-mono-tech font-semibold text-zinc-600 hover:text-zinc-950 transition"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Continue Shopping
            </Link>
            <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-zinc-950 sm:text-3xl">
              Checkout &amp; Official BOM Quotation
            </h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="pill-btn-light inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold"
            >
              <Printer className="h-3.5 w-3.5 text-zinc-600" aria-hidden="true" />
              Print / Save PDF
            </button>
            <button
              type="button"
              onClick={handleDownloadTSV}
              className="pill-btn-light inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-zinc-600" aria-hidden="true" />
              Export Excel TSV
            </button>
            <button
              type="button"
              onClick={handleCopyShareLink}
              className="pill-btn-light inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold"
            >
              <Share2 className="h-3.5 w-3.5 text-zinc-600" aria-hidden="true" />
              Copy Share Link
            </button>
          </div>
        </div>

        {orderRef ? (
          <div className="rounded-2xl border border-zinc-200 bg-white p-6 sm:p-8 space-y-6 shadow-xs">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-zinc-200 pb-6">
              <div className="flex items-start gap-3.5">
                <span
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200"
                >
                  <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
                </span>
                <div>
                  <p
                    className="font-mono-tech text-xs font-bold uppercase tracking-wider"
                    style={{ color: "var(--ink-accent)" }}
                  >
                    Order &amp; Quotation Ready
                  </p>
                  <h2 className="text-2xl font-extrabold text-zinc-950">
                    Reference: <span className="font-mono-tech">{orderRef}</span>
                  </h2>
                  <p className="mt-1 text-xs sm:text-sm text-zinc-600">
                    Send this order directly on WhatsApp to confirm stock &amp; payment, or print this page as your PDF quotation.
                  </p>
                </div>
              </div>
              <div className="text-right font-mono-tech text-xs text-zinc-500">
                <p className="font-bold text-zinc-950">
                  {STORE_INFO.brand} ({STORE_INFO.shortBrand})
                </p>
                <p>{STORE_INFO.location}</p>
                <p>{STORE_INFO.phoneDisplay}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-sm sm:grid-cols-2">
              <div>
                <p className="text-[11px] font-mono-tech uppercase tracking-wider text-zinc-500">
                  Customer
                </p>
                <p className="mt-1 font-semibold text-zinc-950">{fullName}</p>
                <p className="text-xs text-zinc-600">
                  {phone}
                  {email ? ` · ${email}` : ""}
                </p>
                {gstOrOrg && (
                  <p className="text-xs font-mono-tech text-zinc-600 mt-1">
                    Org/GST: {gstOrOrg}
                  </p>
                )}
              </div>
              <div>
                <p className="text-[11px] font-mono-tech uppercase tracking-wider text-zinc-500">
                  Fulfillment
                </p>
                <p className="mt-1 font-semibold text-zinc-950">
                  {fulfillment === "pickup"
                    ? "Gurgaon-122001 Workshop Pickup"
                    : "Pan-India Courier Delivery"}
                </p>
                {fulfillment === "delivery" && (
                  <p className="text-xs text-zinc-600">
                    {address}, {city} - {pincode}
                  </p>
                )}
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-zinc-200">
              <table className="w-full text-left text-sm">
                <thead className="bg-zinc-50 text-[11px] font-mono-tech uppercase text-zinc-500 border-b border-zinc-200">
                  <tr>
                    <th className="px-4 py-3">#</th>
                    <th className="px-4 py-3">SKU</th>
                    <th className="px-4 py-3">Component</th>
                    <th className="px-4 py-3">Unit Price</th>
                    <th className="px-4 py-3">Qty</th>
                    <th className="px-4 py-3 text-right">Line Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {hydratedLines.map(({ product, qty, lineTotal }, idx) => (
                    <tr key={product.sku}>
                      <td className="px-4 py-3 font-mono-tech text-xs text-zinc-400">
                        {idx + 1}
                      </td>
                      <td
                        className="px-4 py-3 font-mono-tech text-xs font-bold"
                        style={{ color: "var(--ink-accent)" }}
                      >
                        {product.sku}
                      </td>
                      <td className="px-4 py-3 font-medium text-zinc-900">{product.name}</td>
                      <td className="px-4 py-3 font-mono-tech text-zinc-600">
                        {formatINR(product.price)}
                      </td>
                      <td className="px-4 py-3 font-mono-tech font-bold text-zinc-950">{qty}</td>
                      <td className="px-4 py-3 text-right font-mono-tech font-bold text-zinc-950">
                        {formatINR(lineTotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="border-t border-zinc-200 bg-zinc-50">
                  <tr>
                    <td colSpan={5} className="px-4 py-3 text-right font-semibold text-zinc-700">
                      GRAND TOTAL (Excl. Shipping if applicable)
                    </td>
                    <td
                      className="px-4 py-3 text-right font-mono-tech text-lg font-extrabold"
                      style={{ color: "var(--ink-accent)" }}
                    >
                      {formatINR(subtotal)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            <div className="flex flex-wrap items-center gap-3 no-print">
              <a
                href={submittedWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="pill-btn-accent inline-flex items-center gap-2 rounded-full px-6 py-3 text-xs font-bold uppercase tracking-wider"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                Dispatch Order on WhatsApp Now
              </a>
              <button
                type="button"
                onClick={() => window.print()}
                className="pill-btn-light inline-flex items-center gap-2 rounded-full px-5 py-3 text-xs font-semibold"
              >
                <Printer className="h-4 w-4 text-zinc-600" aria-hidden="true" />
                Print Official Quotation
              </button>
              <button
                type="button"
                onClick={() => {
                  clearCart();
                  setOrderRef(null);
                }}
                className="ml-auto text-xs font-mono-tech text-zinc-500 hover:text-rose-600 transition"
              >
                Start New Order
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <form
              onSubmit={handleSubmit}
              className="lg:col-span-7 space-y-6 rounded-2xl border border-zinc-200 bg-white p-6 sm:p-8 shadow-xs"
            >
              <div>
                <h2 className="text-base font-bold text-zinc-950">1. Fulfillment Method</h2>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setFulfillment("delivery")}
                    aria-pressed={fulfillment === "delivery"}
                    className="flex items-start gap-3 rounded-xl border p-4 text-left transition"
                    style={
                      fulfillment === "delivery"
                        ? {
                            borderColor: "var(--btn-accent)",
                            backgroundColor: "#fafafa",
                            boxShadow: "0 0 0 1px var(--btn-accent)",
                          }
                        : {
                            borderColor: "#e4e4e7",
                            backgroundColor: "#ffffff",
                          }
                    }
                  >
                    <Truck
                      className="h-5 w-5 mt-0.5 shrink-0"
                      style={{ color: "var(--ink-accent)" }}
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-sm font-bold text-zinc-950">Pan-India Courier</p>
                      <p className="text-xs text-zinc-500">Shipped from Gurgaon-122001</p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFulfillment("pickup")}
                    aria-pressed={fulfillment === "pickup"}
                    className="flex items-start gap-3 rounded-xl border p-4 text-left transition"
                    style={
                      fulfillment === "pickup"
                        ? {
                            borderColor: "var(--btn-accent)",
                            backgroundColor: "#fafafa",
                            boxShadow: "0 0 0 1px var(--btn-accent)",
                          }
                        : {
                            borderColor: "#e4e4e7",
                            backgroundColor: "#ffffff",
                          }
                    }
                  >
                    <MapPin
                      className="h-5 w-5 mt-0.5 shrink-0"
                      style={{ color: "var(--ink-accent)" }}
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-sm font-bold text-zinc-950">Gurgaon Pickup</p>
                      <p className="text-xs text-zinc-500">Zero shipping · Collect locally</p>
                    </div>
                  </button>
                </div>
              </div>

              <div className="space-y-4 border-t border-zinc-200 pt-6">
                <h2 className="text-base font-bold text-zinc-950">2. Contact &amp; Billing Details</h2>

                <div>
                  <label htmlFor="checkout-name" className="block text-xs font-semibold text-zinc-800">
                    Full Name *
                  </label>
                  <span id="name-hint" className="block text-[11px] text-zinc-500 mb-1">
                    Individual, engineer, or lab coordinator name
                  </span>
                  <input
                    id="checkout-name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    aria-describedby="name-hint"
                    placeholder="e.g. Aarav Sharma"
                    className="fiox-input w-full rounded-xl border border-zinc-300 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-zinc-500 focus:bg-white focus:outline-none"
                  />
                  <div className="fiox-error-msg">Please enter your full name.</div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="checkout-tel" className="block text-xs font-semibold text-zinc-800">
                      WhatsApp / Phone Number *
                    </label>
                    <span id="tel-hint" className="block text-[11px] text-zinc-500 mb-1">
                      Format: +91 98XXXXXXXX
                    </span>
                    <input
                      id="checkout-tel"
                      name="tel"
                      type="tel"
                      autoComplete="tel"
                      required
                      minLength={10}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      aria-describedby="tel-hint"
                      placeholder="+91 98765 43210"
                      className="fiox-input w-full rounded-xl border border-zinc-300 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-zinc-500 focus:bg-white focus:outline-none"
                    />
                    <div className="fiox-error-msg">Enter a valid 10+ digit phone number.</div>
                  </div>

                  <div>
                    <label htmlFor="checkout-email" className="block text-xs font-semibold text-zinc-800">
                      Email Address
                    </label>
                    <span id="email-hint" className="block text-[11px] text-zinc-500 mb-1">
                      Format: you@company.com
                    </span>
                    <input
                      id="checkout-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      aria-describedby="email-hint"
                      placeholder="engineer@example.com"
                      className="fiox-input w-full rounded-xl border border-zinc-300 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-zinc-500 focus:bg-white focus:outline-none"
                    />
                    <div className="fiox-error-msg">
                      Enter an email address in the format you@example.com.
                    </div>
                  </div>
                </div>

                {fulfillment === "delivery" && (
                  <>
                    <div>
                      <label
                        htmlFor="checkout-address"
                        className="block text-xs font-semibold text-zinc-800"
                      >
                        Street / Lab / Building Address *
                      </label>
                      <textarea
                        id="checkout-address"
                        name="street-address"
                        autoComplete="street-address"
                        required
                        rows={2}
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="House / Plot / Department, Street, Landmark"
                        className="fiox-input mt-1 w-full rounded-xl border border-zinc-300 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-zinc-500 focus:bg-white focus:outline-none"
                      />
                      <div className="fiox-error-msg">Please enter your delivery street address.</div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="checkout-city"
                          className="block text-xs font-semibold text-zinc-800"
                        >
                          City &amp; State *
                        </label>
                        <input
                          id="checkout-city"
                          name="city"
                          type="text"
                          autoComplete="address-level2"
                          required
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          placeholder="Gurgaon, Haryana"
                          className="fiox-input mt-1 w-full rounded-xl border border-zinc-300 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-zinc-500 focus:bg-white focus:outline-none"
                        />
                        <div className="fiox-error-msg">Please enter your city.</div>
                      </div>

                      <div>
                        <label
                          htmlFor="checkout-pin"
                          className="block text-xs font-semibold text-zinc-800"
                        >
                          PIN Code *
                        </label>
                        <input
                          id="checkout-pin"
                          name="postal-code"
                          type="text"
                          inputMode="numeric"
                          autoComplete="postal-code"
                          pattern="[0-9]{6}"
                          required
                          value={pincode}
                          onChange={(e) => setPincode(e.target.value)}
                          placeholder="122001"
                          className="fiox-input mt-1 w-full rounded-xl border border-zinc-300 bg-zinc-50 px-3.5 py-2.5 text-sm font-mono-tech text-zinc-950 placeholder:text-zinc-400 focus:border-zinc-500 focus:bg-white focus:outline-none"
                        />
                        <div className="fiox-error-msg">Enter a valid 6-digit PIN code.</div>
                      </div>
                    </div>
                  </>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="checkout-org" className="block text-xs font-semibold text-zinc-800">
                      College / Company / GSTIN (Optional)
                    </label>
                    <input
                      id="checkout-org"
                      name="organization"
                      type="text"
                      autoComplete="organization"
                      value={gstOrOrg}
                      onChange={(e) => setGstOrOrg(e.target.value)}
                      placeholder="Institution or GSTIN for invoice"
                      className="mt-1 w-full rounded-xl border border-zinc-300 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-zinc-500 focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="checkout-notes"
                      className="block text-xs font-semibold text-zinc-800"
                    >
                      Project / Packaging Notes (Optional)
                    </label>
                    <input
                      id="checkout-notes"
                      name="notes"
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Urgent dispatch, testing request, etc."
                      className="mt-1 w-full rounded-xl border border-zinc-300 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-zinc-500 focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="border-t border-zinc-200 pt-5">
                <p className="mb-3 text-xs text-zinc-500">
                  By placing an order, you agree to the FuturisticIOx{" "}
                  <Link href="/return-policy" className="underline text-zinc-800 hover:text-zinc-950">
                    Return &amp; DIY Hardware Policy
                  </Link>
                  .
                </p>
                <button
                  type="submit"
                  className="pill-btn-accent w-full rounded-full px-6 py-3.5 text-xs font-bold uppercase tracking-wider"
                >
                  Generate Official Order &amp; Quotation ({formatINR(subtotal)})
                </button>
              </div>
            </form>

            <aside className="lg:col-span-5">
              <div className="sticky top-28 rounded-2xl border border-zinc-200 bg-white p-6 space-y-5 shadow-xs">
                <div className="flex items-center justify-between border-b border-zinc-200 pb-4">
                  <h2 className="text-sm font-bold text-zinc-950 uppercase tracking-wider">
                    BOM Summary ({totalItems} units)
                  </h2>
                  <span className="font-mono-tech text-xs text-zinc-500">
                    {hydratedLines.length} SKUs
                  </span>
                </div>

                <ul className="max-h-96 divide-y divide-zinc-100 overflow-y-auto pr-1">
                  {hydratedLines.map(({ product, qty, lineTotal }) => (
                    <li key={product.sku} className="flex items-start gap-3 py-3">
                      <Link
                        href={`/product/${product.slug}`}
                        className="h-12 w-12 shrink-0 rounded-lg border border-zinc-200 bg-white p-1"
                      >
                        <ProductImage
                          src={product.thumbUrl}
                          alt={product.name}
                          width={48}
                          height={48}
                          className="h-full w-full object-contain"
                        />
                      </Link>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            href={`/product/${product.slug}`}
                            className="truncate text-xs font-semibold text-zinc-950 hover:underline"
                          >
                            {product.name}
                          </Link>
                          <button
                            type="button"
                            onClick={() => removeItem(product.sku)}
                            aria-label={`Remove ${product.name}`}
                            className="rounded p-0.5 text-zinc-400 hover:text-rose-600 transition shrink-0"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                        <p className="font-mono-tech text-[11px] text-zinc-500">
                          {product.sku} · {formatINR(product.price)}/unit
                        </p>
                        <div className="mt-2 flex items-center justify-between">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setItemQty(product.sku, qty - 1)}
                              aria-label={`Decrease quantity for ${product.sku}`}
                              className="flex h-6 w-6 items-center justify-center rounded-full border border-zinc-300 text-zinc-700 hover:bg-zinc-100"
                            >
                              <Minus className="h-2.5 w-2.5" aria-hidden="true" />
                            </button>
                            <span className="w-6 text-center font-mono-tech text-[11px] font-bold text-zinc-950">
                              {qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => setItemQty(product.sku, qty + 1)}
                              aria-label={`Increase quantity for ${product.sku}`}
                              className="flex h-6 w-6 items-center justify-center rounded-full border border-zinc-300 text-zinc-700 hover:bg-zinc-100"
                            >
                              <Plus className="h-2.5 w-2.5" aria-hidden="true" />
                            </button>
                          </div>
                          <span className="font-mono-tech text-xs font-bold text-zinc-950">
                            {formatINR(lineTotal)}
                          </span>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>

                <div className="space-y-2 border-t border-zinc-200 pt-4 text-sm">
                  <div className="flex justify-between text-zinc-600 text-xs">
                    <span>Hardware Subtotal</span>
                    <span className="font-mono-tech font-semibold text-zinc-950">
                      {formatINR(subtotal)}
                    </span>
                  </div>
                  <div className="flex justify-between text-zinc-600 text-xs">
                    <span>Shipping &amp; Packaging</span>
                    <span className="text-xs text-zinc-500">
                      {fulfillment === "pickup"
                        ? "₹0 (Gurgaon Pickup)"
                        : "Confirmed by courier weight"}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-zinc-200 pt-3 text-base font-bold text-zinc-950">
                    <span>Estimated Total</span>
                    <span
                      className="font-mono-tech text-xl"
                      style={{ color: "var(--ink-accent)" }}
                    >
                      {formatINR(subtotal)}
                    </span>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
