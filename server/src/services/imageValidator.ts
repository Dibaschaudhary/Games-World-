import sharp from 'sharp';
import { BadRequestError } from '../utils/errors';

const ALLOWED_IMAGE_FORMATS = new Set(['jpeg', 'png', 'webp']);

export interface ValidatedImage {
  buffer: Buffer;
  width: number;
  height: number;
  mimeType: string;
  extension: string;
}

export async function validateAndNormalizeThumbnail(input: Buffer): Promise<ValidatedImage> {
  let metadata: sharp.Metadata;
  try {
    metadata = await sharp(input).metadata();
  } catch {
    throw new BadRequestError('Thumbnail file is not a valid image.');
  }

  if (!metadata.format || !ALLOWED_IMAGE_FORMATS.has(metadata.format)) {
    throw new BadRequestError('Thumbnail must be a PNG, JPEG, or WebP image.');
  }
  if (metadata.width !== 512 || metadata.height !== 512) {
    throw new BadRequestError(
      `Thumbnail must be exactly 512x512 pixels (received ${metadata.width ?? 0}x${metadata.height ?? 0}).`,
    );
  }

  const output = await sharp(input).webp({ quality: 88 }).toBuffer();
  return {
    buffer: output,
    width: 512,
    height: 512,
    mimeType: 'image/webp',
    extension: 'webp',
  };
}

export async function validateAndNormalizeCover(input: Buffer): Promise<ValidatedImage> {
  let metadata: sharp.Metadata;
  try {
    metadata = await sharp(input).metadata();
  } catch {
    throw new BadRequestError('Cover image file is not a valid image.');
  }

  if (!metadata.format || !ALLOWED_IMAGE_FORMATS.has(metadata.format)) {
    throw new BadRequestError('Cover image must be a PNG, JPEG, or WebP image.');
  }
  if ((metadata.width ?? 0) < 640 || (metadata.height ?? 0) < 360) {
    throw new BadRequestError('Cover image must be at least 640x360 pixels.');
  }

  const output = await sharp(input)
    .resize({ width: 1280, height: 720, fit: 'cover', withoutEnlargement: true })
    .webp({ quality: 86 })
    .toBuffer();

  const outMeta = await sharp(output).metadata();
  return {
    buffer: output,
    width: outMeta.width ?? 1280,
    height: outMeta.height ?? 720,
    mimeType: 'image/webp',
    extension: 'webp',
  };
}

export async function validateAndNormalizeScreenshot(input: Buffer): Promise<ValidatedImage> {
  let metadata: sharp.Metadata;
  try {
    metadata = await sharp(input).metadata();
  } catch {
    throw new BadRequestError('Screenshot file is not a valid image.');
  }

  if (!metadata.format || !ALLOWED_IMAGE_FORMATS.has(metadata.format)) {
    throw new BadRequestError('Screenshots must be PNG, JPEG, or WebP images.');
  }
  if ((metadata.width ?? 0) < 320 || (metadata.height ?? 0) < 200) {
    throw new BadRequestError('Screenshots must be at least 320x200 pixels.');
  }

  const output = await sharp(input)
    .resize({ width: 1280, height: 720, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 84 })
    .toBuffer();

  const outMeta = await sharp(output).metadata();
  return {
    buffer: output,
    width: outMeta.width ?? metadata.width ?? 1280,
    height: outMeta.height ?? metadata.height ?? 720,
    mimeType: 'image/webp',
    extension: 'webp',
  };
}
