# Kings Draw System

Gambling-compliant, cryptographically verified draw system built with Vite + React.

## Setup

```bash
npm install
npm run dev       # development
npm run build     # production build
npm run preview   # preview production build
```

## Spreadsheet Format

| Column | Row | Content |
|--------|-----|---------|
| A1     | 1   | Competition Title (displayed in header) |
| A2+    | 2+  | Ticket Numbers |
| B2+    | 2+  | Participant Names |

Supports `.xlsx`, `.xls`, `.csv` — up to **1,000,000 entries**.

## Three Draw Modes

| Mode | Description |
|------|-------------|
| **Classic Draw** | Instant cryptographic draw with slot-machine reveal |
| **Spin Wheel** | Animated spinning wheel reveal |
| **Horse Race** | Live animated race with named competitors |

All three modes support **multiple winners** — set 1 to N winners per draw.

## Security & Compliance

- **CSPRNG** — `window.crypto.getRandomValues` only. `Math.random()` is never used.
- **Zero bias** — Rejection sampling eliminates modulo bias.
- **SHA-256 proof hash** — Every draw generates a verifiable fingerprint of the entry list + winner + timestamp.
- **Client-side only** — No data ever leaves the browser.
- **Audit trail** — Entries count, proof hash, and timestamp logged per draw.

## Project Structure

```
src/
├── components/
│   ├── draw/          # Classic draw + winner reveal
│   ├── wheel/         # Spin wheel mode
│   ├── race/          # Horse race mode
│   ├── sidebar/       # Security & proof sidebar
│   └── shared/        # FileUpload, Header, TabNav, WinnerCountPicker, Confetti, Particles
├── hooks/
│   └── useSpreadsheet.js   # XLSX/CSV parsing hook
└── utils/
    └── crypto.js           # CSPRNG, SHA-256, pickWinner, shuffle
```
