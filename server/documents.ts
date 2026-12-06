import mammoth from "mammoth";

export type ExtractedSection = { section: string; text: string };
export class DocumentInputError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
  }
}
const cleanHtml = (html: string) =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
const chunk = (sections: ExtractedSection[], limit = 1200) =>
  sections.flatMap(({ section, text }) => {
    const clean = text.replace(/\0/g, "").trim();
    const parts = clean.match(new RegExp(`[\\s\\S]{1,${limit}}`, "g")) || [];
    return parts
      .map((part) => ({ section, text: part.trim() }))
      .filter((part) => part.text.length > 0);
  });

export async function extractPolicyDocument(
  filename: string,
  mimeType: string,
  buffer: Buffer,
): Promise<ExtractedSection[]> {
  const ext = filename.split(".").pop()?.toLowerCase();
  if (!ext || !["txt", "csv", "pdf", "docx"].includes(ext))
    throw new DocumentInputError(
      "Supported policy formats are PDF, DOCX, TXT and CSV.",
      415,
    );
  if (ext === "pdf") {
    if (
      mimeType !== "application/pdf" ||
      buffer.subarray(0, 8).toString("ascii").trimStart().slice(0, 5) !==
        "%PDF-"
    )
      throw new DocumentInputError("The file is not a valid PDF document.");
    // Loaded on demand: pdfjs touches browser-only globals at import time,
    // which must not take down the whole API when PDFs are never uploaded.
    const { PDFParse } = await import("pdf-parse");
    const parser = new PDFParse({ data: new Uint8Array(buffer), verbosity: 0 });
    try {
      const info = await parser.getInfo();
      if (info.total > 200)
        throw new DocumentInputError(
          "PDFs may contain no more than 200 pages.",
          413,
        );
      const parsed = await parser.getText({
        first: 200,
        itemJoiner: " ",
        lineEnforce: true,
      });
      const sections = parsed.pages
        .map((page) => ({
          section: `Page ${page.num}`,
          text: page.text.trim(),
        }))
        .filter((section) => section.text.length > 0);
      if (!sections.length)
        throw new DocumentInputError("No readable text was found in the PDF.");
      return chunk(sections);
    } catch (error) {
      if (error instanceof DocumentInputError) throw error;
      throw new DocumentInputError(
        "The PDF could not be read. Check that it is not encrypted or damaged.",
      );
    }
  }
  if (ext === "docx") {
    if (
      mimeType !==
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
      buffer.subarray(0, 2).toString("ascii") !== "PK"
    )
      throw new DocumentInputError("The file is not a valid DOCX document.");
    try {
      const { value: html } = await mammoth.convertToHtml(
        { buffer },
        { externalFileAccess: false },
      );
      const blocks = [
        ...html.matchAll(/<(h[1-6]|p)\b[^>]*>([\s\S]*?)<\/\1>/gi),
      ];
      let heading = "Section 1";
      let text = "";
      const sections: ExtractedSection[] = [];
      const flush = () => {
        if (text.trim()) sections.push({ section: heading, text: text.trim() });
        text = "";
      };
      for (const match of blocks) {
        const block = cleanHtml(match[2] || "");
        if (!block) continue;
        if (match[1]?.toLowerCase().startsWith("h")) {
          flush();
          heading = block.slice(0, 120);
        } else text += `${block}\n`;
      }
      flush();
      if (!sections.length) {
        const raw = (await mammoth.extractRawText({ buffer })).value;
        if (raw.trim()) sections.push({ section: "Section 1", text: raw });
      }
      if (!sections.length)
        throw new DocumentInputError("No readable text was found in the DOCX.");
      return chunk(sections);
    } catch (error) {
      if (error instanceof DocumentInputError) throw error;
      throw new DocumentInputError(
        "The DOCX could not be read. Check that it is not damaged.",
      );
    }
  }
  if (
    ![
      "text/plain",
      "text/csv",
      "application/vnd.ms-excel",
      "application/octet-stream",
    ].includes(mimeType)
  )
    throw new DocumentInputError(
      "The file content type does not match a text document.",
    );
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(buffer);
  } catch {
    throw new DocumentInputError(
      "The text file must use valid UTF-8 encoding.",
    );
  }
  const clean = text.replace(/\0/g, "").trim();
  if (!clean)
    throw new DocumentInputError("The document contains no readable text.");
  return chunk([{ section: "Section 1", text: clean }]);
}
