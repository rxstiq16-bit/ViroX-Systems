import { createClient } from "@supabase/supabase-js"

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { autoRefreshToken: false, persistSession: false } }
)

const RESEND_API_KEY = process.env.RESEND_API_KEY

async function testSync() {
  console.log("=== Step 1: Fetch received emails from Resend ===")
  const res = await fetch("https://api.resend.com/emails/receiving?limit=50", {
    headers: { Authorization: `Bearer ${RESEND_API_KEY}` },
  })
  console.log("Status:", res.status)
  const result = await res.json()
  const emails = result.data || []
  console.log("Emails found:", emails.length)

  for (const emailRef of emails) {
    console.log(`\n=== Processing email: ${emailRef.id} (${emailRef.subject}) ===`)

    // Check dedup
    const { data: existingRows, error: checkError } = await supabaseAdmin
      .from("inbound_emails")
      .select("id")
      .eq("resend_email_id", emailRef.id)
      .limit(1)

    console.log("Dedup check - existing:", existingRows?.length, "error:", checkError?.message || "none")

    if (existingRows && existingRows.length > 0) {
      console.log("SKIP - already exists")
      continue
    }

    // Fetch full email
    console.log("Fetching full email content...")
    const detailRes = await fetch(`https://api.resend.com/emails/receiving/${emailRef.id}`, {
      headers: { Authorization: `Bearer ${RESEND_API_KEY}` },
    })
    console.log("Detail API status:", detailRes.status)

    if (!detailRes.ok) {
      const errText = await detailRes.text()
      console.log("Detail API error:", errText)
      continue
    }

    const email = await detailRes.json()
    console.log("Email data keys:", Object.keys(email))
    console.log("From:", email.from)
    console.log("Subject:", email.subject)
    console.log("Text length:", (email.text || "").length)
    console.log("HTML length:", (email.html || "").length)

    // Parse from
    let fromEmail = email.from || ""
    let fromName = ""
    const fromMatch = fromEmail.match(/^(.+?)\s*<(.+?)>$/)
    if (fromMatch) {
      fromName = fromMatch[1].trim()
      fromEmail = fromMatch[2].trim()
    }

    const toEmail = Array.isArray(email.to) ? email.to[0] : (email.to || "contact@visoryx.design")

    const insertPayload = {
      from_email: fromEmail,
      from_name: fromName || fromEmail.split("@")[0],
      to_email: toEmail,
      subject: email.subject || "(No Subject)",
      body_text: email.text || "",
      body_html: email.html || "",
      resend_email_id: emailRef.id,
      status: "unread",
      starred: false,
    }
    console.log("Insert payload:", JSON.stringify(insertPayload).slice(0, 300))

    const { error: insertError } = await supabaseAdmin.from("inbound_emails").insert(insertPayload)

    if (insertError) {
      console.log("INSERT ERROR:", insertError.message, insertError.details, insertError.hint)
    } else {
      console.log("INSERT SUCCESS")
    }
  }

  // Check final state
  const { data: allEmails } = await supabaseAdmin.from("inbound_emails").select("id, from_email, subject, resend_email_id")
  console.log("\n=== Final inbound_emails table ===")
  console.log(JSON.stringify(allEmails, null, 2))
}

testSync().catch(console.error)
