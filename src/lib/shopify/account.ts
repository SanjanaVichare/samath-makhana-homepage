/**
 * Account helpers for the Shopify Customer Account API:
 * profile (name, date of birth, gender), address book and detailed orders.
 *
 * 👉 SETUP: change this import to the GraphQL helper that `getOrders()` in
 *    ./customer already uses. It must be shaped like:
 *      (query: string, variables?: Record<string, unknown>) => Promise<data>
 *    and add the customer's access token.
 */
import { shopifyCustomerQuery as customerAccountFetch } from "./customer";

/* ----------------------------------------------------------------------------
 * Types
 * ------------------------------------------------------------------------- */

export type Money = { amount: string; currencyCode: string };

export type Address = {
    id: string;
    firstName: string | null;
    lastName: string | null;
    company: string | null;
    address1: string | null;
    address2: string | null;
    city: string | null;
    zoneCode: string | null;
    territoryCode: string | null;
    zip: string | null;
    phoneNumber: string | null;
    formatted: string[];
};

export type AddressInput = {
    firstName: string;
    lastName: string;
    company?: string;
    address1: string;
    address2?: string;
    city: string;
    zoneCode: string;
    territoryCode: string;
    zip: string;
    phoneNumber?: string;
};

export type Gender = "female" | "male" | "non_binary" | "prefer_not_to_say";

/** Extra profile fields stored as customer metafields. */
export type ProfileExtras = {
    dob: string; // YYYY-MM-DD or ""
    gender: Gender | "";
    whatsapp: string; // +91XXXXXXXXXX or ""
    referral: string;
};

export type Profile = ProfileExtras & {
    id: string;
    firstName: string;
    lastName: string;
    displayName: string;
    email: string | null;
    phone: string | null;
    createdAt: string | null;
    defaultAddressId: string | null;
    addresses: Address[];
};

export type OrderLine = {
    title: string;
    variantTitle: string | null;
    quantity: number;
    image: { url: string; altText: string | null } | null;
    totalPrice: Money | null;
};

export type OrderDetail = {
    id: string;
    name: string;
    processedAt: string;
    cancelledAt: string | null;
    financialStatus: string | null;
    statusPageUrl: string | null;
    totalPrice: Money;
    shippingAddress: { formatted: string[] } | null;
    lineItems: OrderLine[];
};

/* Customer metafields behind the extra profile fields. Each definition must
 * exist in Shopify admin (Settings → Metafields and metaobjects → Customers)
 * with the same namespace.key and type, and Customer Account API access set
 * to "Read and write". */
export const PROFILE_METAFIELDS: Record<
    keyof ProfileExtras,
    { namespace: string; key: string; type: string }
> = {
    dob: { namespace: "custom", key: "date_of_birth", type: "date" },
    gender: { namespace: "custom", key: "gender", type: "single_line_text_field" },
    whatsapp: { namespace: "custom", key: "whatsapp_number", type: "single_line_text_field" },
    referral: { namespace: "custom", key: "referral_source", type: "single_line_text_field" },
};

const EXTRA_KEYS = Object.keys(PROFILE_METAFIELDS) as (keyof ProfileExtras)[];

/** Metafield value as the string Shopify expects ("" = empty). */
function toMetafieldValue(_k: keyof ProfileExtras, v: ProfileExtras[keyof ProfileExtras]) {
    return String(v ?? "").trim();
}

function friendlyMetafieldError(message: string) {
    if (/namespace and key|not allowed|access denied/i.test(message)) {
        return (
            "Some profile fields aren't set up in Shopify yet. In Shopify admin go to Settings → " +
            "Metafields and metaobjects → Customers and make sure every field exists with " +
            "Customer Account API access set to Read and write."
        );
    }
    return message;
}

type UserError = { field?: string[] | null; message: string };

function throwIfErrors(errors?: UserError[] | null) {
    if (errors && errors.length) {
        throw new Error(errors.map((e) => e.message).join(" "));
    }
}

/* ----------------------------------------------------------------------------
 * Profile + addresses
 * ------------------------------------------------------------------------- */

const ADDRESS_FIELDS = `
  id firstName lastName company address1 address2 city
  zoneCode territoryCode zip phoneNumber formatted
`;

const PROFILE_QUERY = `
  query AccountProfile {
    customer {
      id
      firstName
      lastName
      displayName
      creationDate
      emailAddress { emailAddress }
      phoneNumber { phoneNumber }
      ${EXTRA_KEYS.map(
    (k) =>
        `${k}: metafield(namespace: "${PROFILE_METAFIELDS[k].namespace}", key: "${PROFILE_METAFIELDS[k].key}") { value }`,
).join("\n      ")}
      defaultAddress { id }
      addresses(first: 25) { nodes { ${ADDRESS_FIELDS} } }
    }
  }
`;

export async function getProfile(): Promise<Profile> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const data = await customerAccountFetch<{ customer: any }>(PROFILE_QUERY);
    const c = data.customer;
    return {
        id: c.id,
        firstName: c.firstName ?? "",
        lastName: c.lastName ?? "",
        displayName: c.displayName ?? "",
        email: c.emailAddress?.emailAddress ?? null,
        phone: c.phoneNumber?.phoneNumber ?? null,
        createdAt: c.creationDate ?? null,
        dob: c.dob?.value ?? "",
        gender: (c.gender?.value as Gender) ?? "",
        whatsapp: c.whatsapp?.value ?? "",
        referral: c.referral?.value ?? "",
        defaultAddressId: c.defaultAddress?.id ?? null,
        addresses: c.addresses?.nodes ?? [],
    };
}

const UPDATE_NAME = `
  mutation AccountUpdateName($input: CustomerUpdateInput!) {
    customerUpdate(input: $input) {
      customer { id }
      userErrors { field message }
    }
  }
`;

const SET_METAFIELDS = `
  mutation AccountSetMetafields($metafields: [MetafieldsSetInput!]!) {
    metafieldsSet(metafields: $metafields) {
      metafields { key value }
      userErrors { field message }
    }
  }
`;

const DELETE_METAFIELDS = `
  mutation AccountDeleteMetafields($metafields: [MetafieldIdentifierInput!]!) {
    metafieldsDelete(metafields: $metafields) {
      deletedMetafields { key }
      userErrors { field message }
    }
  }
`;

export type ProfileUpdate = ProfileExtras & { firstName: string; lastName: string };

/**
 * Saves the name, then sets every filled-in extra field and deletes the ones
 * the customer emptied. Only fields that actually changed are sent.
 */
export async function updateProfile(current: Profile, input: ProfileUpdate) {
    if (input.firstName.trim() !== current.firstName || input.lastName.trim() !== current.lastName) {
        const res = await customerAccountFetch<{
            customerUpdate: { userErrors: UserError[] };
        }>(UPDATE_NAME, {
            input: { firstName: input.firstName.trim(), lastName: input.lastName.trim() },
        });
        throwIfErrors(res.customerUpdate.userErrors);
    }

    const toSet: Record<string, string>[] = [];
    const toDelete: Record<string, string>[] = [];

    for (const k of EXTRA_KEYS) {
        const next = toMetafieldValue(k, input[k]);
        const prev = toMetafieldValue(k, current[k]);
        if (next === prev) continue;
        const { namespace, key, type } = PROFILE_METAFIELDS[k];
        if (next) toSet.push({ ownerId: current.id, namespace, key, type, value: next });
        else toDelete.push({ ownerId: current.id, namespace, key });
    }

    try {
        if (toSet.length) {
            const mf = await customerAccountFetch<{
                metafieldsSet: { userErrors: UserError[] };
            }>(SET_METAFIELDS, { metafields: toSet });
            throwIfErrors(mf.metafieldsSet.userErrors);
        }
        if (toDelete.length) {
            const del = await customerAccountFetch<{
                metafieldsDelete: { userErrors: UserError[] };
            }>(DELETE_METAFIELDS, { metafields: toDelete });
            throwIfErrors(del.metafieldsDelete.userErrors);
        }
    } catch (e) {
        throw new Error(friendlyMetafieldError((e as Error).message));
    }
}

const CREATE_ADDRESS = `
  mutation AccountAddressCreate($address: CustomerAddressInput!, $defaultAddress: Boolean) {
    customerAddressCreate(address: $address, defaultAddress: $defaultAddress) {
      customerAddress { id }
      userErrors { field message }
    }
  }
`;

const UPDATE_ADDRESS = `
  mutation AccountAddressUpdate($addressId: ID!, $address: CustomerAddressInput, $defaultAddress: Boolean) {
    customerAddressUpdate(addressId: $addressId, address: $address, defaultAddress: $defaultAddress) {
      customerAddress { id }
      userErrors { field message }
    }
  }
`;

const DELETE_ADDRESS = `
  mutation AccountAddressDelete($addressId: ID!) {
    customerAddressDelete(addressId: $addressId) {
      deletedAddressId
      userErrors { field message }
    }
  }
`;

function cleanAddress(a: AddressInput) {
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(a)) {
        const t = typeof v === "string" ? v.trim() : v;
        if (t) out[k] = t as string;
    }
    return out;
}

export async function createAddress(address: AddressInput, makeDefault: boolean) {
    const res = await customerAccountFetch<{
        customerAddressCreate: { userErrors: UserError[] };
    }>(CREATE_ADDRESS, { address: cleanAddress(address), defaultAddress: makeDefault });
    throwIfErrors(res.customerAddressCreate.userErrors);
}

export async function updateAddress(id: string, address: AddressInput, makeDefault: boolean) {
    const res = await customerAccountFetch<{
        customerAddressUpdate: { userErrors: UserError[] };
    }>(UPDATE_ADDRESS, {
        addressId: id,
        address: cleanAddress(address),
        defaultAddress: makeDefault,
    });
    throwIfErrors(res.customerAddressUpdate.userErrors);
}

export async function setDefaultAddress(id: string) {
    const res = await customerAccountFetch<{
        customerAddressUpdate: { userErrors: UserError[] };
    }>(UPDATE_ADDRESS, { addressId: id, defaultAddress: true });
    throwIfErrors(res.customerAddressUpdate.userErrors);
}

export async function deleteAddress(id: string) {
    const res = await customerAccountFetch<{
        customerAddressDelete: { userErrors: UserError[] };
    }>(DELETE_ADDRESS, { addressId: id });
    throwIfErrors(res.customerAddressDelete.userErrors);
}

/* ----------------------------------------------------------------------------
 * Orders with line items
 * ------------------------------------------------------------------------- */

const ORDERS_QUERY = `
  query AccountOrders($first: Int!) {
    customer {
      orders(first: $first, sortKey: PROCESSED_AT, reverse: true) {
        nodes {
          id
          name
          processedAt
          cancelledAt
          financialStatus
          statusPageUrl
          totalPrice { amount currencyCode }
          shippingAddress { formatted }
          lineItems(first: 20) {
            nodes {
              title
              variantTitle
              quantity
              image { url altText }
              totalPrice { amount currencyCode }
            }
          }
        }
      }
    }
  }
`;

export async function getOrdersDetailed(first = 30): Promise<OrderDetail[]> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const data = await customerAccountFetch<{ customer: any }>(ORDERS_QUERY, { first });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (data.customer?.orders?.nodes ?? []).map((o: any) => ({
        ...o,
        lineItems: o.lineItems?.nodes ?? [],
    }));
}

/* ----------------------------------------------------------------------------
 * Formatting helpers
 * ------------------------------------------------------------------------- */

export function formatMoney(m?: Money | null) {
    if (!m) return "";
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: m.currencyCode,
        maximumFractionDigits: 2,
    }).format(Number(m.amount));
}

export function formatDate(iso?: string | null) {
    if (!iso) return "";
    return new Date(iso).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
    });
}

export function ageFromDob(dob?: string | null) {
    if (!dob) return null;
    const d = new Date(dob);
    if (Number.isNaN(d.getTime())) return null;
    const now = new Date();
    let age = now.getFullYear() - d.getFullYear();
    const m = now.getMonth() - d.getMonth();
    if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age--;
    return age;
}

/** Turns a 10-digit Indian number into +91XXXXXXXXXX; leaves +-prefixed numbers alone. */
export function toE164India(raw: string) {
    const digits = raw.replace(/[^\d+]/g, "");
    if (!digits) return "";
    if (digits.startsWith("+")) return digits;
    const d = digits.replace(/^0+/, "");
    if (d.length === 10) return `+91${d}`;
    if (d.length === 12 && d.startsWith("91")) return `+${d}`;
    return digits;
}