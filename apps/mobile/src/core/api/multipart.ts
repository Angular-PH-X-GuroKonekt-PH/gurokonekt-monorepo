/**
 * Builds a multipart/form-data body as an ArrayBuffer, which
 * @nativescript/core Http sends as-is on iOS and Android.
 */
export interface MultipartFile {
  field: string;
  filename: string;
  mimeType: string;
  bytes: Uint8Array;
}

export interface MultipartBody {
  contentType: string;
  data: ArrayBuffer;
}

export function buildMultipart(
  fields: Array<[name: string, value: string]>,
  files: MultipartFile[],
): MultipartBody {
  const boundary = `----GuroKonekt${Date.now().toString(16)}${Math.random().toString(16).slice(2)}`;
  const chunks: Uint8Array[] = [];

  for (const [name, value] of fields) {
    chunks.push(
      utf8(
        `--${boundary}\r\n` +
          `Content-Disposition: form-data; name="${escapeQuotes(name)}"\r\n\r\n` +
          `${value}\r\n`,
      ),
    );
  }

  for (const file of files) {
    chunks.push(
      utf8(
        `--${boundary}\r\n` +
          `Content-Disposition: form-data; name="${escapeQuotes(file.field)}"; filename="${escapeQuotes(file.filename)}"\r\n` +
          `Content-Type: ${file.mimeType}\r\n\r\n`,
      ),
    );
    chunks.push(file.bytes);
    chunks.push(utf8('\r\n'));
  }

  chunks.push(utf8(`--${boundary}--\r\n`));

  const total = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const body = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.length;
  }

  return {
    contentType: `multipart/form-data; boundary=${boundary}`,
    data: body.buffer,
  };
}

function escapeQuotes(value: string): string {
  return value.replace(/"/g, '%22').replace(/\r|\n/g, ' ');
}

/** UTF-8 encode without relying on TextEncoder (not guaranteed on every NS runtime). */
export function utf8(text: string): Uint8Array {
  const out: number[] = [];
  for (let i = 0; i < text.length; i++) {
    let code = text.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdbff && i + 1 < text.length) {
      const next = text.charCodeAt(i + 1);
      if (next >= 0xdc00 && next <= 0xdfff) {
        code = 0x10000 + ((code - 0xd800) << 10) + (next - 0xdc00);
        i++;
      }
    }
    if (code < 0x80) {
      out.push(code);
    } else if (code < 0x800) {
      out.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    } else if (code < 0x10000) {
      out.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
    } else {
      out.push(
        0xf0 | (code >> 18),
        0x80 | ((code >> 12) & 0x3f),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f),
      );
    }
  }
  return new Uint8Array(out);
}
