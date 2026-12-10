/**
 * ✏️ YOUR BUSINESS DETAILS — fill these in once; every legal page uses them.
 *
 * Anything still in [SQUARE BRACKETS] is a placeholder. While you run the site
 * locally (npm run dev), legal pages show a yellow warning listing any that
 * are left. Replace them all before going live.
 */
export const BUSINESS = {
    /** Brand customers see */
    brand: "PRAM Makhana",
    /** Exact legal name as on your GST certificate, e.g. "PRAM Foods Private Limited" or "Sanjana Vichare (Proprietor), trading as PRAM Foods" */
    legalName: "[LEGAL NAME OF YOUR BUSINESS]",
    /** Principal / registered business address */
    address: "5/246, Kohinoor Compound, Jyotiba Phule Road, Opp. Swastik Jewellers, Naigaon, Dadar (E), Mumbai, Maharashtra – 400014",
    website: "[www.yourdomain.com]",

    /** Customer care */
    email: "hello@pramfoods.in",
    phone: "+91 79000 91250",
    whatsapp: "+91 79000 91250",
    supportHours: "Monday to Saturday, 10 am – 6 pm IST",

    /** Registrations */
    gstin: "27DNLPR6551N1Z2",
    fssai: "[14-digit FSSAI licence / registration number]",

    /** Grievance Officer (required by law; can be the owner) */
    grievanceOfficer: {
        name: "[Full name]",
        designation: "[e.g. Founder / Grievance Officer]",
        email: "[grievance@yourdomain.com]",
        phone: "[+91 XXXXX XXXXX]",
    },

    /** City whose courts handle disputes — usually where the business is registered */
    jurisdictionCity: "Mumbai",

    /* ---------------- Shipping ---------------- */
    shipping: {
        dispatchDays: "1–2 business days",
        deliveryMetro: "2–5 business days",
        deliveryRest: "4–8 business days",
        /** Order value above which shipping is free, or null if you never offer free shipping */
        freeShippingAbove: 499 as number | null,
        /** Set false if you don't offer Cash on Delivery */
        cod: true,
        /** Extra COD fee in ₹, or 0 */
        codFee: 0,
        couriers: "Delhivery, Blue Dart, India Post and other reputed courier partners",
    },

    /* ---------------- Returns ---------------- */
    returns: {
        /** How long after delivery customers have to report a problem */
        reportWithinHours: 48,
        /** Business days to process a refund once approved */
        refundDays: 7,
    },

    /* ---------------- Service providers (privacy policy) ---------------- */
    paymentGateways: "[e.g. Razorpay / Shopify Payments / PhonePe]",
    /** Remove any you don't use */
    analyticsTools: ["Google Analytics", "Meta (Facebook/Instagram) Pixel"],

    /** Date you last checked the site for dark patterns (yearly self-audit, required from 1 Jan 2027) */
    darkPatternAuditDate: "[DATE OF SELF-AUDIT]",

    /** Date these policies were last changed — update whenever you edit them */
    lastUpdated: "11 December 2026",
} as const;

export const money = (n: number) => `₹${n.toLocaleString("en-IN")}`;

/** Every placeholder still left in BUSINESS (used for the dev warning). */
export function unfilledPlaceholders(): string[] {
    const out: string[] = [];
    const walk = (v: unknown, path: string) => {
        if (typeof v === "string" && /\[[^\]]+\]/.test(v)) out.push(path);
        else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) walk(x, path ? `${path}.${k}` : k);
    };
    walk(BUSINESS, "");
    return out;
}