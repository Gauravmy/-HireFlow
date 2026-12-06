import { describe, expect, it } from "vitest";
import { deflateRawSync } from "node:zlib";
import { extractPolicyDocument } from "./documents.js";

function samplePdf() {
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>",
    "<< /Length 57 >>\nstream\nBT /F1 12 Tf 72 720 Td (Interview policy evidence) Tj ET\nendstream",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  for (let i = 0; i < objects.length; i++) {
    offsets.push(Buffer.byteLength(pdf, "binary"));
    pdf += `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
  }
  const xref = Buffer.byteLength(pdf, "binary");
  pdf +=
    `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n` +
    offsets
      .slice(1)
      .map((n) => `${String(n).padStart(10, "0")} 00000 n \n`)
      .join("") +
    `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(pdf, "binary");
}
function crc32(buffer: Buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc ^= byte;
    for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function zip(entries: Record<string, string>) {
  const local: Buffer[] = [],
    central: Buffer[] = [];
  let offset = 0;
  for (const [name, value] of Object.entries(entries)) {
    const filename = Buffer.from(name),
      data = Buffer.from(value),
      compressed = deflateRawSync(data),
      crc = crc32(data),
      lh = Buffer.alloc(30);
    lh.writeUInt32LE(0x04034b50, 0);
    lh.writeUInt16LE(20, 4);
    lh.writeUInt16LE(8, 8);
    lh.writeUInt32LE(crc, 14);
    lh.writeUInt32LE(compressed.length, 18);
    lh.writeUInt32LE(data.length, 22);
    lh.writeUInt16LE(filename.length, 26);
    local.push(lh, filename, compressed);
    const ch = Buffer.alloc(46);
    ch.writeUInt32LE(0x02014b50, 0);
    ch.writeUInt16LE(20, 4);
    ch.writeUInt16LE(20, 6);
    ch.writeUInt16LE(8, 10);
    ch.writeUInt32LE(crc, 16);
    ch.writeUInt32LE(compressed.length, 20);
    ch.writeUInt32LE(data.length, 24);
    ch.writeUInt16LE(filename.length, 28);
    ch.writeUInt32LE(offset, 42);
    central.push(ch, filename);
    offset += lh.length + filename.length + compressed.length;
  }
  const dir = Buffer.concat(central),
    end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(Object.keys(entries).length, 8);
  end.writeUInt16LE(Object.keys(entries).length, 10);
  end.writeUInt32LE(dir.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...local, dir, end]);
}
function sampleDocx() {
  return zip({
    "[Content_Types].xml":
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
    "_rels/.rels":
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
    "word/document.xml":
      '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>Interview Policy</w:t></w:r></w:p><w:p><w:r><w:t>Recruiters coordinate interviews with candidates.</w:t></w:r></w:p><w:sectPr/></w:body></w:document>',
  });
}

describe("policy document extraction", () => {
  it("extracts TXT as searchable section text", async () => {
    await expect(
      extractPolicyDocument(
        "policy.txt",
        "text/plain",
        Buffer.from("  Review candidates carefully.  "),
      ),
    ).resolves.toEqual([
      { section: "Section 1", text: "Review candidates carefully." },
    ]);
  });
  it("keeps PDF page numbers for citations", async () => {
    const sections = await extractPolicyDocument(
      "policy.pdf",
      "application/pdf",
      samplePdf(),
    );
    expect(sections[0]).toMatchObject({ section: "Page 1" });
    expect(sections[0]?.text).toContain("Interview policy evidence");
  });
  it("keeps DOCX headings as section citations", async () => {
    const sections = await extractPolicyDocument(
      "policy.docx",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      sampleDocx(),
    );
    expect(sections[0]).toMatchObject({ section: "Interview Policy" });
    expect(sections[0]?.text).toContain("coordinate interviews");
  });
  it("rejects unsupported and malformed file types", async () => {
    await expect(
      extractPolicyDocument(
        "policy.exe",
        "application/octet-stream",
        Buffer.from("x"),
      ),
    ).rejects.toMatchObject({ status: 415 });
    await expect(
      extractPolicyDocument(
        "policy.pdf",
        "application/pdf",
        Buffer.from("not a pdf"),
      ),
    ).rejects.toThrow(/valid PDF/);
  });
});
