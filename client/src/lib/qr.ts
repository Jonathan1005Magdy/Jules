import QRCode from "qrcode";

export interface QrMatrix {
  size: number;
  modules: boolean[][]; // [row][col], true = dark
}

/** Build the QR module matrix for a URL (error-correction level M). */
export async function buildQrMatrix(text: string): Promise<QrMatrix> {
  const qr = QRCode.create(text, { errorCorrectionLevel: "M" });
  const size = qr.modules.size;
  const data = qr.modules.data;
  const modules: boolean[][] = [];
  for (let y = 0; y < size; y++) {
    const row: boolean[] = [];
    for (let x = 0; x < size; x++) row.push(data[y * size + x] === 1);
    modules.push(row);
  }
  return { size, modules };
}

/** Render a clean, scannable QR PNG (black on white, quiet zone included). */
export async function qrPngDataUrl(text: string, sizePx = 1024): Promise<string> {
  return QRCode.toDataURL(text, {
    errorCorrectionLevel: "M",
    margin: 2,
    width: sizePx,
    color: { dark: "#000000", light: "#ffffff" },
  });
}
