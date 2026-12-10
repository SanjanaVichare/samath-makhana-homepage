import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, ChevronDown, Package, Search } from "lucide-react";

import { formatDate, formatMoney, type OrderDetail } from "@/lib/shopify/account";
import { Card, Pill, btnPrimary, inputCls } from "./ui";

export function orderStatus(o: OrderDetail): { label: string; tone: "neutral" | "good" | "warn" | "bad" } {
    if (o.cancelledAt) return { label: "Cancelled", tone: "bad" };
    switch (o.financialStatus) {
        case "PAID":
            return { label: "Paid", tone: "good" };
        case "PENDING":
        case "AUTHORIZED":
            return { label: "Payment pending", tone: "warn" };
        case "REFUNDED":
            return { label: "Refunded", tone: "neutral" };
        case "PARTIALLY_REFUNDED":
            return { label: "Partly refunded", tone: "neutral" };
        case "VOIDED":
            return { label: "Voided", tone: "bad" };
        default:
            return { label: (o.financialStatus ?? "Placed").toLowerCase().replace(/_/g, " "), tone: "neutral" };
    }
}

export default function OrdersSection({
    orders,
    isLoading,
    isError,
}: {
    orders?: OrderDetail[];
    isLoading: boolean;
    isError: boolean;
}) {
    const [query, setQuery] = useState("");
    const [open, setOpen] = useState<string | null>(null);

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!orders || !q) return orders ?? [];
        return orders.filter(
            (o) =>
                o.name.toLowerCase().includes(q) ||
                o.lineItems.some((li) => li.title.toLowerCase().includes(q)),
        );
    }, [orders, query]);

    return (
        <Card
            title="Your orders"
            subtitle={orders?.length ? `${orders.length} order${orders.length === 1 ? "" : "s"}` : undefined}
            action={
                orders && orders.length > 3 && (
                    <div className="relative w-full sm:w-64">
                        <Search size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-ink/40" />
                        <input
                            className={`${inputCls} pl-10 py-2.5`}
                            placeholder="Search order # or product"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                        />
                    </div>
                )
            }
        >
            {isLoading && <p className="text-sm text-ink/60">Loading orders…</p>}
            {isError && <p className="text-sm text-red-600">Couldn't load your orders right now. Please refresh.</p>}

            {orders && orders.length === 0 && (
                <div className="text-center py-10">
                    <Package className="mx-auto text-olive/60" size={32} strokeWidth={1.4} />
                    <p className="mt-3 text-ink/65">No orders yet.</p>
                    <Link to="/shop" className={`${btnPrimary} mt-5`}>
                        Start shopping <ArrowRight size={14} />
                    </Link>
                </div>
            )}

            {orders && orders.length > 0 && filtered.length === 0 && (
                <p className="text-sm text-ink/60 py-6 text-center">No orders match "{query}".</p>
            )}

            {filtered.length > 0 && (
                <ul className="space-y-3">
                    {filtered.map((o) => {
                        const status = orderStatus(o);
                        const isOpen = open === o.id;
                        const itemCount = o.lineItems.reduce((n, li) => n + li.quantity, 0);
                        return (
                            <li key={o.id} className="rounded-3xl border border-wheat overflow-hidden">
                                <button
                                    className="w-full text-left p-4 sm:p-5 flex flex-wrap items-center gap-4 hover:bg-cream/40 transition-colors"
                                    onClick={() => setOpen(isOpen ? null : o.id)}
                                    aria-expanded={isOpen}
                                >
                                    <div className="flex -space-x-3">
                                        {o.lineItems.slice(0, 3).map((li, i) =>
                                            li.image ? (
                                                <img
                                                    key={i}
                                                    src={`${li.image.url}${li.image.url.includes("?") ? "&" : "?"}width=96`}
                                                    alt={li.image.altText ?? li.title}
                                                    className="w-12 h-12 rounded-2xl object-cover border-2 border-white bg-cream"
                                                    loading="lazy"
                                                />
                                            ) : (
                                                <div key={i} className="w-12 h-12 rounded-2xl border-2 border-white bg-wheat/50" />
                                            ),
                                        )}
                                    </div>
                                    <div className="flex-1 min-w-[140px]">
                                        <p className="font-semibold text-olive">Order {o.name}</p>
                                        <p className="text-xs text-ink/60">
                                            {formatDate(o.processedAt)} · {itemCount} item{itemCount === 1 ? "" : "s"}
                                        </p>
                                    </div>
                                    <Pill tone={status.tone}>{status.label}</Pill>
                                    <span className="font-semibold min-w-[80px] text-right">{formatMoney(o.totalPrice)}</span>
                                    <ChevronDown size={16} className={`text-ink/40 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                                </button>

                                {isOpen && (
                                    <div className="border-t border-wheat bg-cream/30 p-4 sm:p-5 grid gap-6 md:grid-cols-[2fr_1fr]">
                                        <ul className="space-y-3">
                                            {o.lineItems.map((li, i) => (
                                                <li key={i} className="flex items-center gap-3">
                                                    {li.image ? (
                                                        <img
                                                            src={`${li.image.url}${li.image.url.includes("?") ? "&" : "?"}width=120`}
                                                            alt={li.image.altText ?? li.title}
                                                            className="w-14 h-14 rounded-2xl object-cover bg-white"
                                                            loading="lazy"
                                                        />
                                                    ) : (
                                                        <div className="w-14 h-14 rounded-2xl bg-wheat/50" />
                                                    )}
                                                    <div className="flex-1">
                                                        <p className="text-sm font-semibold text-ink">{li.title}</p>
                                                        <p className="text-xs text-ink/55">
                                                            {li.variantTitle && li.variantTitle !== "Default Title" ? `${li.variantTitle} · ` : ""}
                                                            Qty {li.quantity}
                                                        </p>
                                                    </div>
                                                    <span className="text-sm font-semibold">{formatMoney(li.totalPrice)}</span>
                                                </li>
                                            ))}
                                        </ul>
                                        <div className="space-y-4 text-sm">
                                            {o.shippingAddress?.formatted?.length ? (
                                                <div>
                                                    <p className="text-ink/50 text-[11px] uppercase tracking-[0.15em]">Delivering to</p>
                                                    <p className="mt-1 text-ink/75 leading-relaxed">{o.shippingAddress.formatted.join(", ")}</p>
                                                </div>
                                            ) : null}
                                            <div className="flex justify-between font-semibold border-t border-wheat pt-3">
                                                <span>Total</span>
                                                <span>{formatMoney(o.totalPrice)}</span>
                                            </div>
                                            {o.statusPageUrl && (
                                                <a href={o.statusPageUrl} target="_blank" rel="noreferrer" className={`${btnPrimary} w-full`}>
                                                    Track order <ArrowRight size={14} />
                                                </a>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </li>
                        );
                    })}
                </ul>
            )}
        </Card>
    );
}