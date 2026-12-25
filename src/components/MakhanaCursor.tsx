import { useEffect } from "react";
import { useRouterState } from "@tanstack/react-router";
import cursorMakhana from "@/assets/makhana-cursor.png";

const excludedRoutes = [
    "/checkout",
    "/payment",
    "/privacy",
    "/privacy-policy",
    "/terms",
    "/terms-and-conditions",
    "/refund-policy",
    "/return-policy",
    "/shipping-policy",
    "/cancellation-policy",
    "/legal",
    "/admin",
    "/login",
    "/signup",
    "/register",
    "/account",
    "/orders",
    "/order-confirmation",
];

export default function MakhanaCursor() {
    const pathname = useRouterState({
        select: (state) => state.location.pathname,
    });

    const isExcluded = excludedRoutes.some(
        (route) =>
            pathname === route ||
            pathname.startsWith(`${route}/`)
    );

    useEffect(() => {
        const body = document.body;

        body.classList.remove("makhana-cursor-active");
        body.style.removeProperty("--makhana-cursor");

        if (isExcluded) return;

        let cancelled = false;

        const image = new Image();

        image.onload = () => {
            if (cancelled) return;

            const canvas = document.createElement("canvas");

            canvas.width = 100;
            canvas.height = 100;

            const ctx = canvas.getContext("2d");

            if (!ctx) return;

            ctx.drawImage(image, 0, 0, 80, 80);

            const cursorUrl = canvas.toDataURL("image/png");

            body.style.setProperty(
                "--makhana-cursor",
                `url("${cursorUrl}") 24 24, auto`
            );

            body.classList.add("makhana-cursor-active");

            console.log("Makhana cursor activated");
        };

        image.onerror = () => {
            console.error("Makhana cursor image failed to load");
        };

        image.src = cursorMakhana;

        return () => {
            cancelled = true;

            body.classList.remove("makhana-cursor-active");
            body.style.removeProperty("--makhana-cursor");
        };
    }, [isExcluded]);

    return null;
}