import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";
import {
  ArrowRight,
  HelpCircle,
  LayoutGrid,
  LogOut,
  MapPin,
  Package,
  UserRound,
} from "lucide-react";

import PageShell from "@/components/layout/PageShell";
import { useAuth } from "@/context/AuthContext";
import { getOrdersDetailed, getProfile, formatDate, formatMoney } from "@/lib/shopify/account";
import { stateName } from "@/lib/shopify/indiaStates";
import ProfileSection from "@/components/account/ProfileSection";
import AddressBook from "@/components/account/AddressBook";
import OrdersSection, { orderStatus } from "@/components/account/OrdersSection";
import { Card, Notice, Pill, Spinner, btnOutline } from "@/components/account/ui";

export const Route = createFileRoute("/account")({
  head: () => ({ meta: [{ title: "My Account — PRAM Makhana" }] }),
  component: AccountPage,
});

type Tab = "overview" | "orders" | "profile" | "addresses";

const TABS: { id: Tab; label: string; icon: typeof LayoutGrid }[] = [
  { id: "overview", label: "Overview", icon: LayoutGrid },
  { id: "orders", label: "Orders", icon: Package },
  { id: "profile", label: "Profile", icon: UserRound },
  { id: "addresses", label: "Addresses", icon: MapPin },
];

function AccountPage() {
  const { status, customer, logout } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>(() => {
    if (typeof window === "undefined") return "overview";
    const h = window.location.hash.replace("#", "") as Tab;
    return TABS.some((t) => t.id === h) ? h : "overview";
  });

  // Keep the tab in the URL hash so refresh / back keeps your place.
  const goTo = (t: Tab) => {
    setTab(t);
    if (typeof window !== "undefined") history.replaceState(null, "", `#${t}`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  useEffect(() => {
    if (status === "unauthenticated") {
      navigate({ to: "/login", search: { redirect: "/account" } });
    }
  }, [status, navigate]);

  const authed = status === "authenticated";

  const profile = useQuery({
    queryKey: ["account-profile"],
    queryFn: getProfile,
    enabled: authed,
  });

  const orders = useQuery({
    queryKey: ["customer-orders-detailed"],
    queryFn: () => getOrdersDetailed(30),
    enabled: authed,
  });

  if (!authed) {
    return (
      <PageShell>
        <div className="py-32 flex justify-center">
          <Spinner className="w-10 h-10" />
        </div>
      </PageShell>
    );
  }

  const p = profile.data;
  const firstName = p?.firstName || customer?.firstName || "";

  return (
    <PageShell>
      <section className="px-6 lg:px-10 py-12 lg:py-16">
        <div className="mx-auto max-w-6xl">
          {/* Header */}
          <p className="text-[11px] uppercase tracking-[0.3em] text-gold font-semibold">My Account</p>
          <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
            <h1 className="font-display text-4xl lg:text-5xl text-olive">
              {firstName ? `Hello, ${firstName}` : "Welcome back"}
            </h1>
            <button onClick={() => logout()} className={`${btnOutline} lg:hidden`}>
              <LogOut size={14} /> Log out
            </button>
          </div>

          <div className="mt-10 grid gap-6 lg:grid-cols-[240px_1fr] items-start">
            {/* Navigation: horizontal pills on mobile, sidebar on desktop */}
            <nav aria-label="Account sections" className="lg:sticky lg:top-28">
              <ul className="flex lg:flex-col gap-2 overflow-x-auto -mx-6 px-6 lg:mx-0 lg:px-0 pb-1 lg:bg-white lg:rounded-[28px] lg:p-3 lg:border lg:border-wheat/60">
                {TABS.map(({ id, label, icon: Icon }) => {
                  const active = tab === id;
                  return (
                    <li key={id} className="shrink-0">
                      <button
                        onClick={() => goTo(id)}
                        aria-current={active ? "page" : undefined}
                        className={`w-full flex items-center gap-3 px-4 py-2.5 lg:py-3 rounded-full lg:rounded-2xl text-sm font-semibold transition-colors ${active
                            ? "bg-olive text-cream"
                            : "bg-white lg:bg-transparent border border-wheat lg:border-0 text-ink/70 hover:text-olive hover:bg-cream/60"
                          }`}
                      >
                        <Icon size={16} />
                        {label}
                      </button>
                    </li>
                  );
                })}
                <li className="hidden lg:block border-t border-wheat mt-2 pt-2">
                  <a
                    href="/contact"
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-semibold text-ink/70 hover:text-olive hover:bg-cream/60"
                  >
                    <HelpCircle size={16} /> Help & support
                  </a>
                </li>
                <li className="hidden lg:block">
                  <button
                    onClick={() => logout()}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-semibold text-ink/70 hover:text-red-600 hover:bg-red-50"
                  >
                    <LogOut size={16} /> Log out
                  </button>
                </li>
              </ul>
            </nav>

            {/* Content */}
            <div className="min-w-0">
              {tab === "orders" ? (
                <OrdersSection orders={orders.data} isLoading={orders.isLoading} isError={orders.isError} />
              ) : profile.isLoading ? (
                <div className="py-20 flex justify-center">
                  <Spinner />
                </div>
              ) : profile.isError || !p ? (
                <Notice tone="error">Couldn't load your account details right now. Please refresh the page.</Notice>
              ) : tab === "profile" ? (
                <ProfileSection profile={p} />
              ) : tab === "addresses" ? (
                <AddressBook profile={p} />
              ) : (
                <Overview profile={p} orders={orders.data} ordersLoading={orders.isLoading} goTo={goTo} />
              )}
            </div>
          </div>
        </div>
      </section>
    </PageShell>
  );
}

/* ------------------------------------------------------------------------- */

function Overview({
  profile,
  orders,
  ordersLoading,
  goTo,
}: {
  profile: NonNullable<Awaited<ReturnType<typeof getProfile>>>;
  orders?: Awaited<ReturnType<typeof getOrdersDetailed>>;
  ordersLoading: boolean;
  goTo: (t: Tab) => void;
}) {
  const latest = orders?.[0];
  const defaultAddress = profile.addresses.find((a) => a.id === profile.defaultAddressId) ?? profile.addresses[0];

  const missing = [
    !profile.lastName && "last name",
    !profile.dob && "date of birth",
    !profile.gender && "gender",
    !profile.whatsapp && "WhatsApp number",
    profile.addresses.length === 0 && "a delivery address",
  ].filter(Boolean) as string[];
  const completeness = Math.round(((7 - missing.length) / 7) * 100);

  return (
    <div className="space-y-6">
      {missing.length > 0 && (
        <div className="rounded-[28px] bg-olive text-cream p-6 sm:p-7 flex flex-wrap items-center justify-between gap-5">
          <div className="flex-1 min-w-[220px]">
            <p className="font-display text-2xl">Complete your profile</p>
            <p className="mt-1 text-sm text-cream/75">
              Add your {missing.join(", ").replace(/, ([^,]*)$/, " and $1")} for faster checkout and birthday surprises.
            </p>
            <div className="mt-4 h-1.5 rounded-full bg-cream/20 overflow-hidden max-w-xs">
              <div className="h-full bg-gold rounded-full" style={{ width: `${completeness}%` }} />
            </div>
          </div>
          <button
            onClick={() => goTo(missing.includes("a delivery address") && missing.length === 1 ? "addresses" : "profile")}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-cream text-olive text-xs font-semibold uppercase tracking-[0.18em] hover:bg-white"
          >
            Finish now <ArrowRight size={14} />
          </button>
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <Tile
          title="Latest order"
          onClick={() => goTo("orders")}
          cta={orders?.length ? `View all ${orders.length} orders` : "View orders"}
        >
          {ordersLoading ? (
            <p className="text-sm text-ink/60">Loading…</p>
          ) : latest ? (
            <div>
              <div className="flex items-center justify-between gap-3">
                <p className="font-semibold text-olive">Order {latest.name}</p>
                <Pill tone={orderStatus(latest).tone}>{orderStatus(latest).label}</Pill>
              </div>
              <p className="mt-1 text-sm text-ink/60">
                {formatDate(latest.processedAt)} · {formatMoney(latest.totalPrice)}
              </p>
              <p className="mt-2 text-sm text-ink/75 line-clamp-2">
                {latest.lineItems.map((li) => `${li.title} × ${li.quantity}`).join(", ")}
              </p>
            </div>
          ) : (
            <p className="text-sm text-ink/60">
              No orders yet.{" "}
              <Link to="/shop" className="text-olive font-semibold hover:underline">
                Start shopping
              </Link>
            </p>
          )}
        </Tile>

        <Tile title="Default address" onClick={() => goTo("addresses")} cta="Manage addresses">
          {defaultAddress ? (
            <address className="not-italic text-sm text-ink/75 leading-relaxed">
              <span className="block font-semibold text-ink">
                {[defaultAddress.firstName, defaultAddress.lastName].filter(Boolean).join(" ")}
              </span>
              <span className="block">{defaultAddress.address1}</span>
              <span className="block">
                {[defaultAddress.city, stateName(defaultAddress.zoneCode), defaultAddress.zip].filter(Boolean).join(", ")}
              </span>
            </address>
          ) : (
            <p className="text-sm text-ink/60">No saved address yet.</p>
          )}
        </Tile>

        <Tile title="Profile" onClick={() => goTo("profile")} cta="Edit profile">
          <p className="text-sm font-semibold text-ink">
            {[profile.firstName, profile.lastName].filter(Boolean).join(" ") || "—"}
          </p>
          <p className="text-sm text-ink/60 break-all">{profile.email}</p>
          {profile.phone && <p className="text-sm text-ink/60">{profile.phone}</p>}
        </Tile>

        <Tile title="Need help?" href="/contact" cta="Contact us">
          <p className="text-sm text-ink/70">
            Questions about an order, a return, or bulk gifting? Our team usually replies within a day.
          </p>
        </Tile>
      </div>
    </div>
  );
}

function Tile({
  title,
  cta,
  onClick,
  href,
  children,
}: {
  title: string;
  cta: string;
  onClick?: () => void;
  href?: string;
  children: ReactNode;
}) {
  const ctaCls =
    "mt-5 inline-flex items-center gap-2 text-xs uppercase tracking-[0.15em] font-semibold text-olive hover:underline";
  return (
    <Card className="flex flex-col">
      <p className="text-ink/50 text-[11px] uppercase tracking-[0.15em] font-semibold mb-3">{title}</p>
      <div className="flex-1">{children}</div>
      {href ? (
        <a href={href} className={ctaCls}>
          {cta} <ArrowRight size={13} />
        </a>
      ) : (
        <button onClick={onClick} className={`${ctaCls} self-start`}>
          {cta} <ArrowRight size={13} />
        </button>
      )}
    </Card>
  );
}