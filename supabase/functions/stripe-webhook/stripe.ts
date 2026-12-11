// Stripe webhook helpers with no dependencies, so the same code runs in the
// edge function (Deno) and in the unit tests (Node).

const encoder = new TextEncoder();

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer), (b) => b.toString(16).padStart(2, "0")).join("");
}

function equalInConstantTime(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

// Checks the Stripe-Signature header: "t=<unix time>,v1=<hex HMAC-SHA256 of
// `${t}.${payload}` with the endpoint's signing secret>". Several v1 entries
// can be present while a secret is being rolled. An event older (or newer)
// than the tolerance is refused, so a captured request cannot be replayed.
export async function verifyStripeSignature(
  payload: string,
  header: string | null,
  secret: string,
  nowSeconds: number,
  toleranceSeconds = 300
): Promise<boolean> {
  if (!header || !secret) return false;
  let timestamp = "";
  const signatures: string[] = [];
  for (const part of header.split(",")) {
    const [key, value] = part.split("=", 2);
    if (key?.trim() === "t") timestamp = (value ?? "").trim();
    if (key?.trim() === "v1" && value) signatures.push(value.trim());
  }
  const t = Number(timestamp);
  if (!timestamp || !Number.isInteger(t) || signatures.length === 0) return false;
  if (Math.abs(nowSeconds - t) > toleranceSeconds) return false;

  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const expected = toHex(await crypto.subtle.sign("HMAC", key, encoder.encode(`${timestamp}.${payload}`)));
  return signatures.some((s) => equalInConstantTime(s, expected));
}

export interface SubscriptionFields {
  status: string;
  priceId: string | null;
  customerId: string | null;
  currentPeriodEnd: string | null;
}

// The fields the database keeps from a Stripe subscription object. The period
// end moved from the subscription to its items in newer Stripe API versions,
// so both places are read.
export function subscriptionFields(sub: Record<string, unknown>): SubscriptionFields {
  const items = (sub.items as { data?: Record<string, unknown>[] } | undefined)?.data ?? [];
  const item = items[0] ?? {};
  const price = item.price as { id?: string } | undefined;
  const customer = sub.customer as string | { id?: string } | undefined;
  const periodEnd = (sub.current_period_end ?? item.current_period_end) as number | undefined;
  return {
    status: String(sub.status ?? ""),
    priceId: price?.id ?? null,
    customerId: typeof customer === "string" ? customer : customer?.id ?? null,
    currentPeriodEnd: typeof periodEnd === "number" ? new Date(periodEnd * 1000).toISOString() : null,
  };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// The account a Checkout Session belongs to: the dashboard adds the account's
// id to the Payment Link as client_reference_id.
export function accountIdFromCheckout(session: Record<string, unknown>): string | null {
  const id = session.client_reference_id;
  return typeof id === "string" && UUID.test(id) ? id.toLowerCase() : null;
}
