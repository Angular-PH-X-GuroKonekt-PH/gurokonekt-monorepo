import { File, Folder, ImageSource, knownFolders, path as fsPath } from '@nativescript/core';
import { create as createImagePicker, ImagePickerMediaType } from '@nativescript/imagepicker';
import { PickedDocument } from './picked-document';

/** Web avatar-validation.util.ts limit. */
const MAX_AVATAR_BYTES = 5 * 1024 * 1024;
/** Web avatar-crop-modal output: round crop, resized to 512×512 at most, PNG. */
const AVATAR_SIZE = 512;
const UPLOADS_FOLDER = 'uploads';

export class AvatarValidationError extends Error {}

/**
 * Pick a profile photo, center-crop it to a square and save a ≤512px PNG,
 * like the web's crop modal (which lets the user move the circle; the app
 * crops the middle). Resolves `null` when cancelled.
 */
export async function pickAvatar(): Promise<PickedDocument | null> {
  const picker = createImagePicker({
    mode: 'single',
    mediaType: ImagePickerMediaType.Image,
    android: { use_photo_picker: true },
  });
  await picker.authorize();
  const selection = await picker.present();
  const item = selection?.[0];
  if (!item?.asset) return null;

  // Same rules and wording as the web; the format check is moot because the
  // app always re-encodes to PNG (iPhone photos arrive as HEIC).
  if (item.filesize && item.filesize > MAX_AVATAR_BYTES) {
    throw new AvatarValidationError('File size must be less than 5MB');
  }

  const source = await ImageSource.fromAsset(item.asset);
  const cropped = cropCenterSquare(source);
  const resized = cropped.width > AVATAR_SIZE ? cropped.resize(AVATAR_SIZE) : cropped;

  const originalName = item.originalFilename || item.filename || 'avatar';
  const name = `${originalName.replace(/\.[^.]+$/, '') || 'avatar'}-cropped.png`;
  const folder = Folder.fromPath(fsPath.join(knownFolders.documents().path, UPLOADS_FOLDER));
  const target = fsPath.join(folder.path, `${Date.now()}-${name}`);
  if (!resized.saveToFile(target, 'png')) {
    throw new AvatarValidationError('Could not crop this image. Please try again.');
  }
  return { name, size: File.fromPath(target).size, type: 'image/png', source: target };
}

function cropCenterSquare(image: ImageSource): ImageSource {
  const side = Math.min(image.width, image.height);
  const x = Math.floor((image.width - side) / 2);
  const y = Math.floor((image.height - side) / 2);
  if (x === 0 && y === 0) return image;

  if (__ANDROID__) {
    const bitmap = android.graphics.Bitmap.createBitmap(image.android as android.graphics.Bitmap, x, y, side, side);
    return new ImageSource(bitmap);
  }
  if (__IOS__) {
    const uiImage = image.ios as UIImage;
    // CGImage is in pixels and ignores orientation; redraw first so the crop matches what the user saw.
    const renderer = UIGraphicsImageRenderer.alloc().initWithSize(uiImage.size);
    const upright = renderer.imageWithActions(() => uiImage.drawInRect(CGRectMake(0, 0, uiImage.size.width, uiImage.size.height)));
    const scale = upright.scale;
    const cgImage = CGImageCreateWithImageInRect(upright.CGImage, CGRectMake(x * scale, y * scale, side * scale, side * scale));
    return new ImageSource(UIImage.imageWithCGImageScaleOrientation(cgImage, scale, UIImageOrientation.Up));
  }
  return image;
}
