import { Link } from "@tanstack/react-router";
import {
  Instagram,
  Facebook,
  Twitter,
  Mail,
  Leaf,
  ShieldCheck,
  Wheat,
  Flag,
  BadgeCheck,
} from "lucide-react";
import { useState } from "react";
import Turnstile, { turnstileEnabled } from "@/components/Turnstile";
import { submitForm } from "@/lib/forms";

const TRUST = [
  { Icon: BadgeCheck, label: "FSSAI Certified" },
  { Icon: ShieldCheck, label: "ISO 22000" },
  { Icon: Wheat, label: "Gluten Free" },
  { Icon: Leaf, label: "100% Vegetarian" },
  { Icon: Flag, label: "Made in India" },
];

export default function Footer() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "ok" | "err" | "sending">("idle");
  const [errorMsg, setErrorMsg] = useState("Please enter a valid email.");
  const [turnstileToken, setTurnstileToken] = useState<string | undefined>();
  const [turnstileReset, setTurnstileReset] = useState(0);
  const [honeypot, setHoneypot] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (status === "sending") return;

    const ok = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email);

    if (!ok) {
      setErrorMsg("Please enter a valid email.");
      return setStatus("err");
    }

    if (turnstileEnabled && !turnstileToken) {
      setErrorMsg("Please complete the bot check.");
      return setStatus("err");
    }

    setStatus("sending");
    const result = await submitForm(
      { type: "newsletter", email },
      { turnstileToken, website: honeypot },
    );
    setTurnstileReset((n) => n + 1);

    if (!result.ok) {
      setErrorMsg(result.fieldErrors?.email ?? result.error);
      return setStatus("err");
    }

    setStatus("ok");
    setEmail("");

    setTimeout(() => setStatus("idle"), 3500);
  };

  return (
    <footer className="bg-[#122300] text-[#F7F4D5] pt-8 pb-8 px-6 lg:px-10">

      {/* =================================================
          TOP INFO STRIP
      ================================================== */}
      <div className="border-y border-[#F7F4D5]/10 bg-[#122300]">
        <div className="mx-auto max-w-7xl px-4 py-4">

          <div
            className="
              flex
              flex-wrap
              items-center
              justify-center
              gap-x-10
              gap-y-2
              text-[12px]
              font-bold
              uppercase
              tracking-[0.22em]
              text-[#F7F4D5]
            "
          >

            {/* =================================================
                VEGETARIAN
            ================================================= */}
            <div className="flex items-center gap-2.5">
              <span>100% Vegetarian</span>

              {/* Vegetarian Logo */}
              <svg
                width="25"
                height="25"
                viewBox="0 0 28 28"
                className="shrink-0"
                aria-label="Vegetarian"
                role="img"
              >
                {/* Outer rounded square */}
                <rect
                  x="1.5"
                  y="1.5"
                  width="25"
                  height="25"
                  rx="5"
                  fill="#FFFFFF"
                  stroke="#138808"
                  strokeWidth="2"
                />

                {/* Green circle */}
                <circle
                  cx="14"
                  cy="11"
                  r="5.5"
                  fill="#138808"
                />

                {/* VEG text */}
                <text
                  x="14"
                  y="22"
                  textAnchor="middle"
                  fill="#138808"
                  fontSize="5.5"
                  fontWeight="700"
                  fontFamily="Arial, sans-serif"
                >
                  VEG
                </text>
              </svg>
            </div>

            {/* Separator */}
            <span className="text-[#F7F4D5]">·</span>

            {/* =================================================
                MADE IN INDIA
            ================================================= */}
            <div className="flex items-center gap-2">
              <span>Made in India</span>

              {/* India Flag */}
              <svg
                width="22"
                height="15"
                viewBox="0 0 22 15"
                className="inline-block shrink-0"
                aria-label="India flag"
                role="img"
              >
                {/* Saffron */}
                <rect
                  width="22"
                  height="5"
                  fill="#FF9933"
                />

                {/* White */}
                <rect
                  y="5"
                  width="22"
                  height="5"
                  fill="#FFFFFF"
                />

                {/* Green */}
                <rect
                  y="10"
                  width="22"
                  height="5"
                  fill="#138808"
                />

                {/* Ashoka Chakra */}
                <circle
                  cx="11"
                  cy="7.5"
                  r="2"
                  fill="none"
                  stroke="#000080"
                  strokeWidth="0.5"
                />

                <circle
                  cx="11"
                  cy="7.5"
                  r="0.35"
                  fill="#000080"
                />

                <g
                  stroke="#000080"
                  strokeWidth="0.25"
                >
                  <line
                    x1="11"
                    y1="5.5"
                    x2="11"
                    y2="9.5"
                  />

                  <line
                    x1="9"
                    y1="7.5"
                    x2="13"
                    y2="7.5"
                  />

                  <line
                    x1="9.6"
                    y1="6.1"
                    x2="12.4"
                    y2="8.9"
                  />

                  <line
                    x1="12.4"
                    y1="6.1"
                    x2="9.6"
                    y2="8.9"
                  />
                </g>
              </svg>
            </div>

            {/* Separator */}
            <span className="text-[#F7F4D5]">·</span>

            {/* =================================================
                CRAFTED WITH CARE
            ================================================= */}
            <div className="flex items-center gap-2">
              <span>
                Crafted with care
              </span>

              <span className="text-[16px] leading-none">
                🌿
              </span>
            </div>

          </div>
        </div>
      </div>


      {/* =================================================
          MAIN FOOTER
      ================================================= */}
      <div className="mx-auto max-w-7xl pt-14 grid gap-12 md:grid-cols-2 lg:grid-cols-4">

        {/* =================================================
            BRAND
        ================================================= */}
        <div>

          <h3 className="font-display text-[#F7F4D5] text-2xl font-semibold">
            PRAM FOODS
          </h3>

          <p className="mt-4 text-[#F7F4D5] text-sm leading-relaxed">
            5/246, Kohinoor Compound, Jyotiba Phule Road, Opp. Swastik Jewellers,
            Naigaon, Dadar(E), Mumbai - 400014.
          </p>

          <div className="mt-6 flex gap-3">

            {[
              { Icon: Instagram, label: "Instagram" },
              { Icon: Facebook, label: "Facebook" },
              { Icon: Twitter, label: "Twitter" },
            ].map(({ Icon, label }) => (

              <a
                key={label}
                href="#"
                aria-label={label}
                className="
                  inline-flex
                  h-9
                  w-9
                  items-center
                  justify-center
                  rounded-full
                  border
                  border-[#F7F4D5]/20
                  text-[#F7F4D5]
                  hover:bg-[#F7F4D5]
                  hover:text-[#122300]
                  transition-colors
                "
              >
                <Icon size={16} />
              </a>

            ))}

          </div>
        </div>


        {/* =================================================
            QUICK LINKS
        ================================================= */}
        <div>

          <h4
            className="
              text-[11px]
              uppercase
              tracking-[0.25em]
              font-bold
              text-[#F7F4D5]
            "
          >
            Quick Links
          </h4>

          <ul className="mt-5 space-y-3 text-sm text-[#F7F4D5]">

            <li>
              <Link
                to="/shop"
                className="hover:text-[#F7F4D5] transition-colors"
              >
                Shop All
              </Link>
            </li>

            <li>
              <Link
                to="/about"
                className="hover:text-[#F7F4D5] transition-colors"
              >
                Our Story
              </Link>
            </li>

            <li>
              <Link
                to="/blog"
                className="hover:text-[#F7F4D5] transition-colors"
              >
                Blog
              </Link>
            </li>

            <li>
              <Link
                to="/contact"
                className="hover:text-[#F7F4D5] transition-colors"
              >
                Contact
              </Link>
            </li>

            <li>
              <Link
                to="/cart"
                className="hover:text-[#F7F4D5] transition-colors"
              >
                Cart
              </Link>
            </li>

          </ul>
        </div>


        {/* =================================================
            SUPPORT
        ================================================= */}
        <div>

          <h4
            className="
              text-[11px]
              uppercase
              tracking-[0.25em]
              font-bold
              text-[#F7F4D5]
            "
          >
            Support
          </h4>

          <ul className="mt-5 space-y-3 text-sm text-[#F7F4D5]">

            <li>
              <a
                href="mailto:hello@PRAMmakhana.in"
                className="hover:text-[#F7F4D5] transition-colors"
              >
                hello@pramfoods.in
              </a>
            </li>

            <li>
              +91 79000 91250
            </li>

            <li>
              <Link
                to="/contact"
                className="hover:text-[#F7F4D5] transition-colors"
              >
                Shipping & Returns
              </Link>
            </li>

            <li>
              <Link
                to="/contact"
                className="hover:text-[#F7F4D5] transition-colors"
              >
                FAQs
              </Link>
            </li>

            <li>
              <a
                href="#"
                className="hover:text-[#F7F4D5] transition-colors"
              >
                Privacy Policy
              </a>
            </li>

            <li>
              <a
                href="#"
                className="hover:text-[#F7F4D5] transition-colors"
              >
                Terms & Conditions
              </a>
            </li>

          </ul>
        </div>


        {/* =================================================
            NEWSLETTER
        ================================================= */}
        <div>

          <h4
            className="
              text-[11px]
              uppercase
              tracking-[0.25em]
              font-bold
              text-[#F7F4D5]
            "
          >
            Newsletter
          </h4>

          <p className="mt-5 text-sm text-[#F7F4D5]">
            Small batch drops. Quiet emails.
          </p>

          <form
            className="mt-5 flex gap-2"
            onSubmit={submit}
            noValidate
          >

            <label
              htmlFor="footer-email"
              className="sr-only"
            >
              Email
            </label>

            <div className="flex-1 relative">

              <Mail
                size={14}
                className="
                  absolute
                  left-0
                  top-1/2
                  -translate-y-1/2
                  text-[#F7F4D5]
                "
              />

              <input
                type="text"
                name="website"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
                className="hidden"
              />

              <input
                id="footer-email"
                type="email"
                required
                maxLength={254}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setStatus("idle");
                }}
                placeholder="your@email.com"
                className="
                  w-full
                  bg-transparent
                  border-b
                  border-[#F7F4D5]/40
                  focus:border-[#F7F4D5]
                  outline-none
                  py-2
                  pl-6
                  text-sm
                  text-[#F7F4D5]
                  placeholder:text-[#F7F4D5]
                "
              />

            </div>

            <button
              type="submit"
              disabled={status === "sending"}
              className="
                disabled:opacity-60
                px-4
                py-2
                rounded-full
                bg-gold
                text-[#F7F4D5]
                text-[11px]
                font-semibold
                uppercase
                tracking-[0.18em]
                hover:bg-gold/90
                transition-colors
              "
            >
              Join
            </button>

          </form>

          {status === "ok" && (
            <p className="mt-3 text-xs text-[#F7F4D5]">
              Thanks — you're on the list.
            </p>
          )}

          {/* Bot check only loads once someone starts typing, so it doesn't slow down every page */}
          {email.length > 0 && (
            <Turnstile onToken={setTurnstileToken} resetKey={turnstileReset} theme="dark" />
          )}

          {status === "err" && (
            <p role="alert" className="mt-3 text-xs text-[#F7F4D5]">
              {errorMsg}
            </p>
          )}


          {/* =================================================
              BUSINESS DETAILS
          ================================================= */}
          <div className="mt-7 space-y-2 text-[11px] text-[#F7F4D5] leading-relaxed">

            <p>
              <span
                className="
                  uppercase
                  tracking-[0.18em]
                  text-[#F7F4D5]
                  font-semibold
                "
              >
                FSSAI:
              </span>{" "}
              12345678901234
            </p>

            <p>
              <span
                className="
                  uppercase
                  tracking-[0.18em]
                  text-[#F7F4D5]
                  font-semibold
                "
              >
                GSTIN:
              </span>{" "}
              27DNLPR6551N1Z2
            </p>

          </div>

        </div>
      </div>


      {/* =================================================
          BOTTOM BAR
      ================================================= */}
      <div
        className="
          mt-16
          pt-6
          border-t
          border-[#F7F4D5]/15
          flex
          flex-col
          sm:flex-row
          items-center
          justify-between
          gap-3
        "
      >

        <p className="ml-15 text-xs text-[#F7F4D5]">
          © {new Date().getFullYear()} PRAM Foods. All rights reserved.
        </p>

        <p className="mr-15 text-xs text-[#F7F4D5]">
          Made in India · Crafted with care 🌿
        </p>

      </div>

    </footer>
  );
}