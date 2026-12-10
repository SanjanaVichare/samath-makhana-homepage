/**
 * Indian PIN code lookup using India Post's free public API
 * (https://api.postalpincode.in). Returns the city/district, the state code
 * Shopify expects, and the local area names for that PIN.
 *
 * If the API is slow or down we return "unavailable" so the customer can
 * still type the city and choose the state themselves.
 */
import { INDIA_STATES } from "@/lib/shopify/indiaStates";

export type PincodeResult =
    | { status: "ok"; city: string; stateCode: string | null; stateName: string; areas: string[] }
    | { status: "invalid" }
    | { status: "unavailable" };

export const isValidPinFormat = (pin: string) => /^[1-9]\d{5}$/.test(pin);

const cache = new Map<string, PincodeResult>();

// India Post spells some states differently from our list.
const STATE_ALIASES: Record<string, string> = {
    chattisgarh: "CG",
    chhattisgarh: "CG",
    pondicherry: "PY",
    puducherry: "PY",
    uttaranchal: "UK",
    uttarakhand: "UK",
    orissa: "OR",
    odisha: "OR",
    delhi: "DL",
    newdelhi: "DL",
    nctofdelhi: "DL",
    andamanandnicobarislands: "AN",
    andamanandnicobar: "AN",
    dadraandnagarhaveli: "DN",
    damananddiu: "DN",
    dadraandnagarhavelianddamananddiu: "DN",
    jammuandkashmir: "JK",
    telangana: "TS",
};

const norm = (s: string) => s.toLowerCase().replace(/&/g, "and").replace(/[^a-z]/g, "");

export function stateCodeFromName(name: string): string | null {
    const n = norm(name);
    if (STATE_ALIASES[n]) return STATE_ALIASES[n];
    return INDIA_STATES.find((s) => norm(s.name) === n)?.code ?? null;
}

type PostOffice = { Name: string; District: string; State: string; DeliveryStatus?: string };

export async function lookupPincode(pin: string, timeoutMs = 6000): Promise<PincodeResult> {
    if (!isValidPinFormat(pin)) return { status: "invalid" };
    const hit = cache.get(pin);
    if (hit) return hit;

    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
        const res = await fetch(`https://api.postalpincode.in/pincode/${pin}`, { signal: ctrl.signal });
        if (!res.ok) return { status: "unavailable" };
        const json = (await res.json()) as { Status: string; PostOffice: PostOffice[] | null }[];
        const entry = json?.[0];

        if (!entry || entry.Status !== "Success" || !entry.PostOffice?.length) {
            // India Post answers "Error" / "404" for PIN codes that don't exist.
            const result: PincodeResult =
                entry && (entry.Status === "Error" || entry.Status === "404") ? { status: "invalid" } : { status: "unavailable" };
            if (result.status === "invalid") cache.set(pin, result);
            return result;
        }

        const offices = entry.PostOffice;
        const first = offices[0];
        // Put delivery post offices first in the area suggestions.
        const areas = [...offices]
            .sort((a, b) => Number(b.DeliveryStatus === "Delivery") - Number(a.DeliveryStatus === "Delivery"))
            .map((o) => o.Name)
            .filter((v, i, arr) => arr.indexOf(v) === i);

        const result: PincodeResult = {
            status: "ok",
            city: first.District,
            stateName: first.State,
            stateCode: stateCodeFromName(first.State),
            areas,
        };
        cache.set(pin, result);
        return result;
    } catch {
        return { status: "unavailable" };
    } finally {
        clearTimeout(timer);
    }
}