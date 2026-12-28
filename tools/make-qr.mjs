// Usage: npm run qr -- https://your-site.vercel.app
// Made on your own computer, so the private link is never sent to a QR website.
import QRCode from "qrcode";

const url = process.argv[2];
let ok = false;
try { ok = new URL(url).protocol === "https:"; } catch {}
if (!ok) {
  console.error("Please give the full address, for example:\n  npm run qr -- https://your-site.vercel.app");
  process.exit(1);
}
const options = { errorCorrectionLevel: "M", margin: 4, color: { dark: "#321016ff", light: "#f4ecdfff" } };
await QRCode.toFile("qr-code.png", url, { ...options, width: 1600 });
await QRCode.toFile("qr-code.svg", url, { ...options, type: "svg" });
console.log(`Saved qr-code.png and qr-code.svg for ${url}`);
