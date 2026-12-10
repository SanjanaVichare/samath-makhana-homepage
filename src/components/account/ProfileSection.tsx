import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Pencil } from "lucide-react";

import {
    ageFromDob,
    formatDate,
    toE164India,
    updateProfile,
    type Gender,
    type Profile,
    type ProfileUpdate,
} from "@/lib/shopify/account";
import { Card, Field, Notice, btnOutline, btnPrimary, btnText, inputCls } from "./ui";

/* ----------------------------------------------------------------------------
 * Options — edit these lists to match your channels.
 * The saved value is the `value`; the `label` is what customers see.
 * ------------------------------------------------------------------------- */

const GENDERS: { value: Gender; label: string }[] = [
    { value: "female", label: "Female" },
    { value: "male", label: "Male" },
    { value: "non_binary", label: "Non-binary" },
    { value: "prefer_not_to_say", label: "Prefer not to say" },
];

const REFERRAL = [
    { value: "instagram", label: "Instagram" },
    { value: "facebook", label: "Facebook" },
    { value: "youtube", label: "YouTube" },
    { value: "google", label: "Google search" },
    { value: "whatsapp", label: "WhatsApp" },
    { value: "friend", label: "Friend or family" },
    { value: "marketplace", label: "Amazon / Flipkart" },
    { value: "store_event", label: "Store or event" },
    { value: "other", label: "Other" },
];

const labelOf = (list: { value: string; label: string }[], v?: string | null) =>
    list.find((x) => x.value === v)?.label ?? "";

/* ------------------------------------------------------------------------- */

const todayIso = () => new Date().toISOString().slice(0, 10);

type FormState = Omit<ProfileUpdate, "whatsapp"> & { whatsapp: string /* 10 digits */ };
type Errors = Partial<Record<keyof FormState, string>>;

const fromProfile = (p: Profile): FormState => ({
    firstName: p.firstName,
    lastName: p.lastName,
    dob: p.dob,
    gender: p.gender,
    whatsapp: p.whatsapp.replace(/^\+91/, ""),
    referral: p.referral,
});

function validate(f: FormState): Errors {
    const e: Errors = {};
    if (!f.firstName.trim()) e.firstName = "Please enter your first name.";
    if (f.dob) {
        const age = ageFromDob(f.dob);
        if (f.dob > todayIso()) e.dob = "Date of birth can't be in the future.";
        else if (age !== null && age < 18) e.dob = "You need to be at least 18 to have an account.";
        else if (age !== null && age > 120) e.dob = "Please check the year.";
    }
    const wa = f.whatsapp.replace(/\D/g, "").replace(/^(91|0)/, "");
    if (f.whatsapp.trim() && !/^[6-9]\d{9}$/.test(wa)) e.whatsapp = "Enter a valid 10-digit mobile number.";
    return e;
}

export default function ProfileSection({ profile }: { profile: Profile }) {
    const qc = useQueryClient();
    const [editing, setEditing] = useState(false);
    const [saved, setSaved] = useState(false);
    const [form, setForm] = useState<FormState>(() => fromProfile(profile));
    const [errors, setErrors] = useState<Errors>({});

    // Keep the form in sync if the profile reloads while not editing.
    useEffect(() => {
        if (!editing) setForm(fromProfile(profile));
    }, [profile, editing]);

    const mutation = useMutation({
        mutationFn: (f: FormState) =>
            updateProfile(profile, { ...f, whatsapp: f.whatsapp.trim() ? toE164India(f.whatsapp) : "" }),
        onSuccess: async () => {
            await qc.invalidateQueries({ queryKey: ["account-profile"] });
            setEditing(false);
            setSaved(true);
            setTimeout(() => setSaved(false), 4000);
        },
    });

    const set = <K extends keyof FormState>(k: K, v: FormState[K]) => {
        setForm((f) => ({ ...f, [k]: v }));
        if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
    };

    const onSubmit = (e: FormEvent) => {
        e.preventDefault();
        const errs = validate(form);
        setErrors(errs);
        if (Object.values(errs).some(Boolean)) return;
        mutation.mutate(form);
    };

    const cancel = () => {
        setForm(fromProfile(profile));
        setErrors({});
        mutation.reset();
        setEditing(false);
    };

    const age = ageFromDob(profile.dob);

    return (
        <div className="space-y-6">
            <Card
                title="Your profile"
                subtitle="Helps us personalise offers and the occasional birthday treat."
                action={
                    !editing && (
                        <button className={btnOutline} onClick={() => setEditing(true)}>
                            <Pencil size={13} /> Edit
                        </button>
                    )
                }
            >
                {saved && (
                    <div className="mb-5">
                        <Notice tone="success">Your details have been saved.</Notice>
                    </div>
                )}

                {!editing ? (
                    <div className="space-y-8">
                        <Group title="Personal details">
                            <Detail label="First name" value={profile.firstName} />
                            <Detail label="Last name" value={profile.lastName} />
                            <Detail
                                label="Date of birth"
                                value={profile.dob ? `${formatDate(profile.dob)}${age !== null ? ` · ${age} yrs` : ""}` : ""}
                            />
                            <Detail label="Gender" value={labelOf(GENDERS, profile.gender)} />
                            <Detail label="WhatsApp" value={profile.whatsapp} />
                        </Group>
                        <Group title="Preferences">
                            <Detail label="How you found us" value={labelOf(REFERRAL, profile.referral)} />
                        </Group>
                    </div>
                ) : (
                    <form onSubmit={onSubmit} noValidate className="space-y-8">
                        {/* Personal */}
                        <fieldset>
                            <legend className="font-display text-lg text-olive mb-4">Personal details</legend>
                            <div className="grid gap-5 sm:grid-cols-2">
                                <Field label="First name *" htmlFor="firstName" error={errors.firstName}>
                                    <input id="firstName" className={inputCls} autoComplete="given-name"
                                        value={form.firstName} onChange={(e) => set("firstName", e.target.value)} />
                                </Field>
                                <Field label="Last name" htmlFor="lastName">
                                    <input id="lastName" className={inputCls} autoComplete="family-name"
                                        value={form.lastName} onChange={(e) => set("lastName", e.target.value)} />
                                </Field>
                                <Field
                                    label="Date of birth"
                                    htmlFor="dob"
                                    error={errors.dob}
                                    hint={form.dob && ageFromDob(form.dob) !== null ? `Age: ${ageFromDob(form.dob)}` : "We may send you a birthday treat 🎂"}
                                >
                                    <input id="dob" type="date" className={inputCls} max={todayIso()} autoComplete="bday"
                                        value={form.dob} onChange={(e) => set("dob", e.target.value)} />
                                </Field>
                                <Field label="Gender" htmlFor="gender">
                                    <select id="gender" className={inputCls}
                                        value={form.gender} onChange={(e) => set("gender", e.target.value as Gender | "")}>
                                        <option value="">Select…</option>
                                        {GENDERS.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
                                    </select>
                                </Field>
                                <Field label="WhatsApp number" htmlFor="whatsapp" error={errors.whatsapp} hint="For order updates and offers on WhatsApp.">
                                    <div className="flex">
                                        <span className="inline-flex items-center px-4 rounded-l-2xl border border-r-0 border-wheat bg-wheat/30 text-sm text-ink/70">
                                            +91
                                        </span>
                                        <input id="whatsapp" type="tel" inputMode="numeric" maxLength={14} placeholder="98765 43210"
                                            className={`${inputCls} rounded-l-none`}
                                            value={form.whatsapp} onChange={(e) => set("whatsapp", e.target.value)} />
                                    </div>
                                    {profile.phone && !form.whatsapp && (
                                        <button type="button" className={`${btnText} mt-2`}
                                            onClick={() => set("whatsapp", profile.phone!.replace(/^\+91/, ""))}>
                                            Use {profile.phone}
                                        </button>
                                    )}
                                </Field>
                            </div>
                        </fieldset>

                        {/* Preferences */}
                        <fieldset>
                            <legend className="font-display text-lg text-olive mb-4">Preferences</legend>
                            <div className="grid gap-5 sm:grid-cols-2">
                                <Field label="How did you hear about us?" htmlFor="referral">
                                    <select id="referral" className={inputCls}
                                        value={form.referral} onChange={(e) => set("referral", e.target.value)}>
                                        <option value="">Select…</option>
                                        {REFERRAL.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
                                    </select>
                                </Field>
                            </div>
                        </fieldset>

                        {mutation.isError && (
                            <Notice tone="error">
                                {(mutation.error as Error)?.message || "Couldn't save your details. Please try again."}
                            </Notice>
                        )}

                        <div className="flex flex-wrap items-center gap-4">
                            <button type="submit" className={btnPrimary} disabled={mutation.isPending}>
                                {mutation.isPending ? "Saving…" : "Save changes"}
                            </button>
                            <button type="button" className={btnText} disabled={mutation.isPending} onClick={cancel}>
                                Cancel
                            </button>
                        </div>
                    </form>
                )}
            </Card>

            <Card title="Login & contact" subtitle="This is how you sign in and how we reach you about orders.">
                <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2 text-sm">
                    <Detail label="Email" value={profile.email ?? ""} breakAll />
                    <Detail label="Phone" value={profile.phone ?? ""} />
                    <Detail label="Member since" value={formatDate(profile.createdAt)} />
                </dl>
                <p className="mt-5 text-xs text-ink/55">
                    Your email is your login, so it can't be changed here. Delivery phone numbers are saved with each
                    address. To change your login email, please{" "}
                    <a href="/contact" className="text-olive font-semibold hover:underline">contact us</a>.
                </p>
            </Card>
        </div>
    );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
    return (
        <div>
            <p className="font-display text-lg text-olive mb-4">{title}</p>
            <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2 text-sm">{children}</dl>
        </div>
    );
}

function Detail({
    label,
    value,
    breakAll,
    className = "",
}: {
    label: string;
    value: string;
    breakAll?: boolean;
    className?: string;
}) {
    return (
        <div className={className}>
            <dt className="text-ink/50 text-[11px] uppercase tracking-[0.15em]">{label}</dt>
            <dd className={`mt-1 font-semibold ${breakAll ? "break-all" : ""} ${value ? "text-ink" : "text-ink/35 font-normal"}`}>
                {value || "Not added"}
            </dd>
        </div>
    );
}