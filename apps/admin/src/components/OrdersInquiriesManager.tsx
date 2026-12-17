"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import {
  Check,
  MessageCircle,
  Package,
  Plus,
  Search,
} from "lucide-react";
import { api } from "@convex/_generated/api";
import type { Doc, Id } from "@convex/_generated/dataModel";
import { formatINR } from "@futuristiciox/shared/format";
import type { InquiryStatus, QuoteStatus } from "@futuristiciox/shared/types";
import { useRevalidation } from "./RevalidationContext";
import { OrderCreateDrawer } from "./OrderCreateDrawer";
import { OrderDetailDrawer } from "./OrderDetailDrawer";

const ORDER_STATUSES: { id: "all" | QuoteStatus; label: string }[] = [
  { id: "all", label: "All Orders" },
  { id: "pending", label: "Pending" },
  { id: "quoted", label: "Quoted" },
  { id: "confirmed", label: "Confirmed" },
  { id: "packed", label: "Packed" },
  { id: "dispatched", label: "Dispatched" },
  { id: "completed", label: "Completed" },
  { id: "cancelled", label: "Cancelled" },
];

const INQUIRY_STATUSES: { id: "all" | InquiryStatus; label: string }[] = [
  { id: "all", label: "All Inquiries" },
  { id: "new", label: "New" },
  { id: "replied", label: "Replied" },
  { id: "resolved", label: "Resolved" },
];

function cleanWaPhone(raw: string): string {
  const digits = raw.replace(/[^\d]/g, "");
  return digits.length === 10 ? `91${digits}` : digits;
}

function StatusBadge({ status }: { status: string }) {
  const palette: Record<string, string> = {
    pending: "bg-amber-50 text-amber-800 border-amber-200",
    new: "bg-amber-50 text-amber-800 border-amber-200",
    quoted: "bg-blue-50 text-blue-800 border-blue-200",
    replied: "bg-blue-50 text-blue-800 border-blue-200",
    confirmed: "bg-violet-50 text-violet-800 border-violet-200",
    packed: "bg-cyan-50 text-cyan-800 border-cyan-200",
    dispatched: "bg-indigo-50 text-indigo-800 border-indigo-200",
    completed: "bg-emerald-50 text-emerald-800 border-emerald-200",
    resolved: "bg-emerald-50 text-emerald-800 border-emerald-200",
    cancelled: "bg-zinc-100 text-zinc-600 border-zinc-200",
    paid: "bg-emerald-50 text-emerald-800 border-emerald-200",
    partial: "bg-amber-50 text-amber-800 border-amber-200",
    unpaid: "bg-red-50 text-red-700 border-red-200",
    refunded: "bg-zinc-100 text-zinc-600 border-zinc-200",
  };
  return (
    <span
      className={`rounded-full border px-2.5 py-0.5 font-mono-tech text-[11px] font-semibold uppercase ${
        palette[status] ?? "bg-zinc-100 text-zinc-700 border-zinc-200"
      }`}
    >
      {status}
    </span>
  );
}

export function OrdersInquiriesManager() {
  const [tab, setTab] = useState<"orders" | "inquiries">("orders");
  const [orderFilter, setOrderFilter] = useState<"all" | QuoteStatus>("all");
  const [orderSearch, setOrderSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [inquiryFilter, setInquiryFilter] = useState<"all" | InquiryStatus>(
    "all"
  );

  const [createOpen, setCreateOpen] = useState(false);
  const [activeOrderId, setActiveOrderId] = useState<Id<"quotes"> | null>(null);
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedSearch(orderSearch), 180);
    return () => window.clearTimeout(t);
  }, [orderSearch]);

  const ordersResult = useQuery(api.admin.listQuotesAdmin, {
    status: orderFilter,
    search: debouncedSearch,
  });
  const inquiries = useQuery(api.admin.listInquiriesAdmin, {
    status: inquiryFilter,
  });

  const updateQuoteStatus = useMutation(api.admin.updateQuoteStatus);
  const updateInquiryStatus = useMutation(api.admin.updateInquiryStatus);
  const { markCatalogChanged, notify } = useRevalidation();

  const orders = ordersResult?.items;
  const summary = ordersResult?.summary;
  const activeOrder: Doc<"quotes"> | null =
    orders?.find((o) => o._id === activeOrderId) ?? null;

  async function handleQuickStatusChange(
    order: Doc<"quotes">,
    nextStatus: QuoteStatus
  ) {
    try {
      await updateQuoteStatus({ id: order._id, status: nextStatus });
      if (nextStatus === "cancelled" && order.stockDeducted) {
        markCatalogChanged(
          `Cancelled ${order.orderRef} and restored deducted stock.`
        );
      } else {
        notify(`Order ${order.orderRef} marked ${nextStatus}.`, "success");
      }
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Failed to update order status.",
        "error"
      );
    }
  }

  async function handleInquiryUpdate(
    id: Id<"inquiries">,
    status: InquiryStatus,
    adminNotes?: string
  ) {
    try {
      await updateInquiryStatus({ id, status, adminNotes });
      notify(`Inquiry marked ${status}.`, "success");
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Failed to update inquiry.",
        "error"
      );
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950">
            Orders, BOM Quotes &amp; Inquiries
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Create manual orders, manage payment &amp; courier tracking, sync
            stock, and print invoices.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-lg border border-zinc-200 bg-white p-1">
            <button
              type="button"
              onClick={() => setTab("orders")}
              className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition ${
                tab === "orders"
                  ? "bg-zinc-900 text-white"
                  : "text-zinc-600 hover:text-zinc-950"
              }`}
            >
              Orders &amp; Quotes ({summary?.totalOrders ?? 0})
            </button>
            <button
              type="button"
              onClick={() => setTab("inquiries")}
              className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition ${
                tab === "inquiries"
                  ? "bg-zinc-900 text-white"
                  : "text-zinc-600 hover:text-zinc-950"
              }`}
            >
              Inquiries ({inquiries?.length ?? 0})
            </button>
          </div>

          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#c81e4a] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#b1173f]"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Create Order</span>
          </button>
        </div>
      </div>

      {tab === "orders" ? (
        <div className="space-y-4">
          {/* Order KPI Strip */}
          {summary && (
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <div className="rounded-xl border border-zinc-200 bg-white p-4">
                <p className="text-xs font-medium text-zinc-500">
                  Pending / Quoted
                </p>
                <p className="mt-1 font-mono-tech text-xl font-bold text-zinc-950">
                  {summary.pendingCount}
                </p>
              </div>
              <div className="rounded-xl border border-zinc-200 bg-white p-4">
                <p className="text-xs font-medium text-zinc-500">
                  Active Fulfillment
                </p>
                <p className="mt-1 font-mono-tech text-xl font-bold text-zinc-950">
                  {summary.activeFulfillmentCount}
                </p>
              </div>
              <div className="rounded-xl border border-zinc-200 bg-white p-4">
                <p className="text-xs font-medium text-zinc-500">
                  Collected Revenue
                </p>
                <p className="mt-1 font-mono-tech text-xl font-bold text-emerald-700">
                  {formatINR(summary.paidRevenue)}
                </p>
              </div>
              <div className="rounded-xl border border-zinc-200 bg-white p-4">
                <p className="text-xs font-medium text-zinc-500">
                  Unpaid Balance
                </p>
                <p className="mt-1 font-mono-tech text-xl font-bold text-[#9f1239]">
                  {formatINR(summary.unpaidBalance)}
                </p>
              </div>
            </div>
          )}

          {/* Search & Status Filters */}
          <div className="rounded-xl border border-zinc-200 bg-white p-4 space-y-3">
            <div className="relative max-w-md">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Search orders"
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                placeholder="Search FIOX ref, customer name, phone, SKU, AWB..."
                className="block w-full rounded-lg border border-zinc-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-[#c81e4a] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {ORDER_STATUSES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setOrderFilter(s.id)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                    orderFilter === s.id
                      ? "bg-zinc-900 text-white"
                      : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            {orders === undefined ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="h-28 animate-pulse rounded-xl border border-zinc-200 bg-white"
                />
              ))
            ) : orders.length === 0 ? (
              <div className="rounded-xl border border-zinc-200 bg-white p-12 text-center text-sm text-zinc-500">
                No orders match this filter. Click &ldquo;Create Order&rdquo; to
                log a walk-in/phone order or wait for storefront checkouts.
              </div>
            ) : (
              orders.map((q) => {
                const grandTotal = q.grandTotal ?? q.subtotal;
                const payStatus = q.paymentStatus ?? "unpaid";
                const waHref = `https://wa.me/${cleanWaPhone(q.phone)}?text=${encodeURIComponent(
                  `Hi ${q.fullName}, regarding your FuturisticIOx order ${q.orderRef} (${formatINR(grandTotal)}): `
                )}`;

                return (
                  <div
                    key={q._id}
                    className="rounded-xl border border-zinc-200 bg-white p-5 transition hover:border-zinc-300"
                  >
                    <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono-tech text-xs font-bold text-zinc-950">
                            {q.orderRef}
                          </span>
                          <StatusBadge status={q.status} />
                          <StatusBadge status={payStatus} />
                          <span className="rounded bg-zinc-100 px-2 py-0.5 text-[11px] font-semibold text-zinc-700">
                            {q.fulfillment === "pickup"
                              ? "Gurgaon Pickup"
                              : "Courier"}
                          </span>
                          {q.stockDeducted && (
                            <span className="rounded bg-emerald-50 px-2 py-0.5 font-mono-tech text-[11px] font-semibold text-emerald-800">
                              Stock Deducted
                            </span>
                          )}
                          <span className="font-mono-tech text-xs font-bold text-[#9f1239]">
                            {formatINR(grandTotal)}
                          </span>
                        </div>

                        <p className="text-sm font-semibold text-zinc-900">
                          {q.fullName} ·{" "}
                          <span className="font-mono-tech text-xs text-zinc-600">
                            {q.phone}
                          </span>
                          {q.gstOrOrg && (
                            <span className="ml-2 text-xs font-normal text-zinc-500">
                              ({q.gstOrOrg})
                            </span>
                          )}
                        </p>

                        <p className="font-mono-tech text-[11px] text-zinc-500">
                          {new Date(q.createdAt).toLocaleString("en-IN", {
                            dateStyle: "medium",
                            timeStyle: "short",
                          })}{" "}
                          · {q.items.length} SKU
                          {q.items.length === 1 ? "" : "s"}
                          {q.trackingId ? ` · AWB: ${q.trackingId}` : ""}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          aria-label={`Status for ${q.orderRef}`}
                          value={q.status}
                          onChange={(e) =>
                            void handleQuickStatusChange(
                              q,
                              e.target.value as QuoteStatus
                            )
                          }
                          className="rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-zinc-800"
                        >
                          <option value="pending">Pending</option>
                          <option value="quoted">Quoted</option>
                          <option value="confirmed">Confirmed</option>
                          <option value="packed">Packed</option>
                          <option value="dispatched">Dispatched</option>
                          <option value="completed">Completed</option>
                          <option value="cancelled">Cancelled</option>
                        </select>

                        <a
                          href={waHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-50"
                        >
                          <MessageCircle
                            className="h-3.5 w-3.5 text-[#c81e4a]"
                            aria-hidden="true"
                          />
                          <span>WhatsApp</span>
                        </a>

                        <button
                          type="button"
                          onClick={() => setActiveOrderId(q._id)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-zinc-800"
                        >
                          <Package className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Manage Order</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {INQUIRY_STATUSES.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setInquiryFilter(s.id)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                  inquiryFilter === s.id
                    ? "bg-zinc-900 text-white"
                    : "border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {inquiries === undefined ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="h-24 animate-pulse rounded-xl border border-zinc-200 bg-white"
                />
              ))
            ) : inquiries.length === 0 ? (
              <div className="rounded-xl border border-zinc-200 bg-white p-12 text-center text-sm text-zinc-500">
                No contact inquiries found for this filter.
              </div>
            ) : (
              inquiries.map((inq) => {
                const noteVal = notesDraft[inq._id] ?? inq.adminNotes ?? "";
                const waHref = `https://wa.me/${cleanWaPhone(inq.phone)}?text=${encodeURIComponent(
                  `Hi ${inq.name}, following up on your FuturisticIOx inquiry (${inq.topic}): `
                )}`;

                return (
                  <div
                    key={inq._id}
                    className="rounded-xl border border-zinc-200 bg-white p-5 space-y-3"
                  >
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-zinc-950">
                            {inq.name}
                          </span>
                          <span className="font-mono-tech text-xs text-zinc-600">
                            {inq.phone}
                          </span>
                          <StatusBadge status={inq.status} />
                          <span className="rounded bg-zinc-100 px-2 py-0.5 text-[11px] font-semibold text-zinc-700">
                            {inq.topic}
                          </span>
                        </div>
                        <p className="text-xs leading-relaxed text-zinc-700">
                          {inq.message}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <select
                          aria-label={`Status for inquiry from ${inq.name}`}
                          value={inq.status}
                          onChange={(e) =>
                            void handleInquiryUpdate(
                              inq._id,
                              e.target.value as InquiryStatus
                            )
                          }
                          className="rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs font-semibold"
                        >
                          <option value="new">New</option>
                          <option value="replied">Replied</option>
                          <option value="resolved">Resolved</option>
                        </select>
                        <a
                          href={waHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#c81e4a] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#b1173f]"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          <span>Reply</span>
                        </a>
                      </div>
                    </div>

                    <div className="flex flex-col gap-2 border-t border-zinc-100 pt-3 sm:flex-row sm:items-center">
                      <input
                        type="text"
                        value={noteVal}
                        onChange={(e) =>
                          setNotesDraft((prev) => ({
                            ...prev,
                            [inq._id]: e.target.value,
                          }))
                        }
                        placeholder="Add staff follow-up note..."
                        className="flex-1 rounded-lg border border-zinc-300 px-3 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          void handleInquiryUpdate(inq._id, inq.status, noteVal)
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-zinc-800"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Save Note
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      <OrderCreateDrawer
        open={createOpen}
        onClose={() => setCreateOpen(false)}
      />

      <OrderDetailDrawer
        order={activeOrder}
        onClose={() => setActiveOrderId(null)}
      />
    </div>
  );
}
