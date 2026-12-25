import { createFileRoute } from "@tanstack/react-router";

import LegalPage, { A, ContactDetails, UL } from "@/components/legal/LegalPage";
import { BUSINESS } from "@/config/business";

export const Route = createFileRoute("/terms")({
    head: () => ({ meta: [{ title: `Terms & Conditions — ${BUSINESS.brand}` }] }),
    component: Terms,
});

function Terms() {
    const b = BUSINESS;

    return (
        <LegalPage
            title="Terms & Conditions"
            intro={
                <>
                    <p>
                        These Terms & Conditions ("Terms") apply to your use of {b.website} and every purchase you make from{" "}
                        {b.legalName} ("<strong>{b.brand}</strong>", "we", "us", "our"), {b.address}.
                    </p>
                    <p>
                        By using our website or placing an or
                        , you agree to these Terms, together with our{" "}
                        <A href="/privacy-policy">Privacy Policy</A>, <A href="/shipping-policy">Shipping Policy</A> and{" "}
                        <A href="/refund-policy">Returns, Refunds & Cancellation Policy</A>. If you don't agree, please don't use
                        the website.
                    </p>
                </>
            }
            sections={[
                {
                    id: "eligibility",
                    title: "Who can buy",
                    body: (
                        <p>
                            You must be at least 18 years old and able to enter into a binding contract under the Indian Contract
                            Act, 1872. Anyone under 18 may use the website only with the involvement and consent of a parent or
                            guardian.
                        </p>
                    ),
                },
                {
                    id: "account",
                    title: "Your account",
                    body: (
                        <UL>
                            <li>Keep your login details secure. You're responsible for activity on your account.</li>
                            <li>Give accurate information, especially your delivery address and phone number.</li>
                            <li>
                                Tell us straight away if you think someone has used your account without permission.
                            </li>
                            <li>We may suspend accounts that are used for fraud or abuse, or that break these Terms.</li>
                        </UL>
                    ),
                },
                {
                    id: "products",
                    title: "Products and information",
                    body: (
                        <>
                            <UL>
                                <li>
                                    Our products are packaged foods made in facilities licensed by FSSAI (Licence No. {b.fssai}).
                                    Ingredients, nutrition information, allergens, net quantity, MRP, manufacturing date and best-before
                                    date are printed on every pack. If anything on the website differs from the pack, the pack is
                                    correct.
                                </li>
                                <li>
                                    Makhana (fox nuts) is a natural product. Colour, size and texture can vary slightly from batch to
                                    batch and from the photos.
                                </li>
                                <li>
                                    <strong>Allergens:</strong> please read the label carefully if you have a food allergy. Some
                                    products may be made in a facility that also handles nuts, dairy, gluten or soy.
                                </li>
                                <li>
                                    Our products are foods, not medicines. Nothing on our website is medical advice, and our products
                                    are not meant to diagnose, treat or cure any condition.
                                </li>
                            </UL>
                        </>
                    ),
                },
                {
                    id: "pricing",
                    title: "Prices and payment",
                    body: (
                        <UL>
                            <li>
                                All prices are in Indian Rupees (₹) and include GST. No product is sold above its printed MRP.
                            </li>
                            <li>
                                Shipping and any COD fee are shown separately at checkout, before you pay.
                            </li>
                            <li>
                                If a product shows a discount, the struck-out price is the lowest price we charged in the previous 30
                                days.
                            </li>
                            <li>
                                We accept payment through {b.paymentGateways}
                                {b.shipping.cod ? ", and Cash on Delivery on eligible PIN codes" : ""}. Payments are processed
                                securely by our payment partners. We never store your card details.
                            </li>
                            <li>
                                If a product is listed at an obviously wrong price because of a technical or typing error, we may
                                cancel the order and refund you in full, even after you've received a confirmation.
                            </li>
                        </UL>
                    ),
                },
                {
                    id: "orders",
                    title: "Orders",
                    body: (
                        <p>
                            Placing an order is an offer to buy. The contract is formed when we dispatch your order. Before that, we
                            may cancel or limit an order, for example if a product is out of stock, the PIN code can't be served,
                            there's a pricing error, or we suspect fraud. You'll get a full refund for any amount paid.
                        </p>
                    ),
                },
                {
                    id: "delivery-returns",
                    title: "Delivery, cancellations and returns",
                    body: (
                        <p>
                            We deliver within India only. Delivery, cancellation, return and refund terms are set out in our{" "}
                            <A href="/shipping-policy">Shipping Policy</A> and{" "}
                            <A href="/refund-policy">Returns, Refunds & Cancellation Policy</A>, which form part of these Terms.
                        </p>
                    ),
                },
                {
                    id: "offers",
                    title: "Offers and coupons",
                    body: (
                        <UL>
                            <li>Each offer has its own conditions and validity, shown with the offer.</li>
                            <li>Coupons can't be exchanged for cash and usually can't be combined, unless the offer says so.</li>
                            <li>
                                We may withdraw an offer that is being misused, for example through fake accounts or bulk orders for
                                resale.
                            </li>
                        </UL>
                    ),
                },
                {
                    id: "reviews",
                    title: "Reviews and content you post",
                    body: (
                        <UL>
                            <li>
                                Reviews must be honest and based on your own experience. Don't post anything false, offensive or
                                illegal, or anything that infringes someone else's rights.
                            </li>
                            <li>
                                We don't write fake reviews or pay for positive ones. If a review is incentivised, for example in
                                exchange for a free product, it will be clearly labelled.
                            </li>
                            <li>
                                By posting a review, photo or comment, you allow us to display it on our website and social media.
                                We may remove content that breaks these rules.
                            </li>
                        </UL>
                    ),
                },
                {
                    id: "ip",
                    title: "Intellectual property",
                    body: (
                        <p>
                            The {b.brand} name, logo, packaging designs, photos, text and other content on this website belong to
                            us or our licensors. You may not copy, reproduce or use them commercially without our written
                            permission.
                        </p>
                    ),
                },
                {
                    id: "acceptable-use",
                    title: "Using our website",
                    body: (
                        <>
                            <p>You agree not to:</p>
                            <UL>
                                <li>Use the website for any unlawful or fraudulent purpose</li>
                                <li>Try to hack, disrupt, overload or scrape the website</li>
                                <li>Pretend to be someone else, or give false information</li>
                                <li>Buy products for unauthorised resale</li>
                            </UL>
                        </>
                    ),
                },
                {
                    id: "liability",
                    title: "Limitation of liability",
                    body: (
                        <>
                            <p>
                                We take great care with our products and website. To the extent permitted by law, our total
                                liability for any claim relating to an order is limited to the amount you paid for that order. We are
                                not liable for indirect losses, or for losses caused by events outside our reasonable control.
                            </p>
                            <p>
                                Nothing in these Terms limits your rights as a consumer under the Consumer Protection Act, 2019, or
                                our liability where the law does not allow it to be limited.
                            </p>
                        </>
                    ),
                },
                {
                    id: "force-majeure",
                    title: "Events outside our control",
                    body: (
                        <p>
                            We're not responsible for delays or failures caused by events beyond our reasonable control, such as
                            natural disasters, floods, pandemics, strikes, government actions, or failures of courier or internet
                            services. We'll keep you informed and, if needed, offer a refund.
                        </p>
                    ),
                },
                {
                    id: "law",
                    title: "Governing law and disputes",
                    body: (
                        <p>
                            These Terms are governed by the laws of India. We'll always try to resolve problems directly with you
                            first. See <A href="/grievance">Grievance Redressal</A>. Subject to your right to approach any consumer
                            commission under the Consumer Protection Act, 2019, the courts at {b.jurisdictionCity} will have
                            jurisdiction.
                        </p>
                    ),
                },
                {
                    id: "changes",
                    title: "Changes to these Terms",
                    body: (
                        <p>
                            We may update these Terms from time to time. Changes apply to orders placed after the new version is
                            posted here. The terms in force when you placed your order apply to that order.
                        </p>
                    ),
                },
                {
                    id: "contact",
                    title: "Contact us",
                    body: <ContactDetails />,
                },
            ]}
        />
    );
}