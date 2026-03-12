const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

// Check orders table RLS for anon
const headers = (key) => ({ apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' });

// 1. Test anon insert to orders
console.log("=== TESTING ORDER FLOW ===\n");
const testOrder = {
  email: "test@resend.dev",
  service_name: "Logo Design",
  service_category: "branding",
  total_price: 5.00,
  status: "pending",
  details: { description: "Test order" }
};

const insertRes = await fetch(`${url}/rest/v1/orders`, {
  method: 'POST',
  headers: { ...headers(anonKey), Prefer: 'return=representation' },
  body: JSON.stringify(testOrder)
});
const insertData = await insertRes.json();
console.log(`Anon order insert: ${insertRes.status}`);
if (insertRes.status === 201 && Array.isArray(insertData) && insertData.length > 0) {
  console.log("Order created:", insertData[0].id);
  // Clean up
  await fetch(`${url}/rest/v1/orders?id=eq.${insertData[0].id}`, {
    method: 'DELETE',
    headers: headers(serviceKey)
  });
  console.log("Test order cleaned up");
} else {
  console.log("ORDER INSERT FAILED:", JSON.stringify(insertData));
}

// 2. Test reading orders as anon
const readRes = await fetch(`${url}/rest/v1/orders?select=id,status,email&limit=3`, {
  headers: headers(anonKey)
});
const readData = await readRes.json();
console.log(`\nAnon order read: ${readRes.status}, count: ${Array.isArray(readData) ? readData.length : 'error'}`);

// 3. Check highlights/portfolio RLS
const highlightsRes = await fetch(`${url}/rest/v1/highlights?select=*&status=eq.active&limit=3`, {
  headers: headers(anonKey)
});
const highlightsData = await highlightsRes.json();
console.log(`\nAnon highlights read: ${highlightsRes.status}, count: ${Array.isArray(highlightsData) ? highlightsData.length : 'error'}`);

// 4. Check portfolio_items RLS
const portfolioRes = await fetch(`${url}/rest/v1/portfolio_items?select=*&limit=3`, {
  headers: headers(anonKey)
});
const portfolioData = await portfolioRes.json();
console.log(`Anon portfolio read: ${portfolioRes.status}, count: ${Array.isArray(portfolioData) ? portfolioData.length : 'error'}`);

// 5. Check reviews RLS
const reviewsRes = await fetch(`${url}/rest/v1/reviews?select=*&limit=3`, {
  headers: headers(anonKey)
});
const reviewsData = await reviewsRes.json();
console.log(`Anon reviews read: ${reviewsRes.status}, count: ${Array.isArray(reviewsData) ? reviewsData.length : 'error'}`);

// 6. Check profiles RLS
const profilesRes = await fetch(`${url}/rest/v1/profiles?select=id,username,roles&limit=3`, {
  headers: headers(anonKey)
});
const profilesData = await profilesRes.json();
console.log(`Anon profiles read: ${profilesRes.status}, count: ${Array.isArray(profilesData) ? profilesData.length : 'error'}`);

// 7. Check Stripe env vars
console.log(`\n=== ENV VARS CHECK ===`);
console.log(`STRIPE_SECRET_KEY: ${process.env.STRIPE_SECRET_KEY ? 'SET (' + process.env.STRIPE_SECRET_KEY.substring(0, 7) + '...)' : 'MISSING'}`);
console.log(`STRIPE_WEBHOOK_SECRET: ${process.env.STRIPE_WEBHOOK_SECRET ? 'SET' : 'MISSING'}`);
console.log(`NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: ${process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ? 'SET (' + process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY.substring(0, 7) + '...)' : 'MISSING'}`);
console.log(`RESEND_API_KEY: ${process.env.RESEND_API_KEY ? 'SET (re_...)' : 'MISSING'}`);
