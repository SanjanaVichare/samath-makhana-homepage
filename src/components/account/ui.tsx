import type { ReactNode } from "react";

export const inputCls =
    "w-full rounded-2xl border border-wheat bg-cream/40 px-4 py-3 text-sm text-ink " +
    "placeholder:text-ink/35 focus:outline-none focus:border-olive focus:ring-2 focus:ring-olive/15 " +
    "disabled:opacity-60 disabled:cursor-not-allowed";

export const btnPrimary =
    "inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-olive text-cream " +
    "text-xs font-semibold uppercase tracking-[0.18em] hover:bg-olive/90 transition-colors " +
    "disabled:opacity-50 disabled:cursor-not-allowed";

export const btnOutline =
    "inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full border border-olive text-olive " +
    "text-xs font-semibold uppercase tracking-[0.15em] hover:bg-olive hover:text-cream transition-colors " +
    "disabled:opacity-50 disabled:cursor-not-allowed";

export const btnText =
    "text-xs uppercase tracking-[0.15em] font-semibold text-olive hover:underline disabled:opacity-50";

export function Card({
    title,
    subtitle,
    action,
    children,
    className = "",
}: {
    title?: string;
    subtitle?: string;
    action?: ReactNode;
    children: ReactNode;
    className?: string;
}) {
    return (
        <div className={`bg-white rounded-[28px] p-6 sm:p-7 border border-wheat/60 ${className}`}>
            {(title || action) && (
                <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
                    <div>
                        {title && <h2 className="font-display text-2xl text-olive">{title}</h2>}
                        {subtitle && <p className="mt-1 text-sm text-ink/60">{subtitle}</p>}
                    </div>
                    {action}
                </div>
            )}
            {children}
        </div>
    );
}

export function Field({
    label,
    htmlFor,
    hint,
    error,
    children,
    className = "",
}: {
    label: string;
    htmlFor?: string;
    hint?: string;
    error?: string;
    children: ReactNode;
    className?: string;
}) {
    return (
        <div className={className}>
            <label
                htmlFor={htmlFor}
                className="block text-ink/55 text-[11px] uppercase tracking-[0.15em] font-semibold mb-2"
            >
                {label}
            </label>
            {children}
            {error ? (
                <p className="mt-1.5 text-xs text-red-600">{error}</p>
            ) : hint ? (
                <p className="mt-1.5 text-xs text-ink/50">{hint}</p>
            ) : null}
        </div>
    );
}

export function Notice({ tone, children }: { tone: "success" | "error" | "info"; children: ReactNode }) {
    const styles = {
        success: "bg-olive/10 text-olive border-olive/20",
        error: "bg-red-50 text-red-700 border-red-200",
        info: "bg-wheat/30 text-ink/75 border-wheat",
    }[tone];
    return (
        <div role={tone === "error" ? "alert" : "status"} className={`rounded-2xl border px-4 py-3 text-sm ${styles}`}>
            {children}
        </div>
    );
}

export function Spinner({ className = "" }: { className?: string }) {
    return (
        <div
            className={`w-8 h-8 border-4 border-wheat border-t-olive rounded-full animate-spin ${className}`}
            aria-label="Loading"
        />
    );
}

export function Pill({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "good" | "warn" | "bad" }) {
    const styles = {
        neutral: "bg-wheat/40 text-ink/70",
        good: "bg-olive/12 text-olive",
        warn: "bg-gold/15 text-ink/80",
        bad: "bg-red-50 text-red-700",
    }[tone];
    return (
        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase tracking-[0.12em] ${styles}`}>
            {children}
        </span>
    );
}