import AdmZip from 'adm-zip';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { validateGameZip } from '../src/services/zipValidator';
import { validateAndNormalizeThumbnail } from '../src/services/imageValidator';

function makeZip(entries: Record<string, string | Buffer>): Buffer {
  const zip = new AdmZip();
  for (const [name, content] of Object.entries(entries)) {
    zip.addFile(name, Buffer.isBuffer(content) ? content : Buffer.from(content, 'utf8'));
  }
  return zip.toBuffer();
}

describe('Game ZIP & image upload pipeline', () => {
  it('accepts a valid HTML5 game ZIP and detects GamesWorld SDK reference', () => {
    const buf = makeZip({
      'index.html': '<!doctype html><script src="games-world-sdk.js"></script><canvas></canvas>',
      'game.js': 'console.log("Games World");',
    });
    const res = validateGameZip(buf);
    expect(res.fileCount).toBe(2);
    expect(res.hasSdkReference).toBe(true);
    expect(res.checksum).toHaveLength(64);
  });

  it('strips a single wrapping root folder when devs zip the folder', () => {
    const buf = makeZip({
      'my-game/index.html': '<html><body>Hi</body></html>',
      'my-game/assets/hero.txt': 'data',
    });
    const res = validateGameZip(buf);
    expect(res.files.some((f) => f.relativePath === 'index.html')).toBe(true);
    expect(res.files.some((f) => f.relativePath === 'assets/hero.txt')).toBe(true);
  });

  it('rejects ZIP archives missing index.html', () => {
    const buf = makeZip({ 'main.js': 'console.log("no html");' });
    expect(() => validateGameZip(buf)).toThrow(/index\.html/i);
  });

  it('blocks dangerous executable and server-side script files', () => {
    const buf = makeZip({
      'index.html': '<html></html>',
      'shell.php': '<?php echo 1; ?>',
    });
    expect(() => validateGameZip(buf)).toThrow(/Blocked file type/i);
  });

  it('blocks path traversal entries inside ZIP archives', () => {
    const zip = new AdmZip();
    const placeholder = 'aa/evil.js';
    zip.addFile(placeholder, Buffer.from('alert(1)'));
    zip.addFile('index.html', Buffer.from('<html></html>'));
    // Patch the raw ZIP headers directly because adm-zip sanitizes "../" inside addFile().
    const malicious = Buffer.from(zip.toBuffer());
    const needle = Buffer.from(placeholder, 'utf8');
    const replacement = Buffer.from('../evil.js', 'utf8');
    let offset = 0;
    let patched = 0;
    while ((offset = malicious.indexOf(needle, offset)) !== -1) {
      replacement.copy(malicious, offset);
      offset += needle.length;
      patched += 1;
    }
    expect(patched).toBeGreaterThanOrEqual(2);
    expect(() => validateGameZip(malicious)).toThrow(/traversal/i);
  });

  it('enforces max uncompressed size (ZIP-bomb protection)', () => {
    const buf = makeZip({
      'index.html': '<html></html>',
      'big.txt': 'A'.repeat(5000),
    });
    expect(() => validateGameZip(buf, { maxUncompressedBytes: 1000 })).toThrow(/uncompressed size/i);
  });

  it('enforces exact 512x512 thumbnail dimensions via sharp', async () => {
    const validPng = await sharp({
      create: { width: 512, height: 512, channels: 4, background: { r: 79, g: 70, b: 229, alpha: 1 } },
    })
      .png()
      .toBuffer();

    const normalized = await validateAndNormalizeThumbnail(validPng);
    expect(normalized.width).toBe(512);
    expect(normalized.height).toBe(512);
    expect(normalized.mimeType).toBe('image/webp');

    const badPng = await sharp({
      create: { width: 400, height: 400, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 1 } },
    })
      .png()
      .toBuffer();

    await expect(validateAndNormalizeThumbnail(badPng)).rejects.toThrow(/512x512/);
  });
});
