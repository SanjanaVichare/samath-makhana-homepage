import { createFileRoute } from "@tanstack/react-router";

import LegalPage, { A, InfoTable, LEGAL_LINKS, UL } from "@/components/legal/LegalPage";
import { BUSINESS } from "@/config/business";

export const Route = createFileRoute("/legal")({
    head: () => ({ meta: [{ title: `Legal Information — ${BUSINESS.brand}` }] }),
    component: Legal,
});

function Legal() {
    const b = BUSINESS;
    const g = b.grievanceOfficer;

    return (
        <LegalPage
            title="Legal Information"
            intro={<p>Business details and policies of {b.brand}, published as required under Indian law.</p>}
            sections={[
                {
                    id: "business",
                    title: "About the seller",
                    body: (
                        <InfoTable
                            rows={[
                                ["Brand", b.brand],
                                ["Legal name", b.legalName],
                                ["Address", b.address],
                                ["Website", b.website],
                                ["GSTIN", b.gstin],
                                ["FSSAI Licence No.", b.fssai],
                                ["Country of origin", "India (all products are made in India)"],
                            ]}
                        />
                    ),
                },
                {
                    id: "contact",
                    title: "Customer care and Grievance Officer",
                    body: (
                        <InfoTable
                            rows={[
                                ["Customer care", `${b.email} · ${b.phone} · ${b.supportHours}`],
                                ["Grievance Officer", `${g.name}, ${g.designation}`],
                                ["Grievance contact", `${g.email} · ${g.phone}`],
                            ]}
                        />
                    ),
                },
                {
                    id: "policies",
                    title: "Our policies",
                    body: (
                        <UL>
                            {LEGAL_LINKS.filter((l) => l.href !== "/legal").map((l) => (
                                <li key={l.href}>
                                    <A href={l.href}>{l.label}</A>
                                </li>
                            ))}
                        </UL>
                    ),
                },
                {
                    id: "payments",
                    title: "Payment methods",
                    body: (
                        <p>
                            We accept payments through {b.paymentGateways}
                            {b.shipping.cod ? ", and Cash on Delivery on eligible PIN codes" : ""}. All online payments are
                            processed by RBI-regulated payment partners over secure, encrypted connections.
                        </p>
                    ),
                },
                {
                    id: "dark-patterns",
                    title: "Fair-practice declaration",
                    body: (
                        <p>
                            {b.legalName} has self-audited this website against the Guidelines for Prevention and Regulation of Dark
                            Patterns, 2023, and confirms that it does not use dark patterns such as false urgency, basket sneaking,
                            confirm shaming, forced action, subscription traps, hidden costs or disguised advertisements.{" "}
                            <em>Last self-audit: {b.darkPatternAuditDate}.</em>
                        </p>
                    ),
                },
            ]}
        />
    );
}