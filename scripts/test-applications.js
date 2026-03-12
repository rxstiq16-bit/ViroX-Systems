const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

async function supabaseGet(table, params = "") {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${params}`, {
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
    },
  });
  const data = await res.json();
  return { data, status: res.status, ok: res.ok };
}

async function supabasePost(table, body) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}`, {
    method: "POST",
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
    },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  let data;
  try { data = JSON.parse(text); } catch { data = text; }
  return { data, status: res.status, ok: res.ok };
}

async function supabaseDelete(table, params) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${params}`, {
    method: "DELETE",
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
    },
  });
  return { status: res.status, ok: res.ok };
}

// Test 1: Read existing applications
console.log("=== Test 1: Read applications ===");
const read = await supabaseGet("applications", "select=*&order=created_at.desc&limit=10");
if (!read.ok) {
  console.log("Read error:", read.status, JSON.stringify(read.data));
} else {
  console.log("Total rows returned:", read.data?.length);
  if (read.data?.length > 0) {
    console.log("Columns:", Object.keys(read.data[0]).join(", "));
    read.data.forEach((app, i) => {
      console.log(`  ${i + 1}. ${app.name} (${app.email}) - role: ${app.role} - status: ${app.status} - created: ${app.created_at}`);
    });
  } else {
    console.log("No applications found in table.");
  }
}

// Test 2: Try insert with the EXACT columns the apply page uses
console.log("\n=== Test 2: Insert test application ===");
const insert = await supabasePost("applications", {
  name: "v0 Test User",
  email: "v0test@delete.me",
  discord: "testuser",
  role: "designer",
  experience: "Testing",
  why_visoryx: "Testing insert",
  status: "pending",
});
if (!insert.ok) {
  console.log("Insert FAILED:", insert.status, JSON.stringify(insert.data));
  
  // Try alternate column names to see what the real schema is
  console.log("\n=== Test 2b: Try with discord_username/why_join ===");
  const insert2 = await supabasePost("applications", {
    name: "v0 Test User 2",
    email: "v0test2@delete.me",
    discord_username: "testuser",
    role: "designer",
    experience: "Testing",
    why_join: "Testing insert",
    status: "pending",
  });
  if (!insert2.ok) {
    console.log("Alt insert also FAILED:", insert2.status, JSON.stringify(insert2.data));
  } else {
    console.log("Alt insert SUCCEEDED! Real columns use discord_username/why_join");
    console.log("Inserted:", JSON.stringify(insert2.data));
    await supabaseDelete("applications", "email=eq.v0test2@delete.me");
  }
} else {
  console.log("Insert SUCCEEDED! Columns use discord/why_visoryx");
  console.log("Inserted:", JSON.stringify(insert.data));
  // Clean up
  const del = await supabaseDelete("applications", "email=eq.v0test@delete.me");
  console.log("Cleanup:", del.ok ? "done" : "failed");
}
