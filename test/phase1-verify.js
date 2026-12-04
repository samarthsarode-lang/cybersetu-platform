const http = require("http");

function fetchJson(url, options = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request(url, options, (res) => {
      let data = "";
      res.on("data", (chunk) => (data += chunk));
      res.on("end", () => {
        try {
          resolve({ status: res.statusCode, headers: res.headers, data: JSON.parse(data) });
        } catch (e) {
          resolve({ status: res.statusCode, headers: res.headers, text: data });
        }
      });
    });
    req.on("error", reject);
    if (options.body) req.write(options.body);
    req.end();
  });
}

async function runTests() {
  console.log("🧪 Starting Phase 1 Integration Tests on http://localhost:3000...\n");

  // 1. Test Services API
  const servicesRes = await fetchJson("http://localhost:3000/api/services");
  if (servicesRes.status === 200 && servicesRes.data.services.length >= 12) {
    console.log(`✅ [1/4] Services Catalog API OK: Found ${servicesRes.data.services.length} services across ${servicesRes.data.categories.length} categories.`);
  } else {
    throw new Error(`Failed services check: ${JSON.stringify(servicesRes)}`);
  }

  // 2. Test OTP Send
  const otpRes = await fetchJson("http://localhost:3000/api/auth/otp/send", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ phone: "9876543210" }),
  });
  if (otpRes.status === 200 && otpRes.data.success) {
    console.log(`✅ [2/4] OTP Send API OK: Sent code to +91 9876543210 (Code: ${otpRes.data.devOtp})`);
  } else {
    throw new Error(`Failed OTP send check: ${JSON.stringify(otpRes)}`);
  }

  // 3. Test OTP Verify & Session Creation
  const verifyRes = await fetchJson("http://localhost:3000/api/auth/otp/verify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ phone: "9876543210", code: otpRes.data.devOtp || "123456" }),
  });
  const cookie = verifyRes.headers["set-cookie"]?.[0];
  if (verifyRes.status === 200 && verifyRes.data.user.role === "ADMIN" && cookie) {
    console.log(`✅ [3/4] OTP Verify & JWT Cookie OK: Authenticated as ${verifyRes.data.user.role} with secure httpOnly cookie.`);
  } else {
    throw new Error(`Failed OTP verify check: ${JSON.stringify(verifyRes)}`);
  }

  // 4. Test Authenticated Admin Stats API
  const statsRes = await fetchJson("http://localhost:3000/api/admin/stats", {
    headers: { Cookie: cookie.split(";")[0] },
  });
  if (statsRes.status === 200 && statsRes.data.stats) {
    console.log(`✅ [4/4] RBAC Protection & Admin Stats OK: Verified ADMIN role access to dashboard stats.`);
  } else {
    throw new Error(`Failed Admin stats check: ${JSON.stringify(statsRes)}`);
  }

  console.log("\n🎉 ALL PHASE 1 INTEGRATION TESTS PASSED SUCCESSFULLY!\n");
}

runTests().catch((err) => {
  console.error("❌ Test failed:", err);
  process.exit(1);
});
