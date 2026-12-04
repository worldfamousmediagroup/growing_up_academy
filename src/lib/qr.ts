import "server-only";
import QRCode from "qrcode";

/** A printable QR image for a permanent code. The code never changes; only its destination does. */
export function qrImage(code: string, siteUrl: string) {
  return QRCode.toDataURL(`${siteUrl}/q/${code}`, { margin: 1, width: 240, color: { dark: "#0D1530", light: "#FFFFFF" } });
}
