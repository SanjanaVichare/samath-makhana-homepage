import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { ArrowRight, LogOut, Package } from "lucide-react";

import PageShell from "@/components/layout/PageShell";
import { useAuth } from "@/context/AuthContext";
import { getOrders } from "@/lib/shopify/customer";

export const Route = createFileRoute("/account")({
  head: () => ({ meta: [{ title: "My Account — PRAM Makhana" }] }),
  component: AccountPage,
});

function AccountPage() {
  const { status, customer, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (status === "unauthenticated") {
      navigate({ to: "/login", search: { redirect: "/account" } });
    }
  }, [status, navigate]);

  const orders = useQuery({
    queryKey: ["customer-orders"],
    queryFn: () => getOrders(20),
    enabled: status === "authenticated",
  });

  if (status !== "authenticated") {
    return (
      <PageShell>
        <div className="py-32 flex justify-center">
          <div className="w-10 h-10 border-4 border-wheat border-t-olive rounded-full animate-spin" />
        </div>
      </PageShell>
    );
  }

  const name = customer?.displayName || [customer?.firstName, customer?.lastName].filter(Boolean).join(" ");

  return (
    <PageShell>
      <section className="px-6 lg:px-10 py-16">
        <div className="mx-auto max-w-5xl">
          <p className="text-[11px] uppercase tracking-[0.3em] text-gold font-semibold">My Account</p>
          <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
            <h1 className="font-display text-4xl lg:text-5xl text-olive">
              {name ? `Hello, ${customer?.firstName || name}` : "Welcome back"}
            </h1>
            <button
              onClick={() => logout()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-olive text-olive text-xs font-semibold uppercase tracking-[0.15em] hover:bg-olive hover:text-cream transition-colors"
            >
              <LogOut size={14} /> Log out
            </button>
          </div>

          <div className="mt-10 grid gap-6 lg:grid-cols-[1fr_2fr]">
            <aside className="bg-white rounded-[28px] p-7 border border-wheat/60 h-fit">
              <h2 className="font-display text-2xl text-olive">Profile</h2>
              <dl className="mt-5 space-y-3 text-sm">
                {name && (
                  <div>
                    <dt className="text-ink/50 text-xs uppercase tracking-[0.15em]">Name</dt>
                    <dd className="font-semibold">{name}</dd>
                  </div>
                )}
                {customer?.email && (
                  <div>
                    <dt className="text-ink/50 text-xs uppercase tracking-[0.15em]">Email</dt>
                    <dd className="font-semibold break-all">{customer.email}</dd>
                  </div>
                )}
                {customer?.phone && (
                  <div>
                    <dt className="text-ink/50 text-xs uppercase tracking-[0.15em]">Phone</dt>
                    <dd className="font-semibold">{customer.phone}</dd>
                  </div>
                )}
              </dl>
            </aside>

            <div className="bg-white rounded-[28px] p-7 border border-wheat/60">
              <h2 className="font-display text-2xl text-olive">Your orders</h2>

              {orders.isLoading && <p className="mt-5 text-sm text-ink/60">Loading orders…</p>}
              {orders.isError && (
                <p className="mt-5 text-sm text-red-600">Couldn't load your orders right now. Please refresh.</p>
              )}
              {orders.data && orders.data.length === 0 && (
                <div className="mt-6 text-center py-8">
                  <Package className="mx-auto text-olive/60" size={32} strokeWidth={1.4} />
                  <p className="mt-3 text-ink/65">No orders yet.</p>
                  <Link
                    to="/shop"
                    className="mt-5 inline-flex items-center gap-2 px-6 py-3 rounded-full bg-olive text-cream text-xs font-semibold uppercase tracking-[0.18em] hover:bg-olive/90"
                  >
                    Start shopping <ArrowRight size={14} />
                  </Link>
                </div>
              )}
              {orders.data && orders.data.length > 0 && (
                <ul className="mt-5 divide-y divide-wheat">
                  {orders.data.map((o) => (
                    <li key={o.id} className="py-4 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-semibold text-olive">Order {o.name}</p>
                        <p className="text-xs text-ink/60">
                          {new Date(o.processedAt).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                          {o.financialStatus ? ` · ${o.financialStatus.toLowerCase().replace(/_/g, " ")}` : ""}
                        </p>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="font-semibold">{o.total}</span>
                        {o.statusPageUrl && (
                          <a
                            href={o.statusPageUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs uppercase tracking-[0.15em] font-semibold text-olive hover:underline"
                          >
                            Track
                          </a>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </section>
    </PageShell>
  );
}
