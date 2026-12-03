# Security guide — PRAM Makhana store

This guide matches the `security-hardening` changes. Part A is what the code now does.
Part B is what **you** need to do in Shopify, Cloudflare, GitHub and elsewhere. The code
can't do those parts for you.

---

## Part A — What changed in the code

| # | Problem | Fix |
|---|---------|-----|
| 1 | `.env` files committed to a public repo | `.gitignore` now blocks every `.env*` file. `.env.example` lists the variables with no values in it. |
| 2 | Backend printed the Storefront token, and the login controller printed **customer passwords** (`console.log(req.body)`) | The whole `backend/` folder is removed (see A7). Debug logs are removed from the auth callback. `src/lib/shopify/test.ts` and the duplicate `getcustomer.ts` are deleted. |
| 3 | 20 known vulnerabilities (7 critical) | TanStack Start/Router upgraded to 1.170, zod to v4 and all transitive fixes applied. `npm audit` now finds **0**. `.github/dependabot.yml` opens PRs for future fixes. `bun.lock` is updated too. |
| 4 | "Checkout" went to /contact, and prices came from the browser | `src/lib/shopify/checkout.ts` sends only **variant IDs + quantities** to Shopify (`cartCreate`) and redirects to Shopify's hosted checkout. Shopify decides the price, and card details never touch this site. The cart also caps quantities at 50 and drops tampered items from `localStorage`. |
| 5 | Access, ID **and refresh** tokens in `sessionStorage`. Logout left the refresh token behind | The refresh token is no longer stored at all. Tokens expire (default 1 h if Shopify doesn't say). A 401 or an expired token clears the session. `logout()` now clears everything and ends the Shopify session using the discovered `end_session_endpoint`. |
| 6 | No security headers | `src/lib/security-headers.ts` adds CSP, HSTS, nosniff, Referrer-Policy, Permissions-Policy and clickjacking protection (`frame-ancestors`) to every page in production builds. |
| 7 | Half-built Express backend | It was unused (the site logs in through Shopify's hosted login) and it logged passwords, so it's removed. If you ever need it back: `git checkout b592857 -- backend` (that commit has no `.env` in it). **Never** bring back the `console.log(req.body)` lines. |
| 8 | Contact and newsletter forms did nothing | New `POST /api/contact` endpoint (`src/routes/api.contact.ts`) that: checks the request comes from your own site, limits size to 10 KB, validates on the server with zod, rate-limits to 5 requests per 10 min per IP, uses a honeypot field, verifies Cloudflare Turnstile, and sends a **plain-text** email through Resend. |
| 9 | Sensitive data in logs | Token responses and request bodies are no longer logged. |

**Note on the CSP:** if you add a new outside service (Google Analytics, Meta Pixel,
Razorpay widget, YouTube embed…), add its domain to `src/lib/security-headers.ts`.
Otherwise the browser will block it. Open DevTools → Console on the live site and look
for "Refused to load…" messages.

---

## Part B — Things you need to do (in order)

### 1. Rotate the Storefront token  ⚠️ do this first
Deleting `.env` doesn't remove it from git history. Anyone can still see it in the old
commits. (Don't rewrite git history: Lovable warns this breaks your project history.)
Replace the token instead:

1. Shopify admin → **Settings → Apps and sales channels → Develop apps** (or the
   **Headless** channel, whichever created the token) → your app → **Storefront API**.
2. Create a new public access token and revoke the old one.
3. While you're there, make sure the token only has the access it needs: reading
   products and creating carts/checkouts. Turn off anything about customers,
   orders or inventory.
4. Put the new token in Lovable / Cloudflare as `VITE_SHOPIFY_STOREFRONT_PUBLIC_TOKEN`.
5. The Customer Account **client ID** is public by design and doesn't need rotating.

Also on GitHub → repo **Settings → Code security**: turn on **Secret scanning** and
**Push protection**. Then GitHub blocks any future push that contains a key. Think
about making the repo private.

### 2. Set environment variables in production
Use `.env.example` as the checklist. `VITE_*` values end up in the browser, so only
public values go there. Secrets (`TURNSTILE_SECRET_KEY`, `RESEND_API_KEY`) go in
**Cloudflare dashboard → Workers & Pages → your worker → Settings → Variables and
Secrets**, set as type *Secret*. Never put them in a `VITE_` variable.

### 3. Make checkout work
For each product in `src/data/products.ts`, do **one** of these:
- **Easy:** in Shopify, make the product **handle** match the product's `id` (e.g.
  `tangi-tomato-makhana`) and name its variants by weight (`50g`, `90g`, `100g`).
  Checkout finds them automatically. **Or**
- **Most reliable:** add `shopifyVariantId: "gid://shopify/ProductVariant/…"` to each
  size. (Shopify admin → product → variant → the number in the URL.)

Then, in Shopify:
- **Settings → Payments**: activate a payment provider (Shopify Payments, Razorpay,
  PayU…). The cart says "COD available", so also enable **Cash on Delivery** under
  manual payment methods.
- **Settings → Checkout**: require a phone number, and turn on address autocomplete.
- Place a test order end-to-end before launch.

### 4. Customer accounts (login)
Shopify admin → **Settings → Customer accounts** → Headless / Customer Account API
client:
- **Callback URI:** only `https://<your-domain>/auth/callback`. Remove any
  `localhost` or old preview URLs once you go live.
- **JavaScript origin:** only `https://<your-domain>`.
- **Logout URI:** `https://<your-domain>`.

### 5. Turn on bot protection + email for the forms
1. **Cloudflare Turnstile** (free): Cloudflare dashboard → Turnstile → Add widget →
   your domain. Put the *site key* in `VITE_TURNSTILE_SITE_KEY` and the *secret key* in
   `TURNSTILE_SECRET_KEY`. Until both are set, forms work without the bot check.
2. **Resend** (free tier is enough): sign up, verify your domain (add the DNS records
   it shows you), create an API key. Set `RESEND_API_KEY`, `CONTACT_TO_EMAIL` and
   `CONTACT_FROM_EMAIL` (must use the verified domain).
3. **Cloudflare rate-limit rule** (stronger than the in-code limit): Security → WAF →
   Rate limiting rules → *If URI path equals `/api/contact`* → *10 requests per 1 minute
   per IP* → *Block*.

Newsletter sign-ups are emailed to you for now. Later, connect a mailing tool (Shopify
Email, Klaviyo, Mailchimp) so people can unsubscribe with one click.

### 6. Turn on 2-step login everywhere
Shopify (all staff), GitHub, Cloudflare, Lovable, Resend, your domain registrar and
your email. Give Shopify staff only the permissions they need (Settings → Users).

### 7. Error monitoring (optional but recommended)
Add Sentry (free tier) so you hear about checkout or login failures. Turn on its
"scrub sensitive data" option so emails and tokens aren't stored.

### 8. Legal pages (India)
- **Privacy policy:** what you collect (name, email, phone, address), why, who you share
  it with (Shopify, courier, Resend), how long you keep it, and a grievance contact.
  India's DPDP Rules were notified on 13 Nov 2025, and most obligations apply from
  **May 2027**. Get the consent wording right now so you don't redo it later.
- **Terms of service, refund/return policy, shipping policy:** Shopify can generate
  starting drafts under Settings → Policies. Link all of them in the footer.
- **Newsletter consent:** the sign-up text should say what they'll get and that they
  can unsubscribe.
- **FSSAI licence:** the footer shows `12345678901234`, which looks like a placeholder.
  Food sellers online must show their real FSSAI licence number.

### 9. Before launch checklist
- [ ] New Storefront token in place, old one revoked
- [ ] Secret scanning + push protection on
- [ ] All production variables set (Part B §2)
- [ ] Test order placed and refunded
- [ ] Login → account → logout tested on the live domain
- [ ] Contact form + newsletter deliver email, Turnstile shows
- [ ] https://securityheaders.com gives an A for your domain
- [ ] DevTools console on the live site shows no "Refused to load" errors
- [ ] Privacy, terms, refund and shipping pages linked in footer
- [ ] Real FSSAI number in footer
- [ ] 2-step login on all accounts

---

## Next step: server-side sessions (optional upgrade)

Today the customer's short-lived access token is kept in the browser tab. This is the
pattern Shopify supports for "public" clients, and the CSP makes script injection much
harder. For the strongest setup, move the login code exchange to a server route
(e.g. `src/routes/api.auth.callback.ts`) and use a Shopify **confidential** client
with a client secret. Store the tokens in an encrypted `HttpOnly; Secure; SameSite=Lax`
cookie, and have the account pages call your own `/api/customer` route instead of
Shopify directly. Then no script running in the page can ever read a token. Do this
before you add features like saved addresses or one-click reorder.
