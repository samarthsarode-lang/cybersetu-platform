/**
 * Phase 5 Verification Tests
 * Payments, Invoices, CashBook & Notifications
 * Run: node test/phase5-verify.js
 */

const http = require("http");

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

async function login(phone) {
  const sendRes = await req("POST", "/api/auth/otp/send", { phone });
  const otp = sendRes.body?.devOtp || "123456";
  const verifyRes = await req("POST", "/api/auth/otp/verify", { phone, code: otp });
  const setCookie = verifyRes.headers["set-cookie"];
  if (!setCookie) throw new Error(`Login failed for ${phone}`);
  return Array.isArray(setCookie) ? setCookie[0].split(";")[0] : setCookie.split(";")[0];
}

async function runTests() {
  console.log("\n=== CyberSetu Phase 5: Payments, Invoices & Notifications Tests ===\n");

  const customerCookie = await login("9999988888");
  const adminCookie = await login("9876543210");

  // Get a service from catalog
  const servicesRes = await req("GET", "/api/services");
  const service = servicesRes.body?.services?.[0];
  assert(!!service, "Catalog returned a service for checkout test", servicesRes.body);

  // 1. Place Order #1 (Online Payment flow)
  console.log("\nTest 1: Create order & initiate online UPI payment intent");
  const order1Res = await req(
    "POST",
    "/api/orders",
    {
      serviceId: service.id,
      formData: { applicantName: "Suresh Patil" },
      uploadedDocuments: [],
      deliveryMethod: "DIGITAL",
    },
    customerCookie
  );
  assert(order1Res.status === 200 || order1Res.status === 201, "Order #1 created", order1Res.body);
  const order1 = order1Res.body.order;

  const intentRes = await req(
    "POST",
    "/api/payments/create-intent",
    { orderId: order1.id, paymentMethod: "RAZORPAY_UPI" },
    customerCookie
  );
  assert(intentRes.status === 200 && intentRes.body.success, "Payment intent created", intentRes.body);
  assert(typeof intentRes.body.upiIntentUri === "string" && intentRes.body.upiIntentUri.startsWith("upi://pay"), "Valid UPI intent URI returned");

  // 2. Verify online payment
  console.log("\nTest 2: Verify online payment & generate invoice");
  const verifyPayRes = await req(
    "POST",
    "/api/payments/verify",
    { paymentId: intentRes.body.paymentId, sandboxConfirm: true },
    customerCookie
  );
  assert(verifyPayRes.status === 200 && verifyPayRes.body.success, "Payment verified", verifyPayRes.body);
  assert(verifyPayRes.body.payment?.paymentStatus === "SUCCESS", "Payment marked SUCCESS");
  assert(typeof verifyPayRes.body.invoice?.invoiceNumber === "string", "Invoice generated", verifyPayRes.body.invoice);

  // 3. Duplicate payment blocked
  console.log("\nTest 3: Prevent duplicate payment on paid order");
  const dupIntentRes = await req(
    "POST",
    "/api/payments/create-intent",
    { orderId: order1.id, paymentMethod: "RAZORPAY_CARD" },
    customerCookie
  );
  assert(dupIntentRes.status === 400, "Duplicate payment blocked with 400", dupIntentRes.body);

  // 4. Fetch Invoice API
  console.log("\nTest 4: Fetch invoice details with RBAC");
  const invRes = await req("GET", `/api/invoices/${order1.id}`, null, customerCookie);
  assert(invRes.status === 200 && !!invRes.body.invoice, "Customer can fetch own invoice", invRes.body);
  assert(Array.isArray(invRes.body.invoice?.items) && invRes.body.invoice.items.length > 0, "Invoice includes itemized fee breakdown");

  // 5. Notifications API
  console.log("\nTest 5: Customer notifications feed & mark read");
  const notifRes = await req("GET", "/api/notifications", null, customerCookie);
  assert(notifRes.status === 200 && Array.isArray(notifRes.body.notifications), "Fetched customer notifications", notifRes.body);
  assert(notifRes.body.unreadCount >= 1, "At least 1 unread payment notification exists");

  const markReadRes = await req("PATCH", "/api/notifications", { markAll: true }, customerCookie);
  assert(markReadRes.status === 200 && markReadRes.body.success, "Marked notifications read");

  // 6. Place Order #2 & Record Offline Cash Collection (Admin/Staff POS)
  console.log("\nTest 6: Offline counter cash collection by Admin");
  const order2Res = await req(
    "POST",
    "/api/orders",
    {
      serviceId: service.id,
      formData: { applicantName: "Walk-in Customer" },
      uploadedDocuments: [],
      deliveryMethod: "PICKUP",
    },
    customerCookie
  );
  const order2 = order2Res.body.order;

  const offlineRes = await req(
    "POST",
    "/api/admin/payments/offline",
    { orderId: order2.id, paymentMethod: "CASH_AT_COUNTER" },
    adminCookie
  );
  assert(offlineRes.status === 201 && offlineRes.body.success, "Counter cash payment recorded", offlineRes.body);
  assert(offlineRes.body.payment?.paymentMethod === "CASH_AT_COUNTER", "Payment method stored as CASH_AT_COUNTER");

  // 7. Admin Daily CashBook Ledger & Expense entry
  console.log("\nTest 7: Daily CashBook summary & manual expense entry");
  const expenseRes = await req(
    "POST",
    "/api/admin/cashbook",
    {
      entryType: "EXPENSE",
      category: "PAPER_STOCK",
      amount: 100,
      description: "Test A4 Paper Ream Purchase",
    },
    adminCookie
  );
  assert(expenseRes.status === 201 && expenseRes.body.success, "Admin recorded shop expense", expenseRes.body);

  const cashbookRes = await req("GET", "/api/admin/cashbook", null, adminCookie);
  assert(cashbookRes.status === 200 && Array.isArray(cashbookRes.body.entries), "Admin fetched cashbook entries", cashbookRes.body);
  assert(cashbookRes.body.summary?.totalIncome > 0, "CashBook totalIncome updated");
  assert(cashbookRes.body.summary?.totalExpense >= 100, "CashBook totalExpense updated");

  // 8. Unauthorized cashbook access blocked
  const unauthCashbook = await req("GET", "/api/admin/cashbook", null, customerCookie);
  assert(unauthCashbook.status === 403, "Customer blocked from Admin CashBook");

  console.log("\n" + "=".repeat(55));
  console.log(`\nPhase 5 Test Results: ${passed} passed, ${failed} failed\n`);
  if (failed > 0) process.exit(1);
}

runTests().catch((err) => {
  console.error("Test runner error:", err);
  process.exit(1);
});
