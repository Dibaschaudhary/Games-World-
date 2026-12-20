import path from 'node:path';
import AdmZip from 'adm-zip';
import mime from 'mime-types';
import { env } from '../config/env';
import { sha256Hex } from '../utils/crypto';
import { BadRequestError } from '../utils/errors';

const BLOCKED_EXTENSIONS = new Set([
  '.exe', '.bat', '.cmd', '.sh', '.bash', '.ps1', '.php', '.phtml', '.py', '.rb',
  '.pl', '.cgi', '.jsp', '.asp', '.aspx', '.dll', '.so', '.dylib', '.bin', '.msi',
  '.jar', '.war', '.com', '.scr', '.vbs', '.hta', '.htaccess', '.env', '.sql', '.pem',
]);

const ALLOWED_EXTENSIONS = new Set([
  '.html', '.htm', '.js', '.mjs', '.css', '.json', '.wasm', '.data', '.pck',
  '.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg', '.ico', '.avif',
  '.mp3', '.ogg', '.wav', '.m4a', '.aac', '.webm', '.mp4',
  '.woff', '.woff2', '.ttf', '.otf', '.eot',
  '.txt', '.xml', '.csv', '.atlas', '.fnt', '.glb', '.gltf', '.obj', '.mtl', '.plist',
  '.mem', '.symbols', '.br', '.gz', '.unityweb',
]);

export interface ValidatedZipFile {
  relativePath: string;
  buffer: Buffer;
  sizeBytes: number;
  mimeType: string;
  sha256: string;
  isIndexHtml: boolean;
}

export interface ValidatedZipResult {
  checksum: string;
  zipSizeBytes: number;
  totalUncompressedBytes: number;
  fileCount: number;
  files: ValidatedZipFile[];
  hasSdkReference: boolean;
}

function normalizeEntryPath(rawName: string): string {
  // Block null bytes, absolute paths, Windows drive letters, and backslashes
  if (rawName.includes('\0')) {
    throw new BadRequestError('ZIP archive contains an invalid filename.');
  }
  const slashNormalized = rawName.replace(/\\/g, '/').replace(/^\/+/, '');
  if (/^[a-zA-Z]:/.test(slashNormalized)) {
    throw new BadRequestError('ZIP archive must not contain absolute drive paths.');
  }

  const posix = path.posix.normalize(slashNormalized);
  if (posix.startsWith('..') || posix.includes('/../') || posix === '..' || posix.startsWith('/')) {
    throw new BadRequestError(`ZIP path traversal blocked: ${rawName}`);
  }
  return posix;
}

export function validateGameZip(
  zipBuffer: Buffer,
  limits?: {
    maxZipBytes?: number;
    maxUncompressedBytes?: number;
    maxFileCount?: number;
  },
): ValidatedZipResult {
  const maxZipBytes = limits?.maxZipBytes ?? env.MAX_ZIP_UPLOAD_BYTES;
  const maxUncompressedBytes = limits?.maxUncompressedBytes ?? env.MAX_UNCOMPRESSED_BYTES;
  const maxFileCount = limits?.maxFileCount ?? env.MAX_ZIP_FILE_COUNT;

  if (zipBuffer.length === 0) {
    throw new BadRequestError('Uploaded ZIP file is empty.');
  }
  if (zipBuffer.length > maxZipBytes) {
    throw new BadRequestError(`ZIP archive exceeds maximum size of ${Math.round(maxZipBytes / 1024 / 1024)} MB.`);
  }

  let zip: AdmZip;
  try {
    zip = new AdmZip(zipBuffer);
  } catch {
    throw new BadRequestError('Uploaded file is not a valid ZIP archive.');
  }

  const entries = zip.getEntries();
  if (entries.length === 0) {
    throw new BadRequestError('ZIP archive contains no files.');
  }

  const rawFiles: { path: string; entry: AdmZip.IZipEntry }[] = [];
  for (const entry of entries) {
    if (entry.isDirectory) continue;
    const normalized = normalizeEntryPath(entry.entryName);
    if (!normalized || normalized === '.' || normalized.startsWith('__MACOSX/') || path.posix.basename(normalized) === '.DS_Store') {
      continue;
    }
    rawFiles.push({ path: normalized, entry });
  }

  if (rawFiles.length === 0) {
    throw new BadRequestError('ZIP archive contains no usable game files.');
  }
  if (rawFiles.length > maxFileCount) {
    throw new BadRequestError(`ZIP archive contains too many files (${rawFiles.length} > max ${maxFileCount}).`);
  }

  // Strip a single wrapping root folder if developers zipped the folder itself (e.g. my-game/index.html)
  const firstSegments = new Set(rawFiles.map((f) => f.path.split('/')[0]));
  const hasRootIndex = rawFiles.some((f) => f.path.toLowerCase() === 'index.html');
  const stripPrefix =
    !hasRootIndex &&
    firstSegments.size === 1 &&
    rawFiles.every((f) => f.path.includes('/'))
      ? `${Array.from(firstSegments)[0]}/`
      : '';

  let totalUncompressedBytes = 0;
  let foundIndexHtml = false;
  let hasSdkReference = false;
  const validatedFiles: ValidatedZipFile[] = [];

  for (const item of rawFiles) {
    const cleanPath = stripPrefix ? item.path.slice(stripPrefix.length) : item.path;
    const safePath = normalizeEntryPath(cleanPath);
    const ext = path.posix.extname(safePath).toLowerCase();
    const baseName = path.posix.basename(safePath).toLowerCase();

    if (BLOCKED_EXTENSIONS.has(ext) || BLOCKED_EXTENSIONS.has(baseName)) {
      throw new BadRequestError(`Blocked file type detected in ZIP: ${safePath}`);
    }
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      throw new BadRequestError(`Unsupported file extension "${ext || 'none'}" in ZIP: ${safePath}`);
    }

    // Declared uncompressed size guard before inflating (ZIP bomb protection)
    const declaredSize = item.entry.header.size;
    if (declaredSize > maxUncompressedBytes || totalUncompressedBytes + declaredSize > maxUncompressedBytes) {
      throw new BadRequestError('ZIP archive exceeds maximum uncompressed size limit.');
    }

    const buffer = item.entry.getData();
    totalUncompressedBytes += buffer.length;
    if (totalUncompressedBytes > maxUncompressedBytes) {
      throw new BadRequestError('ZIP archive exceeds maximum uncompressed size limit (ZIP-bomb protection).');
    }

    const isIndexHtml = safePath.toLowerCase() === 'index.html';
    if (isIndexHtml) {
      foundIndexHtml = true;
      const htmlText = buffer.toString('utf8');
      if (htmlText.includes('games-world-sdk.js') || htmlText.includes('GamesWorld')) {
        hasSdkReference = true;
      }
    }

    const guessedMime = mime.lookup(safePath) || 'application/octet-stream';
    validatedFiles.push({
      relativePath: safePath,
      buffer,
      sizeBytes: buffer.length,
      mimeType: typeof guessedMime === 'string' ? guessedMime : 'application/octet-stream',
      sha256: sha256Hex(buffer),
      isIndexHtml,
    });
  }

  if (!foundIndexHtml) {
    throw new BadRequestError('ZIP archive must contain an index.html file at the root of the game build.');
  }

  return {
    checksum: sha256Hex(zipBuffer),
    zipSizeBytes: zipBuffer.length,
    totalUncompressedBytes,
    fileCount: validatedFiles.length,
    files: validatedFiles,
    hasSdkReference,
  };
}
