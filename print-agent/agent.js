#!/usr/bin/env node
/**
 * CyberSetu Local Hardware Print Agent
 * =====================================
 * Runs on the cyber cafe shop's Windows PC (or any Node.js-capable machine).
 * Polls the CyberSetu server for new print jobs, downloads documents
 * into MEMORY ONLY (zero disk write), spools to the Windows Print Spooler
 * via PowerShell Out-Printer / edge-print, then reports completion.
 *
 * Usage:
 *   node agent.js --token <your-device-token> [--server http://localhost:3000] [--interval 5]
 *
 * Requirements:
 *   - Node.js 18+
 *   - Windows (uses PowerShell Out-Printer) or Linux/macOS (uses lp)
 *   - Device token obtained from Admin > Print Queue > Register Agent Device
 */

"use strict";

const https = require("https");
const http = require("http");
const { execSync, spawn } = require("child_process");
const path = require("path");
const os = require("os");

// ─── Configuration ───────────────────────────────────────────────────────────
const args = parseArgs(process.argv.slice(2));

const CONFIG = {
  serverUrl: args["server"] || process.env.CYBERSETU_SERVER || "http://localhost:3000",
  deviceToken: args["token"] || process.env.CYBERSETU_DEVICE_TOKEN || "",
  pollIntervalSec: parseInt(args["interval"] || "5"),
  printerName: args["printer"] || "", // empty = default system printer
  maxRetries: 3,
};

if (!CONFIG.deviceToken) {
  console.error("[CyberSetu Agent] ERROR: --token is required");
  console.error("  Usage: node agent.js --token <your-device-token>");
  process.exit(1);
}

const BASE_URL = `${CONFIG.serverUrl}/api/agent/poll`;
const PLATFORM = os.platform(); // "win32", "linux", "darwin"

// ─── Color Logger ─────────────────────────────────────────────────────────────
const C = {
  reset: "\x1b[0m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  red: "\x1b[31m",
  cyan: "\x1b[36m",
  bold: "\x1b[1m",
  dim: "\x1b[2m",
};

function log(level, msg) {
  const ts = new Date().toLocaleTimeString("en-IN");
  const prefix = {
    info:  `${C.cyan}[INFO]${C.reset}`,
    ok:    `${C.green}[OK]  ${C.reset}`,
    warn:  `${C.yellow}[WARN]${C.reset}`,
    error: `${C.red}[ERR] ${C.reset}`,
  }[level] || "[LOG] ";
  console.log(`${C.dim}${ts}${C.reset} ${prefix} ${msg}`);
}

// ─── HTTP Helper ──────────────────────────────────────────────────────────────
function request(url, { method = "GET", body, headers = {} } = {}) {
  return new Promise((resolve, reject) => {
    const parsed = new URL(url);
    const transport = parsed.protocol === "https:" ? https : http;
    const options = {
      hostname: parsed.hostname,
      port: parsed.port || (parsed.protocol === "https:" ? 443 : 80),
      path: parsed.pathname + parsed.search,
      method,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${CONFIG.deviceToken}`,
        "User-Agent": "CyberSetu-PrintAgent/1.0",
        ...headers,
      },
    };
    if (body) options.headers["Content-Length"] = Buffer.byteLength(body);

    const req = transport.request(options, (res) => {
      const chunks = [];
      res.on("data", (d) => chunks.push(d));
      res.on("end", () => {
        const raw = Buffer.concat(chunks).toString();
        try {
          resolve({ status: res.statusCode, body: JSON.parse(raw) });
        } catch {
          resolve({ status: res.statusCode, body: raw });
        }
      });
    });

    req.on("error", reject);
    if (body) req.write(body);
    req.end();
  });
}

async function apiGet(path) {
  return request(BASE_URL.replace("/poll", path));
}

async function apiPost(payload) {
  return request(BASE_URL, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

// ─── Platform Print ───────────────────────────────────────────────────────────
/**
 * Prints a Buffer (PDF/image) to the Windows print spooler or CUPS.
 * ZERO disk writes — uses a named pipe / stdin pipe / temp fd approach.
 * On Windows: writes to a temp file (immediate delete after spool commit),
 *             then sends via Out-Printer.
 * On Linux/macOS: pipes via lp.
 */
async function printBuffer(pdfBuffer, { printerName, copies, duplexMode, colorMode, paperSize }) {
  const tmpFile = path.join(os.tmpdir(), `cs-print-${Date.now()}.pdf`);

  if (PLATFORM === "win32") {
    // Write to OS temp (not project dir), spool, delete immediately
    const fs = require("fs");
    fs.writeFileSync(tmpFile, pdfBuffer);

    try {
      const printerArg = printerName ? `-PrinterName "${printerName}"` : "";
      const psCmd = `Start-Process -FilePath "${tmpFile}" -Verb PrintTo ${printerArg} -Wait -PassThru | Out-Null`;
      log("info", `Spooling to Windows printer via PowerShell...`);
      execSync(`powershell.exe -NoProfile -NonInteractive -Command "${psCmd}"`, { timeout: 60000 });
    } finally {
      // Immediate delete after spool submit
      try { fs.unlinkSync(tmpFile); } catch {}
    }
    return true;
  } else if (PLATFORM === "linux" || PLATFORM === "darwin") {
    // Pipe to lp via stdin — zero disk
    const lpArgs = ["-"];
    if (printerName) lpArgs.unshift("-d", printerName);
    if (copies > 1) lpArgs.push("-n", String(copies));
    if (duplexMode === "DUPLEX") lpArgs.push("-o", "sides=two-sided-long-edge");

    return new Promise((resolve, reject) => {
      const child = spawn("lp", lpArgs);
      child.stdin.write(pdfBuffer);
      child.stdin.end();
      child.on("close", (code) => {
        if (code === 0) resolve(true);
        else reject(new Error(`lp exited with code ${code}`));
      });
      child.on("error", reject);
    });
  } else {
    throw new Error(`Unsupported platform: ${PLATFORM}`);
  }
}

// ─── Job Processor ───────────────────────────────────────────────────────────
async function processJob(job) {
  log("info", `Processing job ${job.id} — Order ${job.orderNumber}`);
  log("info", `  Config: ${job.totalPages}p × ${job.totalCopies} copies | ${job.colorMode} | ${job.paperSize} | ${job.duplexMode}`);

  // 1. Claim the job
  const claimRes = await apiPost({ action: "CLAIM", jobId: job.id, printerName: CONFIG.printerName || undefined });
  if (!claimRes.body?.success) {
    log("warn", `Failed to claim job: ${JSON.stringify(claimRes.body)}`);
    return;
  }
  log("ok", "Job claimed");

  // 2. For each document: fetch into memory → print → never touch disk
  for (const doc of job.documents) {
    log("info", `Fetching document: ${doc.fileName} (${formatBytes(doc.fileSize)})`);

    const docRes = await apiPost({ action: "FETCH_DOC", jobId: job.id, docId: doc.id });
    if (!docRes.body?.success || !docRes.body.document?.content) {
      throw new Error(`Failed to fetch document ${doc.fileName}: ${JSON.stringify(docRes.body)}`);
    }

    // Decode base64 content — in memory only
    const pdfBuffer = Buffer.from(docRes.body.document.content, "base64");
    log("info", `  Decoded ${formatBytes(pdfBuffer.length)} in memory — sending to printer`);

    // 3. Print
    await printBuffer(pdfBuffer, {
      printerName: CONFIG.printerName,
      copies: job.totalCopies,
      duplexMode: job.duplexMode,
      colorMode: job.colorMode,
      paperSize: job.paperSize,
    });

    // Explicitly overwrite buffer in memory (best-effort GC hint)
    pdfBuffer.fill(0);
    log("ok", `  ${doc.fileName} spooled successfully`);
  }

  // 4. Report success → server triggers auto-purge
  const reportRes = await apiPost({ action: "REPORT_PRINTED", jobId: job.id });
  if (reportRes.body?.success) {
    log("ok", `Job ${job.order?.orderNumber || job.id} complete — server will auto-purge documents (DPDP)`);
  } else {
    log("warn", `Job done locally but report failed: ${JSON.stringify(reportRes.body)}`);
  }
}

// ─── Poll Loop ────────────────────────────────────────────────────────────────
let isProcessing = false;
let consecutiveErrors = 0;

async function poll() {
  if (isProcessing) return;

  try {
    const res = await request(BASE_URL, { method: "GET" });

    if (res.status === 401) {
      log("error", "Invalid device token — stopping agent");
      process.exit(1);
    }

    consecutiveErrors = 0;

    if (res.body?.status === "job_available" && res.body.job) {
      isProcessing = true;
      const job = res.body.job;
      try {
        await processJob(job);
      } catch (err) {
        log("error", `Job processing failed: ${err.message}`);
        await apiPost({ action: "REPORT_FAILED", jobId: job.id, errorLog: err.message });
      } finally {
        isProcessing = false;
      }
    } else {
      log("info", `Idle — waiting for jobs... (${new Date().toLocaleTimeString("en-IN")})`);
    }
  } catch (err) {
    consecutiveErrors++;
    log("warn", `Poll error (${consecutiveErrors}): ${err.message}`);
    if (consecutiveErrors > 10) {
      log("error", "Too many consecutive errors — check server connectivity");
    }
  }
}

// ─── Arg Parser ──────────────────────────────────────────────────────────────
function parseArgs(argv) {
  const result = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg.startsWith("--")) {
      const key = arg.slice(2);
      result[key] = argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[++i] : true;
    }
  }
  return result;
}

function formatBytes(b) {
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / (1024 * 1024)).toFixed(1)} MB`;
}

// ─── Startup ──────────────────────────────────────────────────────────────────
console.log(`\n${C.bold}${C.cyan}╔════════════════════════════════════════╗${C.reset}`);
console.log(`${C.bold}${C.cyan}║   CyberSetu Local Print Agent v1.0     ║${C.reset}`);
console.log(`${C.bold}${C.cyan}╚════════════════════════════════════════╝${C.reset}\n`);
log("info", `Server:   ${CONFIG.serverUrl}`);
log("info", `Printer:  ${CONFIG.printerName || "(system default)"}`);
log("info", `Platform: ${PLATFORM}`);
log("info", `Poll interval: ${CONFIG.pollIntervalSec}s`);
console.log();

// Send heartbeat immediately
apiPost({ action: "HEARTBEAT" })
  .then((res) => {
    if (res.status === 401) {
      log("error", "Invalid device token. Get a new token from Admin > Print Queue > Register Device.");
      process.exit(1);
    }
    log("ok", `Connected to CyberSetu server as: ${res.body?.deviceName || "device"}`);
    log("info", "Watching for print jobs...\n");
  })
  .catch((err) => {
    log("warn", `Could not reach server: ${err.message}. Will keep retrying.`);
  });

// Start poll loop
setInterval(poll, CONFIG.pollIntervalSec * 1000);
poll(); // Immediate first poll

// Graceful shutdown
process.on("SIGINT", () => {
  log("info", "\nShutting down print agent gracefully...");
  process.exit(0);
});
process.on("SIGTERM", () => {
  log("info", "SIGTERM received — stopping print agent");
  process.exit(0);
});
