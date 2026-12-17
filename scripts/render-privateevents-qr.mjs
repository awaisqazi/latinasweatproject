// Static QR for the private and corporate events flyer (LSP Posadas, Dec 2026).
// Encodes https://latinasweatproject.com/privateevents directly: no redirect service, no query
// string, so it keeps working for as long as the page does. #111111 on white, quiet zone 4
// modules, error correction M.
//
// Output: marketing/private-events/qr/privateevents-qr.svg
//         marketing/private-events/qr/privateevents-qr-2000.png              (white ground)
//         marketing/private-events/qr/privateevents-qr-2000-transparent.png  (no ground)
// Usage:  node scripts/render-privateevents-qr.mjs
import path from "node:path";
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(path.join(ROOT, "package.json"));
const QRCode = require("qrcode");

const URL_TEXT = "https://latinasweatproject.com/privateevents";
const OUT = path.join(ROOT, "marketing/private-events/qr");
mkdirSync(OUT, { recursive: true });

const base = { errorCorrectionLevel: "M", margin: 4 };

writeFileSync(
  path.join(OUT, "privateevents-qr.svg"),
  await QRCode.toString(URL_TEXT, { ...base, type: "svg", color: { dark: "#111111ff", light: "#ffffffff" } }),
);
await QRCode.toFile(path.join(OUT, "privateevents-qr-2000.png"), URL_TEXT, {
  ...base,
  type: "png",
  width: 2000,
  color: { dark: "#111111ff", light: "#ffffffff" },
});
await QRCode.toFile(path.join(OUT, "privateevents-qr-2000-transparent.png"), URL_TEXT, {
  ...base,
  type: "png",
  width: 2000,
  color: { dark: "#111111ff", light: "#00000000" },
});
console.log("wrote", OUT, "for", URL_TEXT);
