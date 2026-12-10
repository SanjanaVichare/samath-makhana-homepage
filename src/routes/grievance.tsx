import { createFileRoute } from "@tanstack/react-router";

import LegalPage, { A, InfoTable, UL } from "@/components/legal/LegalPage";
import { BUSINESS } from "@/config/business";

export const Route = createFileRoute("/grievance")({
    head: () => ({ meta: [{ title: `Grievance Redressal — ${BUSINESS.brand}` }] }),
    component: Grievance,
});

function Grievance() {
    const b = BUSINESS;
    const g = b.grievanceOfficer;

    return (
        <LegalPage
            title="Grievance Redressal"
            intro={
                <p>
                    We want every order to be right. If you have a complaint about a product, delivery, refund, your personal
                    data or anything else, here's how we'll handle it. This page is published under the Consumer Protection
                    (E-Commerce) Rules, 2020 and the Digital Personal Data Protection Act, 2023.
                </p>
            }
            sections={[
                {
                    id: "start",
                    title: "Start with customer care",
                    body: (
                        <>
                            <p>Most issues are fixed fastest by our customer care team:</p>
                            <InfoTable
                                rows={[
                                    ["Email", <A href={`mailto:${b.email}`}>{b.email}</A>],
                                    ["Phone", b.phone],
                                    ["WhatsApp", b.whatsapp],
                                    ["Hours", b.supportHours],
                                ]}
                            />
                        </>
                    ),
                },
                {
                    id: "officer",
                    title: "Grievance Officer",
                    body: (
                        <>
                            <p>
                                If you're not satisfied with customer care, or your complaint is about your personal data, contact our
                                Grievance Officer directly:
                            </p>
                            <InfoTable
                                rows={[
                                    ["Name", g.name],
                                    ["Designation", g.designation],
                                    ["Email", <A href={`mailto:${g.email}`}>{g.email}</A>],
                                    ["Phone", g.phone],
                                    ["Address", `${b.legalName}, ${b.address}`],
                                ]}
                            />
                        </>
                    ),
                },
                {
                    id: "process",
                    title: "What happens next",
                    body: (
                        <>
                            <UL>
                                <li>
                                    Please include your name, order number (if any), a description of the problem, and any photos.
                                </li>
                                <li>
                                    We'll <strong>acknowledge your complaint within 48 hours</strong> and give you a complaint reference
                                    number, with a copy of the complaint as we've recorded it.
                                </li>
                                <li>
                                    We'll <strong>resolve it within one month</strong> of receiving it, and usually much sooner. We'll
                                    keep you updated along the way.
                                </li>
                            </UL>
                        </>
                    ),
                },
                {
                    id: "escalate",
                    title: "If you're still not satisfied",
                    body: (
                        <UL>
                            <li>
                                <strong>National Consumer Helpline:</strong> call 1915, or file a complaint at{" "}
                                <A href="https://consumerhelpline.gov.in">consumerhelpline.gov.in</A>.
                            </li>
                            <li>
                                <strong>Consumer Commission:</strong> file a consumer complaint online through{" "}
                                <A href="https://edaakhil.nic.in">e-Daakhil</A>.
                            </li>
                            <li>
                                <strong>Personal data complaints:</strong> after contacting us first, you may complain to the Data
                                Protection Board of India.
                            </li>
                        </UL>
                    ),
                },
            ]}
        />
    );
}