import { File, Folder, ImageSource, Utils, knownFolders, path as fsPath } from '@nativescript/core';
import { create as createImagePicker, ImagePickerMediaType } from '@nativescript/imagepicker';
import { openFilePicker } from '@nativescript-community/ui-document-picker';

/**
 * A file the user picked for upload. `source` is a filesystem path, or on
 * Android 11+ a `content://` URI from the system document picker.
 */
export interface PickedDocument {
  name: string;
  size: number;
  /** MIME type, matching the API's accepted types (pdf/png/jpeg). */
  type: string;
  source: string;
}

/** App documents subfolder holding photos prepared for upload. */
const UPLOADS_FOLDER = 'uploads';

const MIME_BY_EXTENSION: Record<string, string> = {
  pdf: 'application/pdf',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  heic: 'image/heic',
};

function fileNameFromPath(filePath: string): string {
  return decodeURIComponent(filePath.split('/').pop() || 'document');
}

function mimeFromName(name: string): string {
  const extension = name.split('.').pop()?.toLowerCase() ?? '';
  return MIME_BY_EXTENSION[extension] ?? '';
}

/**
 * Pick one image from the photo library. Resolves `null` when cancelled.
 *
 * The image is re-encoded as JPEG: iPhone photos are usually HEIC, which the
 * API (PDF/PNG/JPEG only) would reject.
 */
export async function pickPhoto(): Promise<PickedDocument | null> {
  const picker = createImagePicker({
    mode: 'single',
    mediaType: ImagePickerMediaType.Image,
    android: { use_photo_picker: true },
  });

  await picker.authorize();
  const selection = await picker.present();
  const item = selection?.[0];
  if (!item?.asset) return null;

  const image = await ImageSource.fromAsset(item.asset);
  const originalName = item.originalFilename || item.filename || (item.path ? fileNameFromPath(item.path) : 'photo');
  const name = `${originalName.replace(/\.[^.]+$/, '') || 'photo'}.jpg`;
  const folder = Folder.fromPath(fsPath.join(knownFolders.documents().path, UPLOADS_FOLDER));
  const target = fsPath.join(folder.path, `${Date.now()}-${name}`);
  if (!image.saveToFile(target, 'jpg', 85)) {
    throw new Error('Could not prepare the photo for upload. Please try another image.');
  }

  return { name, size: File.fromPath(target).size, type: 'image/jpeg', source: target };
}

/** Pick one PDF/PNG/JPEG from Files (iOS) or the system document picker (Android). */
export async function pickDocumentFile(): Promise<PickedDocument | null> {
  const result = await openFilePicker({
    multipleSelection: false,
    // Mapped to UTTypes on iOS and MIME types on Android by the plugin.
    extensions: ['pdf', 'png', 'jpg', 'jpeg'],
  });
  const source = result?.files?.[0];
  if (!source) return null;

  if (__ANDROID__ && source.startsWith('content://')) {
    return describeContentUri(source);
  }

  const name = fileNameFromPath(source);
  return { name, size: File.fromPath(source).size, type: mimeFromName(name), source };
}

/** Read the full contents of a picked document. */
export function readDocumentBytes(doc: PickedDocument): Uint8Array {
  if (__IOS__) {
    const data = NSData.dataWithContentsOfFile(doc.source);
    if (!data) throw new Error(`Unable to read ${doc.name}`);
    return new Uint8Array(interop.bufferFromData(data)).slice();
  }
  return readAndroidBytes(doc.source);
}

/** Remove copies the image picker made in the app folder. */
export function cleanupPickedDocument(doc: PickedDocument | null): void {
  if (!doc || doc.source.startsWith('content://')) return;
  const uploads = fsPath.join(knownFolders.documents().path, UPLOADS_FOLDER);
  if (doc.source.startsWith(uploads) && File.exists(doc.source)) {
    File.fromPath(doc.source).remove().catch(() => undefined);
  }
}

// --- Android helpers -------------------------------------------------------

function describeContentUri(uriString: string): PickedDocument {
  const context = Utils.android.getApplicationContext();
  const resolver = context.getContentResolver();
  const uri = android.net.Uri.parse(uriString);

  let name = 'document';
  let size = 0;
  const cursor = resolver.query(uri, null, null, null, null);
  if (cursor) {
    try {
      if (cursor.moveToFirst()) {
        const nameIndex = cursor.getColumnIndex(android.provider.OpenableColumns.DISPLAY_NAME);
        const sizeIndex = cursor.getColumnIndex(android.provider.OpenableColumns.SIZE);
        if (nameIndex >= 0) name = cursor.getString(nameIndex) || name;
        if (sizeIndex >= 0 && !cursor.isNull(sizeIndex)) size = Number(cursor.getLong(sizeIndex));
      }
    } finally {
      cursor.close();
    }
  }

  const type = resolver.getType(uri) || mimeFromName(name);
  return { name, size, type, source: uriString };
}

function readAndroidBytes(source: string): Uint8Array {
  const context = Utils.android.getApplicationContext();
  const input: java.io.InputStream = source.startsWith('content://')
    ? context.getContentResolver().openInputStream(android.net.Uri.parse(source))
    : new java.io.FileInputStream(source);

  const output = new java.io.ByteArrayOutputStream();
  try {
    const buffer = (Array as any).create('byte', 16384);
    let read: number;
    while ((read = input.read(buffer)) !== -1) {
      output.write(buffer, 0, read);
    }
  } finally {
    input.close();
  }

  // Copy through a direct ByteBuffer: ArrayBuffer.from() maps it without a
  // per-byte JNI round trip, which matters for files up to 10 MB.
  const bytes = output.toByteArray();
  const direct = java.nio.ByteBuffer.allocateDirect(bytes.length);
  direct.put(bytes);
  direct.rewind();
  const arrayBuffer = (ArrayBuffer as any).from(direct) as ArrayBuffer;
  return new Uint8Array(arrayBuffer).slice();
}
