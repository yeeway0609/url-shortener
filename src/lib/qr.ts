import { encode } from 'uqr';

// 中文代碼轉成 %E5%80%8B… 再編碼：有些掃描器讀不懂 QR code 裡的 UTF-8，純 ASCII 最保險
function ascii(text: string): string {
  try { return new URL(text).href; } catch { return text; }
}

// ecc M：印出來有點髒污也掃得到
const matrix = (text: string) => encode(ascii(text), { ecc: 'M', border: 2 }).data;

export function qrSvg(text: string): string {
  const data = matrix(text);
  const n = data.length;
  let d = '';
  data.forEach((row, y) => row.forEach((on, x) => { if (on) d += `M${x} ${y}h1v1h-1z`; }));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges"><rect width="${n}" height="${n}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}

export function qrPng(text: string, size = 1024): Promise<Blob> {
  const data = matrix(text);
  const n = data.length;
  const scale = Math.max(1, Math.floor(size / n));
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = n * scale;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#000';
  data.forEach((row, y) => row.forEach((on, x) => { if (on) ctx.fillRect(x * scale, y * scale, scale, scale); }));
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG export failed'))), 'image/png'));
}
