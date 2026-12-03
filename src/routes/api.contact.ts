// POST /api/contact — receives the Contact form and the footer Newsletter form.
//
// Protections:
// 1. Only accepts JSON from this site (Origin check) and small bodies (≤ 10 KB).
// 2. Validates every field on the server with zod (browser checks can be bypassed).
// 3. Rate-limits each IP (best-effort, per server instance — also add the
//    Cloudflare rate-limiting rule described in SECURITY.md).
// 4. Verifies a Cloudflare Turnstile token so bots can't spam the inbox.
// 5. Sends a plain-text email (no HTML), so nothing a visitor types can inject
//    links, scripts or extra email headers.

import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

const MAX_BODY_BYTES = 10_000;
const RATE_LIMIT = { windowMs: 10 * 60 * 1000, max: 5 };

const singleLine = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => v.replace(/[\r\n\t]+/g, " "));

const ContactSchema = z.object({
  type: z.literal("contact"),
  name: singleLine(100).pipe(z.string().min(1, "Please enter your name")),
  email: z.string().trim().max(254).pipe(z.email("Valid email required")),
  subject: singleLine(150).optional().default(""),
  message: z.string().trim().min(1, "Tell us how we can help").max(5000),
  turnstileToken: z.string().max(4096).optional(),
  // Honeypot: hidden field real visitors never fill in
  website: z.string().max(500).optional(),
});

const NewsletterSchema = z.object({
  type: z.literal("newsletter"),
  email: z.string().trim().max(254).pipe(z.email("Valid email required")),
  turnstileToken: z.string().max(4096).optional(),
  website: z.string().max(500).optional(),
});

const BodySchema = z.discriminatedUnion("type", [ContactSchema, NewsletterSchema]);

// ---------------------------------------------------------------------------

function env(name: string): string | undefined {
  const fromProcess = typeof process !== "undefined" ? process.env?.[name] : undefined;
  const fromWorker = (globalThis as { __env__?: Record<string, unknown> }).__env__?.[name];
  const value = fromProcess ?? fromWorker;
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

const hits = new Map<string, number[]>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < RATE_LIMIT.windowMs);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear(); // keep memory bounded
  return recent.length > RATE_LIMIT.max;
}

function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch {
    return false;
  }
}

async function verifyTurnstile(token: string | undefined, ip: string): Promise<boolean> {
  const secret = env("TURNSTILE_SECRET_KEY");
  if (!secret) return true; // Not configured yet — see SECURITY.md
  if (!token) return false;

  const form = new FormData();
  form.append("secret", secret);
  form.append("response", token);
  if (ip !== "unknown") form.append("remoteip", ip);

  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: form,
    });
    const data = (await res.json()) as { success?: boolean };
    return data.success === true;
  } catch {
    return false;
  }
}

async function sendEmail(subject: string, text: string, replyTo: string): Promise<boolean> {
  const apiKey = env("RESEND_API_KEY");
  const to = env("CONTACT_TO_EMAIL");
  const from = env("CONTACT_FROM_EMAIL");
  if (!apiKey || !to || !from) {
    console.error(
      "Contact form email is not configured (RESEND_API_KEY / CONTACT_TO_EMAIL / CONTACT_FROM_EMAIL).",
    );
    return false;
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to: [to], reply_to: replyTo, subject, text }),
  });
  if (!res.ok) console.error("Email provider returned", res.status);
  return res.ok;
}

// ---------------------------------------------------------------------------

export const Route = createFileRoute("/api/contact")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (!sameOrigin(request)) return json(403, { error: "Forbidden" });

        if (!(request.headers.get("content-type") ?? "").includes("application/json")) {
          return json(415, { error: "Unsupported content type" });
        }

        const raw = await request.text();
        if (raw.length > MAX_BODY_BYTES) return json(413, { error: "Message is too long" });

        const ip =
          request.headers.get("cf-connecting-ip") ??
          request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
          "unknown";

        if (rateLimited(ip)) {
          return json(429, { error: "Too many requests. Please try again in a few minutes." });
        }

        let parsed: z.infer<typeof BodySchema>;
        try {
          const result = BodySchema.safeParse(JSON.parse(raw));
          if (!result.success) {
            const fieldErrors: Record<string, string> = {};
            for (const issue of result.error.issues) {
              const key = String(issue.path[0] ?? "form");
              fieldErrors[key] ??= issue.message;
            }
            return json(400, { error: "Please check the form", fieldErrors });
          }
          parsed = result.data;
        } catch {
          return json(400, { error: "Invalid request" });
        }

        // Honeypot filled in → pretend success so bots don't learn anything
        if (parsed.website) return json(200, { ok: true });

        if (!(await verifyTurnstile(parsed.turnstileToken, ip))) {
          return json(400, { error: "Bot check failed. Please refresh and try again." });
        }

        const sent =
          parsed.type === "contact"
            ? await sendEmail(
                `Website enquiry: ${parsed.subject || "(no subject)"}`,
                `Name: ${parsed.name}\nEmail: ${parsed.email}\nSubject: ${parsed.subject}\n\n${parsed.message}`,
                parsed.email,
              )
            : await sendEmail(
                "New newsletter subscriber",
                `New newsletter sign-up: ${parsed.email}\n\nAdd them to your mailing list (they asked to subscribe).`,
                parsed.email,
              );

        if (!sent) {
          return json(502, { error: "We couldn't send that right now. Please email us directly." });
        }
        return json(200, { ok: true });
      },
    },
  },
});
