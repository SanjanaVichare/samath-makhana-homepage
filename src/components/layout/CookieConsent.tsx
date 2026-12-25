import { useEffect, useState } from "react";
import { Cookie } from "lucide-react";
import { Link } from "@tanstack/react-router";

const COOKIE_NAME = "pram_cookie_choice";
const COOKIE_DAYS = 180;

function getCookieChoice() {
    if (typeof document === "undefined") return null;

    const value = document.cookie
        .split("; ")
        .find((cookie) => cookie.startsWith(`${COOKIE_NAME}=`))
        ?.split("=")[1];

    return value === "accepted" || value === "rejected"
        ? value
        : null;
}

function saveCookieChoice(choice: "accepted" | "rejected") {
    const maxAge = COOKIE_DAYS * 24 * 60 * 60;
    const secure =
        window.location.protocol === "https:" ? "; Secure" : "";

    document.cookie =
        `${COOKIE_NAME}=${choice}` +
        `; Max-Age=${maxAge}` +
        `; Path=/; SameSite=Lax${secure}`;
}

export default function CookieConsent() {
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        setVisible(!getCookieChoice());

        const openBanner = () => setVisible(true);

        window.addEventListener("pram:cookie-settings", openBanner);

        return () => {
            window.removeEventListener("pram:cookie-settings", openBanner);
        };
    }, []);

    function handleChoice(choice: "accepted" | "rejected") {
        saveCookieChoice(choice);
        setVisible(false);
    }

    if (!visible) return null;

    return (
        <section
            aria-label="Cookie preferences"
            className="
        fixed bottom-3 left-3 right-3 z-[10000]
        lg:bottom-6 lg:left-1/2 lg:right-auto
        lg:-translate-x-1/2
        lg:w-[min(1100px,calc(100%-48px))]
        rounded-3xl
        border border-[#C9B99C]
        bg-[#F8F3E6] text-[#122300]
        shadow-[0_12px_45px_rgba(35,27,16,0.22)]
        max-h-[80dvh] overflow-y-auto
      "
        >
            <div className="
        flex flex-col gap-5 p-5
        sm:p-6
        lg:flex-row lg:items-center lg:justify-between
      ">
                <div className="flex items-start gap-4">
                    <div className="
            hidden sm:flex shrink-0
            h-12 w-12 items-center justify-center
            rounded-full bg-[#E9DFC8] text-[#6B3E26]
          ">
                        <Cookie size={25} />
                    </div>

                    <div>
                        <h2 className="
              font-display text-2xl sm:text-3xl
              font-semibold text-[#122300]
            ">
                            Your Cookie Preferences
                        </h2>

                        <p className="
              mt-2 text-sm sm:text-[15px]
              leading-relaxed text-[#3E4930]
            ">
                            PRAM Foods uses essential storage for your cart
                            and account features. You can choose whether
                            to allow optional cookies if we introduce them.
                            Your choice will be remembered on this device.
                        </p>

                        <Link
                            to="/privacy-policy"
                            className="
                inline-block mt-2 text-sm font-semibold
                text-[#4D622C] underline underline-offset-4
              "
                        >
                            Privacy Policy
                        </Link>
                    </div>
                </div>

                <div className="
          flex flex-wrap gap-3 shrink-0
        ">
                    <button
                        type="button"
                        onClick={() => handleChoice("rejected")}
                        className="
              rounded-full border border-[#4D622C]
              px-5 py-3 text-sm font-semibold
              text-[#34451C]
              hover:bg-[#E9DFC8] transition-colors
            "
                    >
                        Reject Optional
                    </button>

                    <button
                        type="button"
                        onClick={() => handleChoice("accepted")}
                        className="
              rounded-full bg-[#4D622C]
              px-5 py-3 text-sm font-semibold
              text-[#F8F3E6]
              hover:bg-[#3D5020] transition-colors
            "
                    >
                        Accept All
                    </button>
                </div>
            </div>
        </section>
    );
}