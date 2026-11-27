import { crc32 } from "node:zlib";
import JSZip from "jszip";
import mammoth from "mammoth";
import { fromBufferPromise } from "yauzl";

const MAX_ENTRIES = 256;
const MAX_ENTRY_BYTES = 8 * 1024 * 1024;
const MAX_EXTRACTED_BYTES = 32 * 1024 * 1024;
const MAX_TEXT_LENGTH = 200_000;

export async function extractTextFromDocx(buffer: Buffer): Promise<string> {
  const archive = await fromBufferPromise(buffer, { strictFileNames: true, validateEntrySizes: true });
  if (archive.entryCount > MAX_ENTRIES) throw new Error("DOCX contains too many parts");

  // Mammoth only sees the bounded bytes emitted by the ZIP reader.
  const validated = new JSZip();
  let totalSize = 0;
  for await (const entry of archive.eachEntry()) {
    const name = entry.fileName;
    if (name.endsWith("/")) continue;
    if (name.length > 1024 || name.split("/").some((part) => !part || part === ".") || validated.file(name)) {
      throw new Error("Invalid DOCX part name");
    }

    const size = entry.uncompressedSize;
    totalSize += size;
    if (size > MAX_ENTRY_BYTES || totalSize > MAX_EXTRACTED_BYTES) throw new Error("DOCX exceeds size limits");

    const data = Buffer.alloc(size);
    let offset = 0;
    for await (const chunk of await archive.openReadStreamPromise(entry)) {
      if (offset + chunk.length > size) throw new Error("Invalid DOCX part size");
      data.set(chunk, offset);
      offset += chunk.length;
    }
    if (offset !== size || crc32(data) !== entry.crc32) throw new Error("Invalid DOCX part data");
    validated.file(name, data, { createFolders: false });
  }

  if (!validated.file("[Content_Types].xml")) throw new Error("Invalid DOCX package");
  const safeBuffer = await validated.generateAsync({ type: "nodebuffer", compression: "STORE" });
  const result = await mammoth.extractRawText({ buffer: safeBuffer });
  if (result.value.length > MAX_TEXT_LENGTH) throw new Error("DOCX has too much text");
  return result.value || "";
}
