const encoder = new TextEncoder();

export type GeneratedFileType = "text" | "docx" | "pdf";

export const generatedFileTypes: Record<GeneratedFileType, { extension: string; mimeType: string }> = {
  text: { extension: ".txt", mimeType: "text/plain; charset=utf-8" },
  docx: { extension: ".docx", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" },
  pdf: { extension: ".pdf", mimeType: "application/pdf" },
};

export function generatedFileBytes(type: GeneratedFileType, title: string, content: string) {
  if (type === "pdf") return minimalPdf(title, content);
  if (type === "docx") return minimalDocx(content);
  return encoder.encode(content);
}

export function isAllowedUpload(name: string, mimeType: string) {
  const lower = name.toLowerCase();
  const allowedExtension = /\.(avif|bmp|docx|gif|ico|jpe?g|pdf|png|txt|webp)$/i.test(lower);
  const allowedMime =
    mimeType.startsWith("image/") ||
    mimeType === "application/pdf" ||
    mimeType === "text/plain" ||
    mimeType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
    mimeType === "application/octet-stream";

  return allowedExtension && allowedMime;
}

export function isPreviewableImage(mimeType: string, name: string) {
  return mimeType.startsWith("image/") && !/\.svg$/i.test(name);
}

function minimalPdf(title: string, content: string) {
  const lines = [title, "", ...content.split(/\r?\n/)].slice(0, 80);
  const stream = `BT /F1 12 Tf 50 780 Td ${lines.map((line, index) => `${index === 0 ? "" : "0 -18 Td "}${pdfText(line)} Tj`).join(" ")} ET`;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((object, index) => {
    offsets.push(pdf.length);
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xrefAt = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.slice(1).map((offset) => `${String(offset).padStart(10, "0")} 00000 n `).join("\n")}\n`;
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefAt}\n%%EOF`;
  return encoder.encode(pdf);
}

function pdfText(value: string) {
  return `(${value.replace(/[\\()]/g, "\\$&").slice(0, 160)})`;
}

function minimalDocx(content: string) {
  const files = [
    {
      name: "[Content_Types].xml",
      bytes: encoder.encode('<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'),
    },
    {
      name: "_rels/.rels",
      bytes: encoder.encode('<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'),
    },
    {
      name: "word/document.xml",
      bytes: encoder.encode(`<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${content.split(/\r?\n/).map((line) => `<w:p><w:r><w:t>${xml(line)}</w:t></w:r></w:p>`).join("")}<w:sectPr/></w:body></w:document>`),
    },
  ];

  return zip(files);
}

function xml(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function zip(files: Array<{ bytes: Uint8Array; name: string }>) {
  const parts: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;

  files.forEach((file) => {
    const name = encoder.encode(file.name);
    const crc = crc32(file.bytes);
    const local = concat(u32(0x04034b50), u16(20), u16(0), u16(0), u16(0), u16(0), u32(crc), u32(file.bytes.length), u32(file.bytes.length), u16(name.length), u16(0), name, file.bytes);
    const directory = concat(u32(0x02014b50), u16(20), u16(20), u16(0), u16(0), u16(0), u16(0), u32(crc), u32(file.bytes.length), u32(file.bytes.length), u16(name.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(offset), name);
    parts.push(local);
    central.push(directory);
    offset += local.length;
  });

  const centralStart = offset;
  const centralBytes = concat(...central);
  const end = concat(u32(0x06054b50), u16(0), u16(0), u16(files.length), u16(files.length), u32(centralBytes.length), u32(centralStart), u16(0));
  return concat(...parts, centralBytes, end);
}

function concat(...chunks: Uint8Array[]) {
  const bytes = new Uint8Array(chunks.reduce((total, chunk) => total + chunk.length, 0));
  let offset = 0;
  chunks.forEach((chunk) => {
    bytes.set(chunk, offset);
    offset += chunk.length;
  });
  return bytes;
}

function u16(value: number) {
  const bytes = new Uint8Array(2);
  new DataView(bytes.buffer).setUint16(0, value, true);
  return bytes;
}

function u32(value: number) {
  const bytes = new Uint8Array(4);
  new DataView(bytes.buffer).setUint32(0, value >>> 0, true);
  return bytes;
}

function crc32(bytes: Uint8Array) {
  let crc = -1;
  for (const byte of bytes) {
    crc ^= byte;
    for (let index = 0; index < 8; index += 1) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return (crc ^ -1) >>> 0;
}
