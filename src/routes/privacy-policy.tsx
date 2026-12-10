import { createFileRoute } from "@tanstack/react-router";

import LegalPage, { A, InfoTable, UL } from "@/components/legal/LegalPage";
import { BUSINESS } from "@/config/business";

export const Route = createFileRoute("/privacy-policy")({
    head: () => ({ meta: [{ title: `Privacy Policy — ${BUSINESS.brand}` }] }),
    component: PrivacyPolicy,
});

function PrivacyPolicy() {
    const b = BUSINESS;
    const g = b.grievanceOfficer;

    return (
        <LegalPage
            title="Privacy Policy"
            intro={
                <>
                    <p>
                        This Privacy Policy explains how {b.legalName} ("<strong>{b.brand}</strong>", "we", "us", "our")
                        collects, uses, shares and protects your personal data when you visit {b.website}, create an account,
                        or buy from us.
                    </p>
                    <p>
                        We follow the Digital Personal Data Protection Act, 2023 and its Rules, the Information Technology
                        Act, 2000, and other applicable Indian laws. By using our website you acknowledge this policy. Where we
                        rely on your consent, we ask for it separately and you can withdraw it at any time.
                    </p>
                </>
            }
            sections={[
                {
                    id: "data-we-collect",
                    title: "Personal data we collect",
                    body: (
                        <>
                            <p>We only collect what we need to run our store and serve you:</p>
                            <UL>
                                <li>
                                    <strong>Account and contact details:</strong> name, email address, mobile number.
                                </li>
                                <li>
                                    <strong>Delivery details:</strong> shipping and billing addresses, PIN code, and the phone number
                                    for each address.
                                </li>
                                <li>
                                    <strong>Optional profile details you choose to add:</strong> date of birth, gender, WhatsApp
                                    number, and how you heard about us.
                                </li>
                                <li>
                                    <strong>Order details:</strong> products bought, order value, order history, returns and refunds.
                                </li>
                                <li>
                                    <strong>Payment information:</strong> payments are processed by our payment partners (
                                    {b.paymentGateways}). We receive the payment status and limited details such as the payment
                                    method and transaction ID. <strong>We never see or store your full card number, CVV, UPI PIN
                                        or net-banking password.</strong>
                                </li>
                                <li>
                                    <strong>Communications:</strong> messages, emails, WhatsApp chats, reviews and feedback you send us.
                                </li>
                                <li>
                                    <strong>Device and usage data:</strong> IP address, browser and device type, pages visited, and
                                    cookie identifiers (see "Cookies" below).
                                </li>
                            </UL>
                            <p>
                                We do not knowingly collect sensitive data such as health, financial account, biometric, caste,
                                religious or political information.
                            </p>
                        </>
                    ),
                },
                {
                    id: "how-we-use",
                    title: "How we use your data",
                    body: (
                        <>
                            <InfoTable
                                rows={[
                                    ["To fulfil your orders", "Process payments, pack and ship orders, send order and delivery updates, handle returns and refunds."],
                                    ["To run your account", "Let you sign in, save addresses, and see your orders."],
                                    ["To support you", "Answer questions, resolve complaints and grievances."],
                                    ["To personalise (optional)", "Use your date of birth for a birthday offer, and your other profile details to show more relevant products and offers."],
                                    ["Marketing (only with consent)", "Send offers and new launches by email, SMS or WhatsApp. You can opt out any time."],
                                    ["To improve our store", "Understand how the website is used, fix problems, and measure our ads."],
                                    ["Legal and safety", "Keep invoices and tax records, prevent fraud, and meet legal obligations."],
                                ]}
                            />
                            <p>
                                We process data either with your consent, or for "legitimate uses" permitted by law, such as
                                fulfilling an order you have placed or complying with tax laws.
                            </p>
                        </>
                    ),
                },
                {
                    id: "sharing",
                    title: "Who we share it with",
                    body: (
                        <>
                            <p>
                                <strong>We never sell your personal data.</strong> We share it only with service providers who help
                                us run the store, and only what they need:
                            </p>
                            <UL>
                                <li>
                                    <strong>Shopify</strong>, our e-commerce platform, which hosts our store, accounts and order data.
                                </li>
                                <li>
                                    <strong>Payment gateways</strong> ({b.paymentGateways}) to process payments and refunds.
                                </li>
                                <li>
                                    <strong>Courier and logistics partners</strong> ({b.shipping.couriers}): your name, address and
                                    phone number, to deliver your order.
                                </li>
                                <li>
                                    <strong>Messaging providers</strong> for order updates and (if you agree) offers by email, SMS
                                    or WhatsApp.
                                </li>
                                <li>
                                    <strong>Analytics and advertising tools</strong> ({b.analyticsTools.join(", ")}): usage data and
                                    cookie identifiers, to understand site traffic and measure ads.
                                </li>
                                <li>
                                    <strong>Government and law-enforcement authorities</strong>, when required by law or a valid
                                    legal request.
                                </li>
                                <li>
                                    A buyer or successor, if our business is sold or merged, under the same privacy protections.
                                </li>
                            </UL>
                            <p>
                                These providers process data on our instructions and are required to keep it secure and
                                confidential.
                            </p>
                        </>
                    ),
                },
                {
                    id: "transfers",
                    title: "Storage outside India",
                    body: (
                        <p>
                            Some of our providers, including Shopify, may store or process data on servers outside India. Where
                            this happens, we rely on providers with strong security standards, and transfers are made only as
                            permitted by Indian law.
                        </p>
                    ),
                },
                {
                    id: "retention",
                    title: "How long we keep it",
                    body: (
                        <UL>
                            <li>Account and profile details: while your account is active.</li>
                            <li>
                                Orders, invoices and payment records: for as long as tax and accounting laws require (usually up
                                to 8 years).
                            </li>
                            <li>Marketing preferences: until you withdraw consent.</li>
                            <li>
                                If your account is inactive for 3 years, or you ask us to delete it, we delete or anonymise your
                                personal data, except records we must keep by law. Where the law requires it, we notify you before
                                deleting.
                            </li>
                        </UL>
                    ),
                },
                {
                    id: "your-rights",
                    title: "Your rights",
                    body: (
                        <>
                            <p>You have the right to:</p>
                            <UL>
                                <li>
                                    <strong>Access:</strong> get a summary of the personal data we hold about you and who we have
                                    shared it with.
                                </li>
                                <li>
                                    <strong>Correct and update:</strong> fix inaccurate or incomplete data. You can update most
                                    details yourself in <A href="/account">My Account</A>.
                                </li>
                                <li>
                                    <strong>Erase:</strong> ask us to delete your data, unless we must keep it by law.
                                </li>
                                <li>
                                    <strong>Withdraw consent:</strong> at any time, as easily as you gave it. This doesn't affect
                                    what we did before you withdrew.
                                </li>
                                <li>
                                    <strong>Nominate:</strong> name someone to exercise these rights for you in case of death or
                                    incapacity.
                                </li>
                                <li>
                                    <strong>Grievance redressal:</strong> complain to us (details below). If you're not satisfied,
                                    you may complain to the Data Protection Board of India.
                                </li>
                            </UL>
                            <p>
                                To exercise any right, email <A href={`mailto:${g.email}`}>{g.email}</A>. We may need to verify
                                your identity first. We will respond within 30 days.
                            </p>
                        </>
                    ),
                },
                {
                    id: "marketing",
                    title: "Marketing messages",
                    body: (
                        <p>
                            We send marketing only if you have agreed to it. To stop, click "unsubscribe" in any email, reply STOP
                            to SMS or WhatsApp messages, or contact us. Order and delivery messages will continue, because they are
                            needed to fulfil your orders.
                        </p>
                    ),
                },
                {
                    id: "cookies",
                    title: "Cookies",
                    body: (
                        <>
                            <p>Cookies are small files stored on your device. We use:</p>
                            <UL>
                                <li>
                                    <strong>Essential cookies</strong> to keep you signed in, remember your cart and keep checkout
                                    secure. The site can't work without these.
                                </li>
                                <li>
                                    <strong>Analytics and advertising cookies</strong> ({b.analyticsTools.join(", ")}) to understand
                                    how people use the site and measure our ads.
                                </li>
                            </UL>
                            <p>You can block or delete cookies in your browser settings, but some features may then not work.</p>
                        </>
                    ),
                },
                {
                    id: "children",
                    title: "Children",
                    body: (
                        <p>
                            Our website is meant for adults aged 18 and above. We do not knowingly collect personal data from
                            anyone under 18 without verifiable consent from a parent or lawful guardian. If you believe a child
                            has given us personal data, contact us and we will delete it.
                        </p>
                    ),
                },
                {
                    id: "security",
                    title: "How we protect your data",
                    body: (
                        <p>
                            We use reasonable security safeguards, including encrypted (HTTPS) connections, secure payment
                            gateways, and access controls that limit who can see your data. No system is 100% secure, but if a
                            personal data breach affects you, we will inform you and the authorities as required by law.
                        </p>
                    ),
                },
                {
                    id: "changes",
                    title: "Changes to this policy",
                    body: (
                        <p>
                            We may update this policy from time to time. We will post the new version here with a new "Last
                            updated" date, and tell you about significant changes by email or on the website.
                        </p>
                    ),
                },
                {
                    id: "contact",
                    title: "Contact and grievance officer",
                    body: (
                        <>
                            <p>For any privacy question, request or complaint, contact our Grievance Officer:</p>
                            <InfoTable
                                rows={[
                                    ["Name", g.name],
                                    ["Designation", g.designation],
                                    ["Email", <A href={`mailto:${g.email}`}>{g.email}</A>],
                                    ["Phone", g.phone],
                                    ["Address", `${b.legalName}, ${b.address}`],
                                ]}
                            />
                            <p>
                                We acknowledge complaints within 48 hours and aim to resolve them within 30 days. See our{" "}
                                <A href="/grievance">Grievance Redressal</A> page for the full process.
                            </p>
                        </>
                    ),
                },
            ]}
        />
    );
}