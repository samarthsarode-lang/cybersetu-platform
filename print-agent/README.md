# CyberSetu Local Print Agent

A lightweight, **zero-dependency** Node.js agent that runs on the cyber cafe's Windows (or Linux/macOS) PC. It polls the CyberSetu server for print jobs, downloads documents **entirely into memory**, spools them to the physical printer, and immediately reports completion — which triggers the DPDP Act 2023 auto-purge on the server.

## Features

- **Zero disk persistence** — documents live in RAM only during the print job
- **Automatic DPDP purge trigger** — reports completion → server deletes all uploaded files
- **Windows & Linux support** — PowerShell `Out-Printer` on Windows, `lp` on Linux/macOS
- **Polling-based** — works behind firewalls, no open ports needed
- **Reconnect resilient** — retries automatically if server is temporarily unreachable

---

## Setup

### 1. Register the Device

In the CyberSetu Admin panel → **Print Queue** → **Register Agent Device**, enter a name like `Counter-1-HP-LaserJet`. Copy the **device token** immediately (shown only once).

### 2. Run the Agent

```bash
# Windows
node agent.js --token YOUR_DEVICE_TOKEN_HERE

# Custom server + specific printer
node agent.js --token YOUR_TOKEN --server http://192.168.1.10:3000 --printer "HP LaserJet M1005"

# Adjust poll interval (default: 5 seconds)
node agent.js --token YOUR_TOKEN --interval 10
```

### 3. Run as a Windows Service (Optional)

Install [NSSM](https://nssm.cc/) and run:

```bat
nssm install CyberSetuAgent "C:\Program Files\nodejs\node.exe" "C:\path\to\print-agent\agent.js --token YOUR_TOKEN"
nssm start CyberSetuAgent
```

---

## Arguments

| Argument     | Description                                      | Default               |
|--------------|--------------------------------------------------|-----------------------|
| `--token`    | **Required.** Device authentication token        | —                     |
| `--server`   | CyberSetu server URL                             | `http://localhost:3000` |
| `--printer`  | Printer name (blank = system default)            | System default        |
| `--interval` | Poll interval in seconds                         | `5`                   |

---

## Security Model

```
CyberSetu Server           Print Agent (Shop PC)
─────────────────          ───────────────────────────
 Encrypted vault            Polls every 5 sec via HTTPS
 (AES-256-GCM)              
      │                            │ CLAIM job
      │◄───────────────────────────┤
      │ Send base64 doc (in-mem)   │
      ├───────────────────────────►│
      │                            │ Decode → RAM buffer
      │                            │ Spool to OS printer
      │                            │ Zero disk write
      │                            │ REPORT_PRINTED
      │◄───────────────────────────┤
      │                            
 Triggers DPDP Purge:              
 - Unlinks vault files             
 - Records SHA-256 deletion        
 - Audit log entry
```

---

## Troubleshooting

| Problem | Solution |
|---------|----------|
| `Invalid device token` | Re-register device in Admin panel |
| `Could not reach server` | Check firewall / server URL |
| `lp: command not found` | Install CUPS (`sudo apt install cups`) |
| PowerShell print fails | Run agent as administrator, check printer is set as default |
