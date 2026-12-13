/**
 * Resend Email OTP Verification Test
 * Run: node test/email-auth-verify.js
 */
const http = require("http");

function req(method, path, body, cookie) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;
    const opts = {
      hostname: "localhost",
      port: 3000,
      path,
      method,
      headers: {
        "Content-Type": "application/json",
        ...(cookie ? { Cookie: cookie } : {}),
        ...(payload ? { "Content-Length": Buffer.byteLength(payload) } : {}),
      },
    };
    const r = http.request(opts, (res) => {
      let data = "";
      res.on("data", (d) => (data += d));
      res.on("end", () => {
        try {
          resolve({ status: res.statusCode, body: JSON.parse(data), headers: res.headers });
        } catch {
          resolve({ status: res.statusCode, body: data, headers: res.headers });
        }
      });
    });
    r.on("error", reject);
    if (payload) r.write(payload);
    r.end();
  });
}

async function run() {
  console.log("\n=== Resend Email Verification Tests ===\n");
  const testEmail = process.env.TEST_EMAIL || "delivered@resend.dev";

  const sendRes = await req("POST", "/api/auth/email/send", {
    email: testEmail,
    fullName: "Developer Test",
  });
  if (sendRes.status !== 200 || !sendRes.body.success) {
    throw new Error("Email OTP send failed: " + JSON.stringify(sendRes));
  }
  console.log("  ✅ PASS: Email OTP send returned 200 (" + sendRes.body.provider + ")");

  const otp = sendRes.body.devOtp;
  if (!otp) {
    console.log("  ℹ️  LIVE RESEND MODE: OTP sent via Resend (devOtp omitted).");
    return;
  }

  const verifyRes = await req("POST", "/api/auth/email/verify", {
    email: testEmail,
    code: otp,
    fullName: "Developer Test",
  });
  if (verifyRes.status !== 200 || !verifyRes.body.success) {
    throw new Error("Email OTP verify failed: " + JSON.stringify(verifyRes));
  }
  const cookie = verifyRes.headers["set-cookie"]?.[0]?.split(";")[0];
  if (!cookie) throw new Error("No session cookie set after email verify");
  console.log("  ✅ PASS: Email OTP verified & session cookie set for", verifyRes.body.user.email);

  const meRes = await req("GET", "/api/auth/me", null, cookie);
  if (meRes.status !== 200 || !meRes.body.authenticated) {
    throw new Error("/api/auth/me failed for email-verified user");
  }
  console.log("  ✅ PASS: /api/auth/me authenticated email user:", meRes.body.user.email);
  console.log("\n🎉 All Email Verification tests passed!\n");
}

run().catch((err) => {
  console.error("Test failed:", err);
  process.exit(1);
});
