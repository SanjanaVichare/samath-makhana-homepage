export type FormResult =
  | { ok: true }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

/** Posts the contact or newsletter form to /api/contact. */
export async function submitForm(
  payload:
    | { type: "contact"; name: string; email: string; subject: string; message: string }
    | { type: "newsletter"; email: string },
  extras: { turnstileToken?: string; website?: string },
): Promise<FormResult> {
  try {
    const res = await fetch("/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...payload, ...extras }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      error?: string;
      fieldErrors?: Record<string, string>;
    };
    if (res.ok) return { ok: true };
    return {
      ok: false,
      error: data.error ?? "Something went wrong. Please try again.",
      fieldErrors: data.fieldErrors,
    };
  } catch {
    return { ok: false, error: "Network error. Please check your connection and try again." };
  }
}
