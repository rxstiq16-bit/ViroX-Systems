const RESEND_KEY = process.env.RESEND_API_KEY;
const FROM = process.env.RESEND_FROM_EMAIL || "VisoryX <onboarding@resend.dev>";

console.log("RESEND_API_KEY exists:", !!RESEND_KEY);
console.log("RESEND_API_KEY prefix:", RESEND_KEY ? RESEND_KEY.substring(0, 6) + "..." : "NOT SET");
console.log("FROM:", FROM);

if (!RESEND_KEY) {
  console.log("ERROR: No RESEND_API_KEY found. Emails cannot be sent.");
  process.exit(1);
}

// Send a test email to Resend's test address
const res = await fetch("https://api.resend.com/emails", {
  method: "POST",
  headers: {
    Authorization: `Bearer ${RESEND_KEY}`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    from: FROM,
    to: ["delivered@resend.dev"],
    subject: "VisoryX Email Test",
    html: "<h1>Test Email</h1><p>If you see this, Resend is working correctly.</p>",
  }),
});

const text = await res.text();
console.log("Status:", res.status);
console.log("Response:", text);

if (res.ok) {
  console.log("SUCCESS: Email sent! Resend integration is working.");
} else {
  console.log("FAILED: Check the error above.");
  if (text.includes("not verified")) {
    console.log("HINT: The 'from' domain is not verified in Resend. Use onboarding@resend.dev for testing, or verify your domain at https://resend.com/domains");
  }
}
