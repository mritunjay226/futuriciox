import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, Clock, ShieldCheck } from "lucide-react";
import { STORE_INFO } from "@/lib/store-info";

export const metadata: Metadata = {
  title: "Return, Warranty & Shipping Policy",
  description:
    "FuturisticIOx (Fiox) terms covering manufacturing defect exchanges within 15 days, DIY electronic component warranty limits, refunds, and shipping.",
};

export default function ReturnPolicyPage() {
  return (
    <div className="bg-[#f6f7f9] text-zinc-950">
      <section className="border-b border-zinc-200 bg-white">
        <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
          <nav aria-label="Breadcrumb" className="mb-2.5 flex items-center gap-2 text-xs text-zinc-500">
            <Link href="/" className="hover:text-zinc-900 transition">
              Home
            </Link>
            <span>/</span>
            <span className="font-medium text-zinc-900">Return Policy</span>
          </nav>
          <h1 className="text-2xl font-extrabold tracking-tight text-zinc-950 sm:text-3xl">
            Return, Warranty &amp; Shipping Policy
          </h1>
          <p className="mt-1.5 text-sm text-zinc-600">
            Store guidelines for DIY electronic modules, microcontrollers, custom hardware, and courier dispatch.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-zinc-200 bg-white p-5 space-y-1.5">
            <Clock className="h-5 w-5" style={{ color: "var(--ink-accent)" }} aria-hidden="true" />
            <h2 className="text-sm font-bold text-zinc-950">15-Day Defect Window</h2>
            <p className="text-xs text-zinc-600 leading-relaxed">
              Covers wrong items shipped or factory defects reported within 15 days of receipt.
            </p>
          </div>
          <div className="rounded-2xl border border-zinc-200 bg-white p-5 space-y-1.5">
            <AlertTriangle className="h-5 w-5 text-amber-600" aria-hidden="true" />
            <h2 className="text-sm font-bold text-zinc-950">Inspect Before Soldering</h2>
            <p className="text-xs text-zinc-600 leading-relaxed">
              Warranty voids on soldering, reverse polarity, ESD, short circuits, or water damage.
            </p>
          </div>
          <div className="rounded-2xl border border-zinc-200 bg-white p-5 space-y-1.5">
            <ShieldCheck className="h-5 w-5 text-emerald-600" aria-hidden="true" />
            <h2 className="text-sm font-bold text-zinc-950">Unavailability Refunds</h2>
            <p className="text-xs text-zinc-600 leading-relaxed">
              Refunds are processed within 15 days if an ordered item or service is unavailable.
            </p>
          </div>
        </div>

        <div className="space-y-6 rounded-2xl border border-zinc-200 bg-white p-6 sm:p-8">
          <section className="space-y-2">
            <div className="flex items-center gap-2 text-emerald-700">
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              <h2 className="text-lg font-bold text-zinc-950">
                1. Wrong Items &amp; Manufacturing Defects (15-Day Window)
              </h2>
            </div>
            <p className="text-sm leading-relaxed text-zinc-700">
              We accept exchanges or returns for wrong items shipped and offer warranty coverage
              against genuine manufacturing defects only (such as wrong components soldered from the
              factory or items found physically broken during unboxing), provided you inform us within{" "}
              <strong className="text-zinc-950">15 days</strong> of receipt.
            </p>
          </section>

          <section className="space-y-2 border-t border-zinc-200 pt-6">
            <div className="flex items-center gap-2 text-amber-600">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              <h2 className="text-lg font-bold text-zinc-950">
                2. Voiding Conditions &amp; DIY Hardware Policy
              </h2>
            </div>
            <p className="text-sm leading-relaxed text-zinc-700">
              Warranty is void immediately if items or components are subject to misuse, short
              circuit, tampering, electrostatic discharge (ESD), physical drop/accident, incorrect
              power supply adapter voltage/polarity, water or fire damage, chemical exposure, or if
              the component has been soldered or altered in any way.
            </p>
            <p className="text-sm leading-relaxed text-zinc-700">
              Outside manufacturing defects reported on arrival, all sales are final for DIY goods
              and imported/local modules (No Guarantee / No Warranty / No Exchange / No Return unless
              explicitly specified on your invoice). Custom manufactured project items follow a
              make-and-deliver policy with no free maintenance or free repair.
            </p>
          </section>

          <section className="space-y-3 border-t border-zinc-200 pt-6 text-sm leading-relaxed text-zinc-700">
            <h2 className="text-lg font-bold text-zinc-950">
              3. Refunds, Images &amp; Shipping Charges
            </h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <strong className="text-zinc-950">Non-Availability Refunds:</strong> Refunds will
                be processed within 15 days in the event an ordered item, good, or service is
                unavailable.
              </li>
              <li>
                <strong className="text-zinc-950">Product Illustrations:</strong> All product
                images are shown for illustration purposes; actual silk-screen, PCB color, or minor
                specifications may vary across manufacturer revisions.
              </li>
              <li>
                <strong className="text-zinc-950">Shipping &amp; Packaging:</strong> Shipping and
                return parcels are not covered under transit insurance by default. Applicable
                shipping, return, and packaging costs are billed separately or borne by the
                customer.
              </li>
              <li>
                <strong className="text-zinc-950">Billing Terms:</strong> Interest @18% applies on
                overdue unpaid bills.
              </li>
            </ul>
          </section>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-zinc-200 pt-6">
            <p className="text-xs text-zinc-600">
              Questions before ordering? Reach us at{" "}
              <a href={`mailto:${STORE_INFO.email}`} className="underline text-zinc-950 font-medium">
                {STORE_INFO.email}
              </a>{" "}
              or {STORE_INFO.phoneDisplay}.
            </p>
            <div className="flex flex-wrap gap-2.5">
              <Link
                href="/shop"
                className="pill-btn-light rounded-full px-5 py-2 text-xs font-semibold"
              >
                Browse Catalog
              </Link>
              <Link
                href="/contact"
                className="pill-btn-accent rounded-full px-5 py-2 text-xs font-bold"
              >
                Contact Support →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
