/**
 * Phase 4 Verification Tests
 * Remote Xerox & Print Agent Module
 * Run: node test/phase4-verify.js
 */

const http = require("http");

const BASE = "http://localhost:3000";
let passed = 0;
let failed = 0;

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
          resolve({ status: res.status || res.statusCode, body: JSON.parse(data), headers: res.headers });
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

function assert(condition, testName, actual) {
  if (condition) {
    console.log(`  ✅ PASS: ${testName}`);
    passed++;
  } else {
    console.error(`  ❌ FAIL: ${testName}`);
    if (actual !== undefined) console.error(`     Got: ${JSON.stringify(actual)}`);
    failed++;
  }
}

async function loginAdmin() {
  await req("POST", "/api/auth/otp/send", { phone: "9876543210" });
  const verifyRes = await req("POST", "/api/auth/otp/verify", { phone: "9876543210", code: "123456" });
  const setCookie = verifyRes.headers["set-cookie"];
  if (!setCookie) throw new Error("Admin login failed — no cookie");
  return Array.isArray(setCookie) ? setCookie[0].split(";")[0] : setCookie.split(";")[0];
}

async function loginCustomer() {
  await req("POST", "/api/auth/otp/send", { phone: "9999988888" });
  const verifyRes = await req("POST", "/api/auth/otp/verify", { phone: "9999988888", code: "123456" });
  const setCookie = verifyRes.headers["set-cookie"];
  if (!setCookie) throw new Error("Customer login failed");
  return Array.isArray(setCookie) ? setCookie[0].split(";")[0] : setCookie.split(";")[0];
}

async function runTests() {
  console.log("\n=== CyberSetu Phase 4: Print Module Tests ===\n");

  // ─── Test 1: Print Quote API (unauthenticated) ───────────────────────────
  console.log("Test 1: Print Quote API — Instant estimator");
  const quote1 = await req("POST", "/api/print/quote", {
    pages: 10, copies: 2, colorMode: "BW", paperSize: "A4", duplexMode: "SIMPLEX", finishing: "NONE",
  });
  assert(quote1.status === 200, "Quote returns 200 OK");
  assert(quote1.body.success === true, "Quote success flag");
  assert(quote1.body.quote?.totalAmount === 40, `B&W quote: 10 × 2 × ₹2 = ₹40 (got ${quote1.body.quote?.totalAmount})`);
  console.log(`  Quote: ₹${quote1.body.quote?.totalAmount} for ${quote1.body.quote?.breakdown?.pages}p × ${quote1.body.quote?.breakdown?.copies} copies B&W\n`);

  // ─── Test 2: Color + Spiral Binding Quote ─────────────────────────────────
  console.log("Test 2: Color + Spiral Binding Quote");
  const quote2 = await req("POST", "/api/print/quote", {
    pages: 5, copies: 1, colorMode: "COLOR", paperSize: "A4", duplexMode: "SIMPLEX", finishing: "SPIRAL_BINDING",
  });
  assert(quote2.status === 200, "Color+binding quote returns 200");
  // 5 pages × ₹8 = ₹40 print + ₹50 spiral = ₹90
  assert(quote2.body.quote?.totalAmount === 90, `Color + Spiral = ₹90 (got ${quote2.body.quote?.totalAmount})`);
  console.log(`  Quote: ₹${quote2.body.quote?.totalAmount} for Color + Spiral Binding\n`);

  // ─── Test 3: Print Queue API — Auth required for admin ────────────────────
  console.log("Test 3: Print Queue Admin — Unauthorized access blocked");
  const unauthedQueue = await req("GET", "/api/admin/print-queue");
  assert(unauthedQueue.status === 401 || unauthedQueue.status === 403, `Unauthenticated blocked (got ${unauthedQueue.status})`);
  console.log();

  // ─── Test 4: Register Print Agent Device ─────────────────────────────────
  console.log("Test 4: Register Print Agent Device");
  const adminCookie = await loginAdmin();
  const registerRes = await req("POST", "/api/admin/print-queue", {
    deviceName: "Test-Counter-HP-LaserJet",
  }, adminCookie);
  assert(registerRes.status === 201, `Device register returns 201 (got ${registerRes.status})`);
  assert(registerRes.body.success === true, "Device register success");
  assert(typeof registerRes.body.device?.deviceToken === "string", "Device token is a string");
  assert(registerRes.body.device?.deviceToken?.length === 64, `Token is 64 hex chars (got ${registerRes.body.device?.deviceToken?.length})`);
  const deviceToken = registerRes.body.device?.deviceToken;
  const deviceName = registerRes.body.device?.deviceName;
  console.log(`  Device: ${deviceName}`);
  console.log(`  Token: ${deviceToken?.slice(0, 16)}...\n`);

  // ─── Test 5: Print Agent Heartbeat ───────────────────────────────────────
  console.log("Test 5: Print Agent Heartbeat");
  const heartbeatRes = await new Promise((resolve, reject) => {
    const payload = JSON.stringify({ action: "HEARTBEAT" });
    const opts = {
      hostname: "localhost", port: 3000,
      path: "/api/agent/poll",
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${deviceToken}`,
        "Content-Length": Buffer.byteLength(payload),
      },
    };
    const r = http.request(opts, (res) => {
      let data = "";
      res.on("data", (d) => (data += d));
      res.on("end", () => resolve({ status: res.statusCode, body: JSON.parse(data) }));
    });
    r.on("error", reject);
    r.write(payload);
    r.end();
  });
  assert(heartbeatRes.status === 200, `Heartbeat returns 200 (got ${heartbeatRes.status})`);
  assert(heartbeatRes.body.success === true, "Heartbeat success");
  assert(heartbeatRes.body.deviceName === "Test-Counter-HP-LaserJet", `Device name matches (got ${heartbeatRes.body.deviceName})`);
  console.log(`  Agent connected as: ${heartbeatRes.body.deviceName}\n`);

  // ─── Test 6: Print Queue List ─────────────────────────────────────────────
  console.log("Test 6: Admin Print Queue List");
  const queueRes = await req("GET", "/api/admin/print-queue", null, adminCookie);
  assert(queueRes.status === 200, `Print queue returns 200 (got ${queueRes.status})`);
  assert(Array.isArray(queueRes.body.printJobs), "printJobs is an array");
  assert(Array.isArray(queueRes.body.agentDevices), "agentDevices is an array");
  assert(queueRes.body.agentDevices.length >= 1, `At least 1 agent device registered (got ${queueRes.body.agentDevices.length})`);
  console.log(`  Jobs in queue: ${queueRes.body.printJobs.length}`);
  console.log(`  Agent devices: ${queueRes.body.agentDevices.length}\n`);

  // ─── Test 7: Agent Poll — Idle (no jobs) ─────────────────────────────────
  console.log("Test 7: Agent Poll — Idle state when no jobs");
  const pollRes = await new Promise((resolve, reject) => {
    const opts = {
      hostname: "localhost", port: 3000,
      path: "/api/agent/poll",
      method: "GET",
      headers: { "Authorization": `Bearer ${deviceToken}` },
    };
    const r = http.request(opts, (res) => {
      let data = "";
      res.on("data", (d) => (data += d));
      res.on("end", () => resolve({ status: res.statusCode, body: JSON.parse(data) }));
    });
    r.on("error", reject);
    r.end();
  });
  assert(pollRes.status === 200, `Agent poll returns 200 (got ${pollRes.status})`);
  assert(pollRes.body.status === "idle" || pollRes.body.status === "job_available", `Valid status: ${pollRes.body.status}`);
  console.log(`  Agent poll status: ${pollRes.body.status}\n`);

  // ─── Test 8: Quote Validation ─────────────────────────────────────────────
  console.log("Test 8: Quote validation — invalid input rejected");
  const badQuote = await req("POST", "/api/print/quote", {
    pages: 9999, copies: 999, colorMode: "INVALID", paperSize: "A4",
  });
  assert(badQuote.status === 400, `Invalid color mode rejected (got ${badQuote.status})`);
  console.log(`  Validation error: ${badQuote.body.error}\n`);

  // ─── Summary ──────────────────────────────────────────────────────────────
  console.log("=" .repeat(50));
  console.log(`\nPhase 4 Test Results: ${passed} passed, ${failed} failed\n`);

  if (failed === 0) {
    console.log("🎉 All Phase 4 tests passed!\n");
    console.log("Phase 4 Summary:");
    console.log("  ✅ Print Quote API (live estimator)");
    console.log("  ✅ Color + binding pricing matrix");
    console.log("  ✅ Admin print queue protected by RBAC");
    console.log("  ✅ Print agent device registration");
    console.log("  ✅ Agent heartbeat & token auth");
    console.log("  ✅ Print queue list with agent status");
    console.log("  ✅ Agent poll endpoint");
    console.log("  ✅ Input validation on quote API\n");
    console.log("Next: Phase 5 — Payments, Invoices & Notifications\n");
  } else {
    console.log(`⚠️  ${failed} test(s) failed — check server logs at http://localhost:3000\n`);
    process.exit(1);
  }
}

runTests().catch((err) => {
  console.error("Test runner error:", err);
  process.exit(1);
});
