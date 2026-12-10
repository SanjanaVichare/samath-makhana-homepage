import { useEffect, useRef, useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { MapPin, Plus, Star } from "lucide-react";

import {
    createAddress,
    deleteAddress,
    setDefaultAddress,
    toE164India,
    updateAddress,
    type Address,
    type AddressInput,
    type Profile,
} from "@/lib/shopify/account";
import { INDIA_STATES, stateName } from "@/lib/shopify/indiaStates";
import { isValidPinFormat, lookupPincode, type PincodeResult } from "@/lib/pincode";
import { Card, Field, Notice, Pill, btnOutline, btnPrimary, btnText, inputCls } from "./ui";

type Mode = { kind: "list" } | { kind: "new" } | { kind: "edit"; address: Address };

export default function AddressBook({ profile }: { profile: Profile }) {
    const qc = useQueryClient();
    const [mode, setMode] = useState<Mode>({ kind: "list" });
    const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
    const [flash, setFlash] = useState<string | null>(null);

    const refresh = () => qc.invalidateQueries({ queryKey: ["account-profile"] });
    const showFlash = (msg: string) => {
        setFlash(msg);
        setTimeout(() => setFlash(null), 4000);
    };

    const makeDefault = useMutation({
        mutationFn: setDefaultAddress,
        onSuccess: async () => {
            await refresh();
            showFlash("Default address updated.");
        },
    });

    const remove = useMutation({
        mutationFn: deleteAddress,
        onSuccess: async () => {
            setConfirmDelete(null);
            await refresh();
            showFlash("Address removed.");
        },
    });

    // Default address first.
    const addresses = [...profile.addresses].sort(
        (a, b) => Number(b.id === profile.defaultAddressId) - Number(a.id === profile.defaultAddressId),
    );

    if (mode.kind !== "list") {
        return (
            <AddressForm
                profile={profile}
                address={mode.kind === "edit" ? mode.address : undefined}
                isDefault={mode.kind === "edit" ? mode.address.id === profile.defaultAddressId : addresses.length === 0}
                onDone={async (msg) => {
                    await refresh();
                    setMode({ kind: "list" });
                    if (msg) showFlash(msg);
                }}
                onCancel={() => setMode({ kind: "list" })}
            />
        );
    }

    const busyError = (makeDefault.error || remove.error) as Error | null;

    return (
        <Card
            title="Saved addresses"
            subtitle="Save your delivery addresses for a faster checkout."
            action={
                addresses.length > 0 && (
                    <button className={btnOutline} onClick={() => setMode({ kind: "new" })}>
                        <Plus size={14} /> Add address
                    </button>
                )
            }
        >
            {flash && (
                <div className="mb-5">
                    <Notice tone="success">{flash}</Notice>
                </div>
            )}
            {busyError && (
                <div className="mb-5">
                    <Notice tone="error">{busyError.message || "Something went wrong. Please try again."}</Notice>
                </div>
            )}

            {addresses.length === 0 ? (
                <div className="text-center py-10">
                    <MapPin className="mx-auto text-olive/60" size={32} strokeWidth={1.4} />
                    <p className="mt-3 text-ink/65">You haven't saved any addresses yet.</p>
                    <button className={`${btnPrimary} mt-5`} onClick={() => setMode({ kind: "new" })}>
                        <Plus size={14} /> Add your first address
                    </button>
                </div>
            ) : (
                <ul className="grid gap-4 md:grid-cols-2">
                    {addresses.map((a) => {
                        const isDefault = a.id === profile.defaultAddressId;
                        const pendingDefault = makeDefault.isPending && makeDefault.variables === a.id;
                        const pendingDelete = remove.isPending && remove.variables === a.id;
                        return (
                            <li
                                key={a.id}
                                className={`rounded-3xl border p-5 flex flex-col ${isDefault ? "border-olive/50 bg-olive/[0.03]" : "border-wheat"
                                    }`}
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <p className="font-semibold text-olive">
                                        {[a.firstName, a.lastName].filter(Boolean).join(" ") || "Address"}
                                    </p>
                                    {isDefault && (
                                        <Pill tone="good">
                                            <Star size={10} className="mr-1 fill-current" /> Default
                                        </Pill>
                                    )}
                                </div>
                                <address className="mt-2 not-italic text-sm text-ink/70 leading-relaxed flex-1">
                                    {a.company && <span className="block">{a.company}</span>}
                                    <span className="block">{a.address1}</span>
                                    {a.address2 && <span className="block">{a.address2}</span>}
                                    <span className="block">
                                        {[a.city, stateName(a.zoneCode), a.zip].filter(Boolean).join(", ")}
                                    </span>
                                    {a.phoneNumber && <span className="block mt-1">📞 {a.phoneNumber}</span>}
                                </address>

                                {confirmDelete === a.id ? (
                                    <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
                                        <span className="text-ink/70">Delete this address?</span>
                                        <button
                                            className="text-xs font-semibold uppercase tracking-[0.15em] text-red-600 hover:underline"
                                            disabled={pendingDelete}
                                            onClick={() => remove.mutate(a.id)}
                                        >
                                            {pendingDelete ? "Deleting…" : "Yes, delete"}
                                        </button>
                                        <button className={btnText} onClick={() => setConfirmDelete(null)}>
                                            Keep
                                        </button>
                                    </div>
                                ) : (
                                    <div className="mt-4 flex flex-wrap gap-4">
                                        <button className={btnText} onClick={() => setMode({ kind: "edit", address: a })}>
                                            Edit
                                        </button>
                                        <button
                                            className="text-xs uppercase tracking-[0.15em] font-semibold text-ink/50 hover:text-red-600"
                                            onClick={() => setConfirmDelete(a.id)}
                                        >
                                            Delete
                                        </button>
                                        {!isDefault && (
                                            <button
                                                className={btnText}
                                                disabled={pendingDefault}
                                                onClick={() => makeDefault.mutate(a.id)}
                                            >
                                                {pendingDefault ? "Saving…" : "Set as default"}
                                            </button>
                                        )}
                                    </div>
                                )}
                            </li>
                        );
                    })}
                </ul>
            )}
        </Card>
    );
}

/* ------------------------------------------------------------------------- */

type FormState = Omit<AddressInput, "territoryCode"> & { makeDefault: boolean };
type Errors = Partial<Record<keyof FormState, string>>;

type PinState = { status: "idle" } | { status: "loading" } | PincodeResult;

function validate(f: FormState, pin: PinState): Errors {
    const e: Errors = {};
    if (!f.firstName.trim()) e.firstName = "Required";
    if (!f.address1.trim()) e.address1 = "Please enter your house / flat and street.";
    if (!f.city.trim()) e.city = "Required";
    if (!f.zoneCode) e.zoneCode = "Please choose a state.";
    if (!isValidPinFormat(f.zip.trim())) e.zip = "Enter a valid 6-digit PIN code.";
    else if (pin.status === "invalid") e.zip = "This PIN code doesn't exist. Please check it.";
    else if (pin.status === "ok" && pin.stateCode && f.zoneCode && f.zoneCode !== pin.stateCode) {
        e.zoneCode = `PIN ${f.zip} is in ${pin.stateName}. Please check the PIN or state.`;
    }
    const phone = (f.phoneNumber ?? "").replace(/\D/g, "").replace(/^(91|0)/, "");
    if (!phone) e.phoneNumber = "We need a phone number for delivery.";
    else if (!/^[6-9]\d{9}$/.test(phone)) e.phoneNumber = "Enter a valid 10-digit mobile number.";
    return e;
}

function AddressForm({
    profile,
    address,
    isDefault,
    onDone,
    onCancel,
}: {
    profile: Profile;
    address?: Address;
    isDefault: boolean;
    onDone: (msg?: string) => void;
    onCancel: () => void;
}) {
    const [form, setForm] = useState<FormState>({
        firstName: address?.firstName ?? profile.firstName ?? "",
        lastName: address?.lastName ?? profile.lastName ?? "",
        company: address?.company ?? "",
        address1: address?.address1 ?? "",
        address2: address?.address2 ?? "",
        city: address?.city ?? "",
        zoneCode: address?.zoneCode ?? "",
        zip: address?.zip ?? "",
        phoneNumber: (address?.phoneNumber ?? profile.phone ?? "").replace(/^\+91/, ""),
        makeDefault: isDefault,
    });
    const [errors, setErrors] = useState<Errors>({});
    const [pin, setPin] = useState<PinState>({ status: "idle" });
    // When editing, don't overwrite the saved city/state just for opening the form.
    const untouchedZip = useRef<string | null>(address?.zip ?? null);

    useEffect(() => {
        const zip = form.zip.trim();
        if (!isValidPinFormat(zip)) {
            setPin({ status: "idle" });
            return;
        }
        let cancelled = false;
        setPin({ status: "loading" });
        lookupPincode(zip).then((r) => {
            if (cancelled) return;
            setPin(r);
            if (r.status === "ok" && zip !== untouchedZip.current) {
                setForm((f) => ({
                    ...f,
                    city: r.city || f.city,
                    zoneCode: r.stateCode ?? f.zoneCode,
                }));
                setErrors((e) => ({ ...e, city: undefined, zoneCode: undefined, zip: undefined }));
            }
            if (r.status === "invalid") {
                setErrors((e) => ({ ...e, zip: "This PIN code doesn't exist. Please check it." }));
            }
        });
        return () => {
            cancelled = true;
        };
    }, [form.zip]);

    const save = useMutation({
        mutationFn: async (f: FormState) => {
            const { makeDefault, ...rest } = f;
            const input: AddressInput = {
                ...rest,
                territoryCode: "IN",
                phoneNumber: toE164India(f.phoneNumber ?? ""),
            };
            if (address) await updateAddress(address.id, input, makeDefault);
            else await createAddress(input, makeDefault);
        },
        onSuccess: () => onDone(address ? "Address updated." : "Address added."),
    });

    const set = <K extends keyof FormState>(k: K, v: FormState[K]) => {
        setForm((f) => ({ ...f, [k]: v }));
        if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
    };

    const onSubmit = (e: FormEvent) => {
        e.preventDefault();
        const errs = validate(form, pin);
        setErrors(errs);
        if (Object.values(errs).some(Boolean)) return;
        save.mutate(form);
    };

    return (
        <Card title={address ? "Edit address" : "Add a new address"} subtitle="We currently deliver within India.">
            <form onSubmit={onSubmit} noValidate className="space-y-5">
                <div className="grid gap-5 sm:grid-cols-2">
                    <Field label="First name *" htmlFor="a-first" error={errors.firstName}>
                        <input id="a-first" className={inputCls} autoComplete="given-name"
                            value={form.firstName} onChange={(e) => set("firstName", e.target.value)} />
                    </Field>
                    <Field label="Last name" htmlFor="a-last">
                        <input id="a-last" className={inputCls} autoComplete="family-name"
                            value={form.lastName} onChange={(e) => set("lastName", e.target.value)} />
                    </Field>

                    <Field label="Mobile number *" htmlFor="a-phone" error={errors.phoneNumber} hint="For delivery updates only.">
                        <div className="flex">
                            <span className="inline-flex items-center px-4 rounded-l-2xl border border-r-0 border-wheat bg-wheat/30 text-sm text-ink/70">
                                +91
                            </span>
                            <input id="a-phone" type="tel" inputMode="numeric" className={`${inputCls} rounded-l-none`}
                                autoComplete="tel-national" placeholder="98765 43210" maxLength={14}
                                value={form.phoneNumber} onChange={(e) => set("phoneNumber", e.target.value)} />
                        </div>
                    </Field>
                    <Field label="Company (optional)" htmlFor="a-company">
                        <input id="a-company" className={inputCls} autoComplete="organization"
                            value={form.company} onChange={(e) => set("company", e.target.value)} />
                    </Field>

                    <Field
                        label="PIN code *"
                        htmlFor="a-zip"
                        error={errors.zip}
                        hint={
                            pin.status === "loading"
                                ? "Checking PIN code…"
                                : pin.status === "ok"
                                    ? `📍 ${pin.city}, ${pin.stateName}`
                                    : pin.status === "unavailable"
                                        ? "Couldn't check this PIN right now. Please fill in city and state."
                                        : "City and state fill in automatically."
                        }
                    >
                        <input id="a-zip" inputMode="numeric" maxLength={6} className={inputCls} autoComplete="postal-code"
                            placeholder="e.g. 400069"
                            value={form.zip}
                            onChange={(e) => {
                                untouchedZip.current = null;
                                set("zip", e.target.value.replace(/\D/g, ""));
                            }} />
                    </Field>
                    <Field label="City / Town *" htmlFor="a-city" error={errors.city}>
                        <input id="a-city" className={inputCls} autoComplete="address-level2"
                            value={form.city} onChange={(e) => set("city", e.target.value)} />
                    </Field>
                    <Field label="State *" htmlFor="a-state" error={errors.zoneCode}>
                        <select id="a-state" className={inputCls} autoComplete="address-level1"
                            value={form.zoneCode} onChange={(e) => set("zoneCode", e.target.value)}>
                            <option value="">Select state…</option>
                            {INDIA_STATES.map((s) => (
                                <option key={s.code} value={s.code}>{s.name}</option>
                            ))}
                        </select>
                    </Field>
                    <Field label="Country">
                        <input className={inputCls} value="India" disabled />
                    </Field>

                    <Field label="Flat, house no., building *" htmlFor="a-1" error={errors.address1} className="sm:col-span-2">
                        <input id="a-1" className={inputCls} autoComplete="address-line1"
                            value={form.address1} onChange={(e) => set("address1", e.target.value)} />
                    </Field>
                    <Field
                        label="Area, street, landmark"
                        htmlFor="a-2"
                        className="sm:col-span-2"
                        hint={pin.status === "ok" && pin.areas.length > 1 ? "Start typing to pick your area." : undefined}
                    >
                        <input id="a-2" className={inputCls} autoComplete="address-line2" list="a-areas"
                            value={form.address2} onChange={(e) => set("address2", e.target.value)} />
                        {pin.status === "ok" && (
                            <datalist id="a-areas">
                                {pin.areas.map((a) => <option key={a} value={a} />)}
                            </datalist>
                        )}
                        {pin.status === "ok" && !form.address2 && pin.areas.length > 0 && (
                            <div className="mt-2 flex flex-wrap gap-2">
                                {pin.areas.slice(0, 5).map((a) => (
                                    <button key={a} type="button" onClick={() => set("address2", a)}
                                        className="px-3 py-1.5 rounded-full border border-wheat text-xs text-ink/70 hover:border-olive hover:text-olive">
                                        {a}
                                    </button>
                                ))}
                            </div>
                        )}
                    </Field>
                </div>

                <label className="flex items-center gap-3 text-sm text-ink/80 cursor-pointer select-none">
                    <input type="checkbox" className="w-4 h-4 accent-olive"
                        checked={form.makeDefault} onChange={(e) => set("makeDefault", e.target.checked)} />
                    Make this my default address
                </label>

                {save.isError && (
                    <Notice tone="error">{(save.error as Error)?.message || "Couldn't save this address."}</Notice>
                )}

                <div className="flex flex-wrap items-center gap-4 pt-1">
                    <button type="submit" className={btnPrimary} disabled={save.isPending}>
                        {save.isPending ? "Saving…" : address ? "Save address" : "Add address"}
                    </button>
                    <button type="button" className={btnText} onClick={onCancel} disabled={save.isPending}>
                        Cancel
                    </button>
                </div>
            </form>
        </Card>
    );
}