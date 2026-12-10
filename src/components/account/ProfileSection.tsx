import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Pencil } from "lucide-react";

import {
    ageFromDob,
    formatDate,
    updateProfile,
    type Gender,
    type Profile,
} from "@/lib/shopify/account";
import { Card, Field, Notice, btnOutline, btnPrimary, btnText, inputCls } from "./ui";

const GENDERS: { value: Gender; label: string }[] = [
    { value: "female", label: "Female" },
    { value: "male", label: "Male" },
    { value: "non_binary", label: "Non-binary" },
    { value: "prefer_not_to_say", label: "Prefer not to say" },
];

const genderLabel = (g?: string | null) => GENDERS.find((x) => x.value === g)?.label ?? "";

const todayIso = () => new Date().toISOString().slice(0, 10);

type FormState = { firstName: string; lastName: string; dob: string; gender: Gender | "" };

function validate(f: FormState) {
    const errors: Partial<Record<keyof FormState, string>> = {};
    if (!f.firstName.trim()) errors.firstName = "Please enter your first name.";
    if (f.dob) {
        const age = ageFromDob(f.dob);
        if (f.dob > todayIso()) errors.dob = "Date of birth can't be in the future.";
        else if (age !== null && age < 13) errors.dob = "You need to be at least 13 to have an account.";
        else if (age !== null && age > 120) errors.dob = "Please check the year.";
    }
    return errors;
}

export default function ProfileSection({ profile }: { profile: Profile }) {
    const qc = useQueryClient();
    const [editing, setEditing] = useState(false);
    const [saved, setSaved] = useState(false);
    const initial: FormState = {
        firstName: profile.firstName,
        lastName: profile.lastName,
        dob: profile.dob ?? "",
        gender: profile.gender ?? "",
    };
    const [form, setForm] = useState<FormState>(initial);
    const [errors, setErrors] = useState<ReturnType<typeof validate>>({});

    // Keep the form in sync if the profile reloads while not editing.
    useEffect(() => {
        if (!editing) setForm(initial);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [profile, editing]);

    const mutation = useMutation({
        mutationFn: (f: FormState) => updateProfile(profile.id, f),
        onSuccess: async () => {
            await qc.invalidateQueries({ queryKey: ["account-profile"] });
            setEditing(false);
            setSaved(true);
            setTimeout(() => setSaved(false), 4000);
        },
    });

    const onSubmit = (e: FormEvent) => {
        e.preventDefault();
        const errs = validate(form);
        setErrors(errs);
        if (Object.keys(errs).length) return;
        mutation.mutate(form);
    };

    const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setForm((f) => ({ ...f, [k]: v }));
    const age = ageFromDob(profile.dob);

    return (
        <div className="space-y-6">
            <Card
                title="Personal details"
                subtitle="Used for your orders and to make your experience more personal."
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
                    <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2 text-sm">
                        <Detail label="First name" value={profile.firstName} />
                        <Detail label="Last name" value={profile.lastName} />
                        <Detail
                            label="Date of birth"
                            value={profile.dob ? `${formatDate(profile.dob)}${age !== null ? ` · ${age} yrs` : ""}` : ""}
                        />
                        <Detail label="Gender" value={genderLabel(profile.gender)} />
                    </dl>
                ) : (
                    <form onSubmit={onSubmit} noValidate className="space-y-5">
                        <div className="grid gap-5 sm:grid-cols-2">
                            <Field label="First name *" htmlFor="firstName" error={errors.firstName}>
                                <input
                                    id="firstName"
                                    className={inputCls}
                                    value={form.firstName}
                                    onChange={(e) => set("firstName", e.target.value)}
                                    autoComplete="given-name"
                                />
                            </Field>
                            <Field label="Last name" htmlFor="lastName">
                                <input
                                    id="lastName"
                                    className={inputCls}
                                    value={form.lastName}
                                    onChange={(e) => set("lastName", e.target.value)}
                                    autoComplete="family-name"
                                />
                            </Field>
                            <Field
                                label="Date of birth"
                                htmlFor="dob"
                                error={errors.dob}
                                hint={form.dob && ageFromDob(form.dob) !== null ? `Age: ${ageFromDob(form.dob)}` : "We may send you a birthday treat 🎂"}
                            >
                                <input
                                    id="dob"
                                    type="date"
                                    className={inputCls}
                                    value={form.dob}
                                    max={todayIso()}
                                    onChange={(e) => set("dob", e.target.value)}
                                    autoComplete="bday"
                                />
                            </Field>
                            <Field label="Gender" htmlFor="gender">
                                <select
                                    id="gender"
                                    className={inputCls}
                                    value={form.gender}
                                    onChange={(e) => set("gender", e.target.value as Gender | "")}
                                >
                                    <option value="">Select…</option>
                                    {GENDERS.map((g) => (
                                        <option key={g.value} value={g.value}>
                                            {g.label}
                                        </option>
                                    ))}
                                </select>
                            </Field>
                        </div>

                        {mutation.isError && (
                            <Notice tone="error">
                                {(mutation.error as Error)?.message || "Couldn't save your details. Please try again."}
                            </Notice>
                        )}

                        <div className="flex flex-wrap items-center gap-4 pt-1">
                            <button type="submit" className={btnPrimary} disabled={mutation.isPending}>
                                {mutation.isPending ? "Saving…" : "Save changes"}
                            </button>
                            <button
                                type="button"
                                className={btnText}
                                disabled={mutation.isPending}
                                onClick={() => {
                                    setForm(initial);
                                    setErrors({});
                                    mutation.reset();
                                    setEditing(false);
                                }}
                            >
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
                    Your email is your login, so it can't be changed here. To update it, please{" "}
                    <a href="/contact" className="text-olive font-semibold hover:underline">
                        contact us
                    </a>
                    .
                </p>
            </Card>
        </div>
    );
}

function Detail({ label, value, breakAll }: { label: string; value: string; breakAll?: boolean }) {
    return (
        <div>
            <dt className="text-ink/50 text-[11px] uppercase tracking-[0.15em]">{label}</dt>
            <dd className={`mt-1 font-semibold ${breakAll ? "break-all" : ""} ${value ? "text-ink" : "text-ink/35 font-normal"}`}>
                {value || "Not added"}
            </dd>
        </div>
    );
}