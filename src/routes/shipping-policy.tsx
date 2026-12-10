import { createFileRoute } from "@tanstack/react-router";

import LegalPage, { A, ContactDetails, InfoTable, UL } from "@/components/legal/LegalPage";
import { BUSINESS, money } from "@/config/business";

export const Route = createFileRoute("/shipping-policy")({
    head: () => ({ meta: [{ title: `Shipping Policy — ${BUSINESS.brand}` }] }),
    component: ShippingPolicy,
});

function ShippingPolicy() {
    const b = BUSINESS;
    const s = b.shipping;

    return (
        <LegalPage
            title="Shipping Policy"
            intro={
                <p>
                    We pack every order fresh and ship it across India. Here's what to expect from the moment you order to
                    the moment your makhana arrives.
                </p>
            }
            sections={[
                {
                    id: "where",
                    title: "Where we deliver",
                    body: (
                        <>
                            <p>
                                We currently deliver <strong>only within India</strong>. We do not ship internationally.
                            </p>
                            <p>
                                We deliver to most PIN codes through our courier partners ({s.couriers}). If your PIN code isn't
                                serviceable, you'll be told at checkout, and no payment will be taken for that order. If we find out
                                only after you pay, we will cancel the order and refund you in full.
                            </p>
                        </>
                    ),
                },
                {
                    id: "timelines",
                    title: "Dispatch and delivery times",
                    body: (
                        <>
                            <InfoTable
                                rows={[
                                    ["Dispatch", `Within ${s.dispatchDays} of order confirmation (excluding Sundays and public holidays)`],
                                    ["Metro cities", `${s.deliveryMetro} after dispatch`],
                                    ["Rest of India", `${s.deliveryRest} after dispatch`],
                                    ["Remote areas", "North-East states, J&K, Ladakh, Andaman & Nicobar and Lakshadweep may take a few extra days"],
                                ]}
                            />
                            <p>
                                These are estimates. Delays can happen because of weather, festivals, strikes, courier problems or
                                other events outside our control. We'll keep you updated if your order is delayed.
                            </p>
                        </>
                    ),
                },
                {
                    id: "charges",
                    title: "Shipping charges",
                    body: (
                        <UL>
                            {s.freeShippingAbove !== null ? (
                                <>
                                    <li>
                                        <strong>Free shipping</strong> on orders of {money(s.freeShippingAbove)} and above.
                                    </li>
                                    <li>For orders below {money(s.freeShippingAbove)}, a shipping fee applies.</li>
                                </>
                            ) : (
                                <li>A shipping fee applies to every order.</li>
                            )}
                            <li>
                                The exact shipping charge is always shown at checkout, <strong>before you pay</strong>. There are no
                                hidden charges.
                            </li>
                            {s.cod && (
                                <li>
                                    Cash on Delivery (COD) is available on eligible PIN codes
                                    {s.codFee > 0 ? `, with a COD fee of ${money(s.codFee)}` : ""}.
                                </li>
                            )}
                        </UL>
                    ),
                },
                {
                    id: "tracking",
                    title: "Tracking your order",
                    body: (
                        <p>
                            Once your order ships, we'll send you a tracking link by email, SMS and/or WhatsApp. You can also track
                            it any time from <A href="/account">My Account → Orders</A>.
                        </p>
                    ),
                },
                {
                    id: "freshness",
                    title: "Freshness guarantee",
                    body: (
                        <p>
                            Every product we deliver will have at least 30% of its total shelf life, or at least 45 days, remaining
                            before its expiry or best-before date when it reaches you. Each pack shows its manufacturing date,
                            best-before date, batch number and MRP, as required by FSSAI.
                        </p>
                    ),
                },
                {
                    id: "delivery-issues",
                    title: "Failed delivery, wrong address and damaged parcels",
                    body: (
                        <UL>
                            <li>
                                Please make sure your address, PIN code and phone number are correct. Our courier partners usually
                                try delivery up to 3 times before returning the parcel to us.
                            </li>
                            <li>
                                If a parcel comes back because the address was wrong or nobody was available, we can reship it. Extra
                                shipping charges may apply. Or we can refund the product value minus shipping charges.
                            </li>
                            <li>
                                If the outer box looks <strong>damaged, open or tampered with</strong>, please refuse the delivery or
                                take clear photos before opening, and contact us within {b.returns.reportWithinHours} hours. See our{" "}
                                <A href="/refund-policy">Returns, Refunds & Cancellation Policy</A>.
                            </li>
                        </UL>
                    ),
                },
                {
                    id: "contact",
                    title: "Questions?",
                    body: <ContactDetails />,
                },
            ]}
        />
    );
}