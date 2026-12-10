import { createFileRoute } from "@tanstack/react-router";

import LegalPage, { A, ContactDetails, UL } from "@/components/legal/LegalPage";
import { BUSINESS } from "@/config/business";

export const Route = createFileRoute("/refund-policy")({
    head: () => ({ meta: [{ title: `Returns, Refunds & Cancellation — ${BUSINESS.brand}` }] }),
    component: RefundPolicy,
});

function RefundPolicy() {
    const b = BUSINESS;
    const hrs = b.returns.reportWithinHours;

    return (
        <LegalPage
            title="Returns, Refunds & Cancellation"
            intro={
                <p>
                    Our products are food, so for hygiene and safety reasons we can't take back opened or used packs, or
                    accept returns because someone changed their mind. But if anything is wrong with your order, we'll make
                    it right with a replacement or a full refund.
                </p>
            }
            sections={[
                {
                    id: "cancellation",
                    title: "Cancelling an order",
                    body: (
                        <UL>
                            <li>
                                <strong>Before dispatch:</strong> you can cancel free of charge. Email or WhatsApp us with your order
                                number as soon as possible. If you paid online, you'll get a full refund.
                            </li>
                            <li>
                                <strong>After dispatch:</strong> the order can no longer be cancelled, because food can't be resold
                                once it has left our facility. If something is wrong when it arrives, the rest of this policy applies.
                            </li>
                            <li>
                                <strong>Cancellations by us:</strong> we may cancel an order if a product is out of stock, the PIN code
                                can't be served, there's a pricing error, or we suspect fraud. You'll get a full refund for anything
                                you paid.
                            </li>
                        </UL>
                    ),
                },
                {
                    id: "eligible",
                    title: "When we offer a replacement or refund",
                    body: (
                        <>
                            <p>
                                Contact us within <strong>{hrs} hours of delivery</strong> if you receive:
                            </p>
                            <UL>
                                <li>A damaged, leaking, crushed or tampered pack</li>
                                <li>The wrong product or flavour</li>
                                <li>Missing items</li>
                                <li>
                                    A product that has expired, or has less than 30% (or 45 days) of its shelf life left on delivery
                                </li>
                                <li>A quality problem, such as an off smell or taste, staleness, or a foreign object</li>
                            </UL>
                        </>
                    ),
                },
                {
                    id: "not-eligible",
                    title: "When we can't accept a return",
                    body: (
                        <UL>
                            <li>A change of mind, or you didn't like the flavour</li>
                            <li>Packs that have been opened or partly eaten, except where there's a quality problem</li>
                            <li>Problems reported more than {hrs} hours after delivery</li>
                            <li>Damage caused by wrong storage after delivery</li>
                            <li>Free gifts and samples</li>
                        </UL>
                    ),
                },
                {
                    id: "how",
                    title: "How to raise a request",
                    body: (
                        <>
                            <p>Email or WhatsApp us within {hrs} hours of delivery with:</p>
                            <UL>
                                <li>Your order number</li>
                                <li>Clear photos of the product, the pack (including the batch number and dates) and the outer box</li>
                                <li>A short description of the problem</li>
                            </UL>
                            <p>
                                An unboxing video helps us resolve damage claims faster, but it isn't required. We'll reply within 48
                                hours. Usually we don't need you to send the product back. If we do, we'll arrange pickup at no
                                cost to you.
                            </p>
                        </>
                    ),
                },
                {
                    id: "refunds",
                    title: "Refunds",
                    body: (
                        <UL>
                            <li>
                                Once we approve a request, you can choose a <strong>replacement</strong> (subject to stock) or a{" "}
                                <strong>refund</strong>.
                            </li>
                            <li>
                                Refunds are processed within <strong>{b.returns.refundDays} business days</strong> of approval.
                            </li>
                            <li>
                                <strong>Online payments</strong> are refunded to the original payment method. Your bank may take a
                                further 5–7 business days to show it.
                            </li>
                            {b.shipping.cod && (
                                <li>
                                    <strong>Cash on Delivery orders</strong> are refunded by UPI or bank transfer. We'll ask for your
                                    details.
                                </li>
                            )}
                            <li>For eligible claims, we refund the shipping charges too, and you never pay return shipping.</li>
                        </UL>
                    ),
                },
                {
                    id: "contact",
                    title: "Contact us",
                    body: (
                        <>
                            <ContactDetails />
                            <p>
                                Not happy with how we handled your request? You can escalate it to our Grievance Officer. See{" "}
                                <A href="/grievance">Grievance Redressal</A>.
                            </p>
                        </>
                    ),
                },
            ]}
        />
    );
}