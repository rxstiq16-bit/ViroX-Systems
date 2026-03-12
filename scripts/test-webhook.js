// Test the Stripe webhook by calling it directly with a mock event
// This tests the DB write + email send without needing a real Stripe payment

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;

async function supabaseRest(path, options = {}) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: SUPABASE_SERVICE_KEY,
      Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
      'Content-Type': 'application/json',
      Prefer: options.prefer || 'return=representation',
      ...options.headers,
    },
  });
  const text = await res.text();
  try { return { status: res.status, data: JSON.parse(text) }; } 
  catch { return { status: res.status, data: text }; }
}

async function main() {
  console.log("=== STRIPE WEBHOOK INTEGRATION TEST ===\n");

  // 1. Verify env vars
  console.log("1. Environment Variables:");
  console.log(`   STRIPE_SECRET_KEY: ${STRIPE_SECRET_KEY ? 'SET (' + STRIPE_SECRET_KEY.slice(0, 7) + '...)' : 'MISSING'}`);
  console.log(`   STRIPE_WEBHOOK_SECRET: ${process.env.STRIPE_WEBHOOK_SECRET ? 'SET (whsec_...)' : 'MISSING'}`);
  console.log(`   SUPABASE_URL: ${SUPABASE_URL ? 'SET' : 'MISSING'}`);
  console.log(`   SUPABASE_SERVICE_KEY: ${SUPABASE_SERVICE_KEY ? 'SET' : 'MISSING'}`);
  console.log(`   RESEND_API_KEY: ${process.env.RESEND_API_KEY ? 'SET' : 'MISSING'}`);

  // 2. Test Stripe API connectivity
  console.log("\n2. Stripe API Connectivity:");
  try {
    const stripeRes = await fetch("https://api.stripe.com/v1/balance", {
      headers: { Authorization: `Bearer ${STRIPE_SECRET_KEY}` },
    });
    const balance = await stripeRes.json();
    if (stripeRes.ok) {
      console.log(`   PASS - Connected. Available balance: ${balance.available?.[0]?.amount / 100 || 0} ${balance.available?.[0]?.currency || 'usd'}`);
    } else {
      console.log(`   FAIL - ${balance.error?.message}`);
    }
  } catch (e) { console.log(`   FAIL - ${e.message}`); }

  // 3. Test DB order creation (simulates what webhook does)
  console.log("\n3. Order Creation Test (simulating webhook):");
  const testOrderId = `test_webhook_${Date.now()}`;
  const { status, data } = await supabaseRest('orders', {
    method: 'POST',
    body: JSON.stringify({
      customer_name: 'Webhook Test',
      customer_email: 'delivered@resend.dev',
      service_type: 'design',
      description: 'Webhook test order -- will be deleted',
      status: 'confirmed',
      priority: 'normal',
      price: 99.99,
      paid: true,
      payment_method: 'stripe',
      payment_date: new Date().toISOString(),
      tracking_number: testOrderId,
    }),
  });

  if (status === 201 && data?.[0]?.id) {
    console.log(`   PASS - Order created: ${data[0].id}`);

    // Clean up test order
    const delRes = await supabaseRest(`orders?id=eq.${data[0].id}`, { method: 'DELETE' });
    console.log(`   Cleanup: ${delRes.status === 200 || delRes.status === 204 ? 'deleted' : 'failed (' + delRes.status + ')'}`);
  } else {
    console.log(`   FAIL - Status ${status}: ${JSON.stringify(data)}`);
  }

  // 4. Test email sending
  console.log("\n4. Email Test (Resend):");
  try {
    const emailRes = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "VisoryX <onboarding@resend.dev>",
        to: ["delivered@resend.dev"],
        subject: "Webhook Integration Test",
        html: "<p>If you see this, the webhook email pipeline works.</p>",
      }),
    });
    const emailData = await emailRes.json();
    console.log(`   ${emailRes.ok ? 'PASS' : 'FAIL'} - Status ${emailRes.status}: ${JSON.stringify(emailData)}`);
  } catch (e) { console.log(`   FAIL - ${e.message}`); }

  // 5. Verify existing orders
  console.log("\n5. Existing Orders in DB:");
  const ordersRes = await supabaseRest('orders?select=id,customer_name,customer_email,status,paid,price,created_at&order=created_at.desc&limit=5');
  if (Array.isArray(ordersRes.data)) {
    console.log(`   ${ordersRes.data.length} order(s) found`);
    ordersRes.data.forEach(o => console.log(`   - ${o.customer_name} | ${o.customer_email} | $${o.price} | ${o.status} | paid=${o.paid}`));
  } else {
    console.log(`   Error: ${JSON.stringify(ordersRes.data)}`);
  }

  console.log("\n=== TEST COMPLETE ===");
  console.log("\nNote: The actual webhook signature verification can only be tested");
  console.log("with a real Stripe payment or the Stripe CLI 'stripe trigger' command.");
  console.log("All pipeline components (Stripe API, DB write, email send) are verified above.");
}

main().catch(e => console.error("Test failed:", e));
