export const BLOCKED_UPLOAD_EXTENSIONS = new Set([
  '.html',
  '.htm',
  '.xhtml',
  '.js',
  '.mjs',
  '.cjs',
  '.ts',
  '.php',
  '.phtml',
  '.exe',
  '.dll',
  '.sh',
  '.bash',
  '.bat',
  '.cmd',
  '.ps1',
  '.vbs',
  '.jar',
  '.msi',
]);

function startsWithBytes(buffer: Buffer, signature: number[]): boolean {
  if (buffer.length < signature.length) return false;
  for (let i = 0; i < signature.length; i += 1) {
    if (buffer[i] !== signature[i]) return false;
  }
  return true;
}

/**
 * Validates file magic bytes against expected extension signatures.
 * Returns true for extensions without a fixed binary signature check.
 */
export function validateFileMagicBytes(buffer: Buffer, ext: string): boolean {
  const normalized = ext.toLowerCase().startsWith('.') ? ext.toLowerCase() : `.${ext.toLowerCase()}`;
  switch (normalized) {
    case '.pdf':
      return startsWithBytes(buffer, [0x25, 0x50, 0x44, 0x46]); // %PDF
    case '.doc':
      return startsWithBytes(buffer, [0xd0, 0xcf, 0x11, 0xe0]); // OLE2 CFB
    case '.docx':
    case '.xlsx':
    case '.zip':
      return startsWithBytes(buffer, [0x50, 0x4b, 0x03, 0x04]); // PK..
    case '.png':
      return startsWithBytes(buffer, [0x89, 0x50, 0x4e, 0x47]); // .PNG
    case '.jpg':
    case '.jpeg':
      return startsWithBytes(buffer, [0xff, 0xd8, 0xff]);
    case '.gif':
      return startsWithBytes(buffer, [0x47, 0x49, 0x46, 0x38]); // GIF8
    case '.webp':
      return (
        buffer.length >= 12 &&
        startsWithBytes(buffer, [0x52, 0x49, 0x46, 0x46]) && // RIFF
        buffer.subarray(8, 12).toString('ascii') === 'WEBP'
      );
    default:
      return true;
  }
}

const UNSAFE_SVG_PATTERNS = [
  /<script\b/i,
  /javascript:/i,
  /vbscript:/i,
  /<foreignObject\b/i,
  /<iframe\b/i,
  /<embed\b/i,
  /<object\b/i,
  /\bon[a-z]+\s*=/i,
];

/**
 * Rejects SVG payloads that contain executable scripts, active elements, or event handlers.
 */
export function isSvgSafe(buffer: Buffer): boolean {
  const content = buffer.toString('utf8');
  return !UNSAFE_SVG_PATTERNS.some((pattern) => pattern.test(content));
}

/**
 * Sanitizes filenames for safe use inside HTTP Content-Disposition headers.
 */
export function sanitizeFilenameForHeader(filename: string): string {
  const base = filename.split(/[\\/]/).pop() || 'file';
  const cleaned = base
    .replace(/[\r\n"<>|:*?]/g, '')
    .replace(/[^\x20-\x7e]/g, '_')
    .trim();
  return cleaned || 'file';
}
