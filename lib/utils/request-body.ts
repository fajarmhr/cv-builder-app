export class PayloadTooLargeError extends Error {}

export async function readJsonWithLimit(request: Request, maxBytes: number): Promise<unknown> {
  const bytes = await readBodyWithLimit(request, maxBytes);
  return JSON.parse(new TextDecoder().decode(bytes));
}

export async function readFormDataWithLimit(request: Request, maxBytes: number): Promise<FormData> {
  const contentType = request.headers.get("content-type") ?? "";
  if (!/^multipart\/form-data\s*;/i.test(contentType)) throw new Error("Expected multipart form data");

  const bytes = await readBodyWithLimit(request, maxBytes);
  return new Response(bytes, { headers: { "Content-Type": contentType } }).formData();
}

export async function readBodyWithLimit(
  { body, headers }: Pick<Request, "body" | "headers">,
  maxBytes: number
): Promise<Uint8Array<ArrayBuffer>> {
  if (Number(headers.get("content-length")) > maxBytes) {
    await body?.cancel();
    throw new PayloadTooLargeError();
  }
  if (!body) return new Uint8Array();

  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let length = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > maxBytes) {
        await reader.cancel();
        throw new PayloadTooLargeError();
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return bytes;
}
