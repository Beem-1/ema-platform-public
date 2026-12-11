// Receives Stripe's webhook events and keeps public.subscriptions up to date.
// Only used when billing is on (see the README, "Billing for a hosted
// installation"). Every request must carry a valid Stripe signature, and the
// subscription's state is always read back from Stripe's API, so the order in
// which events arrive does not matter and a forged event changes nothing.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { accountIdFromCheckout, subscriptionFields, verifyStripeSignature } from "./stripe.ts";

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const webhookSecret = Deno.env.get("STRIPE_WEBHOOK_SECRET") ?? "";
const stripeKey = Deno.env.get("STRIPE_SECRET_KEY") ?? "";

// A secret key (sb_secret_...) from SUPABASE_SECRET_KEYS, preferring one named
// "billing", then "default", then any.
function secretKey(): string {
  try {
    const keys = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}") as Record<string, string>;
    const name = ["billing", "default"].find((n) => keys[n]) ?? Object.keys(keys)[0];
    if (name && keys[name]) return keys[name];
  } catch {
    // Not set or not JSON: use the legacy key below.
  }
  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
}
const supabase = createClient(supabaseUrl, secretKey());

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

async function fetchSubscription(id: string): Promise<Record<string, unknown>> {
  const res = await fetch(`https://api.stripe.com/v1/subscriptions/${encodeURIComponent(id)}`, {
    headers: { Authorization: `Bearer ${stripeKey}` },
  });
  if (!res.ok) throw new Error(`Stripe returned ${res.status} for subscription ${id}`);
  return await res.json();
}

async function planForPrice(priceId: string | null): Promise<string | null> {
  if (!priceId) return null;
  const { data, error } = await supabase.from("plans").select("id").eq("stripe_price_id", priceId).maybeSingle();
  if (error) throw error;
  if (!data) console.warn(`stripe-webhook: no plan has the Stripe price ${priceId}`);
  return data?.id ?? null;
}

// Writes the subscription's current state from Stripe to the account's row.
async function syncSubscription(userId: string, subscriptionId: string) {
  const fields = subscriptionFields(await fetchSubscription(subscriptionId));
  const { error } = await supabase.from("subscriptions").upsert({
    user_id: userId,
    plan_id: await planForPrice(fields.priceId),
    status: fields.status,
    stripe_customer_id: fields.customerId,
    stripe_subscription_id: subscriptionId,
    current_period_end: fields.currentPeriodEnd,
    updated_at: new Date().toISOString(),
  });
  if (error) throw error;
  console.log(`stripe-webhook: account ${userId} is now ${fields.status}`);
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json(405, { error: "Method not allowed" });
  if (!webhookSecret || !stripeKey) {
    console.error("stripe-webhook: STRIPE_WEBHOOK_SECRET or STRIPE_SECRET_KEY is not set");
    return json(500, { error: "Not configured" });
  }

  const payload = await req.text();
  const valid = await verifyStripeSignature(
    payload,
    req.headers.get("stripe-signature"),
    webhookSecret,
    Math.floor(Date.now() / 1000)
  );
  if (!valid) return json(400, { error: "Invalid signature" });

  try {
    const event = JSON.parse(payload) as { type: string; data: { object: Record<string, unknown> } };
    const object = event.data.object;

    if (event.type === "checkout.session.completed") {
      const userId = accountIdFromCheckout(object);
      const subscriptionId = typeof object.subscription === "string" ? object.subscription : null;
      if (!userId || !subscriptionId) {
        console.warn("stripe-webhook: checkout without an account id or a subscription; ignored");
        return json(200, { received: true });
      }
      await syncSubscription(userId, subscriptionId);
    } else if (event.type.startsWith("customer.subscription.")) {
      const subscriptionId = String(object.id ?? "");
      const { data: row, error } = await supabase
        .from("subscriptions")
        .select("user_id")
        .eq("stripe_subscription_id", subscriptionId)
        .maybeSingle();
      if (error) throw error;
      // Not linked to an account yet: its checkout event links it.
      if (row) await syncSubscription(row.user_id, subscriptionId);
    }
    return json(200, { received: true });
  } catch (error) {
    // Details go to the function's log. A 500 makes Stripe retry the event.
    console.error("stripe-webhook:", error);
    return json(500, { error: "Internal error" });
  }
});
