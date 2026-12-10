import type { ReactNode } from "react";

import PageShell from "@/components/layout/PageShell";
import { BUSINESS, unfilledPlaceholders } from "@/config/business";

export const LEGAL_LINKS = [
    { href: "/terms", label: "Terms & Conditions" },
    { href: "/privacy-policy", label: "Privacy Policy" },
    { href: "/shipping-policy", label: "Shipping Policy" },
    { href: "/refund-policy", label: "Returns, Refunds & Cancellation" },
    { href: "/grievance", label: "Grievance Redressal" },
    { href: "/legal", label: "Legal Information" },
] as const;

export type Section = { id: string; title: string; body: ReactNode };

/** Shared layout for every legal page: title, date, contents list, sections. */
export default function LegalPage({
    eyebrow = "Legal",
    title,
    intro,
    sections,
}: {
    eyebrow?: string;
    title: string;
    intro?: ReactNode;
    sections: Section[];
}) {
    const missing = import.meta.env.DEV ? unfilledPlaceholders() : [];

    return (
        <PageShell>
            <section className="px-6 lg:px-10 py-12 lg:py-16">
                <div className="mx-auto max-w-6xl">
                    {missing.length > 0 && (
                        <div className="mb-8 rounded-2xl border border-yellow-300 bg-yellow-50 px-5 py-4 text-sm text-yellow-900">
                            <strong>Dev only:</strong> fill these in <code>src/config/business.ts</code> before going live:{" "}
                            {missing.join(", ")}
                        </div>
                    )}

                    <p className="text-[11px] uppercase tracking-[0.3em] text-gold font-semibold">{eyebrow}</p>
                    <h1 className="mt-3 font-display text-4xl lg:text-5xl text-olive">{title}</h1>
                    <p className="mt-3 text-sm text-ink/55">Last updated: {BUSINESS.lastUpdated}</p>

                    <div className="mt-10 grid gap-8 lg:grid-cols-[240px_1fr] items-start">
                        <nav aria-label="On this page" className="lg:sticky lg:top-28 bg-white rounded-[28px] border border-wheat/60 p-5">
                            <p className="text-[11px] uppercase tracking-[0.15em] text-ink/50 font-semibold mb-3">On this page</p>
                            <ol className="space-y-2 text-sm">
                                {sections.map((s, i) => (
                                    <li key={s.id}>
                                        <a href={`#${s.id}`} className="text-ink/70 hover:text-olive">
                                            {i + 1}. {s.title}
                                        </a>
                                    </li>
                                ))}
                            </ol>
                        </nav>

                        <article className="bg-white rounded-[28px] border border-wheat/60 p-6 sm:p-10 min-w-0">
                            {intro && <div className="mb-8 text-ink/80 leading-relaxed space-y-4">{intro}</div>}
                            <div className="space-y-10">
                                {sections.map((s, i) => (
                                    <section key={s.id} id={s.id} className="scroll-mt-28">
                                        <h2 className="font-display text-2xl text-olive">
                                            {i + 1}. {s.title}
                                        </h2>
                                        <div className="mt-4 space-y-4 text-[15px] text-ink/80 leading-relaxed">{s.body}</div>
                                    </section>
                                ))}
                            </div>
                        </article>
                    </div>

                    <div className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-sm">
                        {LEGAL_LINKS.map((l) => (
                            <a key={l.href} href={l.href} className="text-olive font-semibold hover:underline">
                                {l.label}
                            </a>
                        ))}
                    </div>
                </div>
            </section>
        </PageShell>
    );
}

/* Small helpers so page content reads cleanly. */

export function UL({ children }: { children: ReactNode }) {
    return <ul className="list-disc pl-6 space-y-2 marker:text-gold">{children}</ul>;
}

export function A({ href, children }: { href: string; children: ReactNode }) {
    const external = /^(https?:|mailto:|tel:)/.test(href);
    return (
        <a
            href={href}
            className="text-olive font-semibold underline underline-offset-2 hover:text-olive/80"
            {...(external && href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})}
        >
            {children}
        </a>
    );
}

export function InfoTable({ rows }: { rows: [string, ReactNode][] }) {
    return (
        <dl className="rounded-2xl border border-wheat divide-y divide-wheat overflow-hidden">
            {rows.map(([k, v]) => (
                <div key={k} className="grid sm:grid-cols-[200px_1fr] gap-1 sm:gap-4 px-4 py-3 bg-cream/30">
                    <dt className="text-xs uppercase tracking-[0.12em] text-ink/55 font-semibold pt-0.5">{k}</dt>
                    <dd className="text-ink/85 break-words">{v}</dd>
                </div>
            ))}
        </dl>
    );
}

/** Contact block reused across pages. */
export function ContactDetails() {
    const b = BUSINESS;
    return (
        <InfoTable
            rows={[
                ["Business", b.legalName],
                ["Address", b.address],
                ["Email", <A href={`mailto:${b.email}`}>{b.email}</A>],
                ["Phone", <A href={`tel:${b.phone.replace(/\s/g, "")}`}>{b.phone}</A>],
                ["WhatsApp", b.whatsapp],
                ["Hours", b.supportHours],
            ]}
        />
    );
}

/** Compact business disclosure for the site footer (required on display). */
export function FooterDisclosure() {
    const b = BUSINESS;
    return (
        <div className="text-xs text-current/70 leading-relaxed space-y-1">
            <p>
                {b.brand} is a brand of {b.legalName}, {b.address}.
            </p>
            <p>
                FSSAI Lic. No. {b.fssai} · GSTIN {b.gstin}
            </p>
            <p>
                Customer care: {b.email} · {b.phone} · Grievance Officer: {b.grievanceOfficer.name} ({b.grievanceOfficer.email})
            </p>
            <p className="flex flex-wrap gap-x-4 gap-y-1 pt-1">
                {LEGAL_LINKS.map((l) => (
                    <a key={l.href} href={l.href} className="hover:underline">
                        {l.label}
                    </a>
                ))}
            </p>
        </div>
    );
}