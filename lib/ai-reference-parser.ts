import 'server-only';

export interface ParsedReferenceDocument {
  filename: string;
  extension: string;
  text: string;
  wordCount: number;
  charCount: number;
  metaSummary: string;
}

const MAX_EXTRACTED_CHARS = 60000;

function normalizeExtractedText(raw: string): string {
  const cleaned = raw
    .replace(/\r\n/g, '\n')
    .replace(/\u0000/g, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{4,}/g, '\n\n\n')
    .trim();

  if (cleaned.length > MAX_EXTRACTED_CHARS) {
    return `${cleaned.slice(0, MAX_EXTRACTED_CHARS)}\n\n[...Document truncated at ${MAX_EXTRACTED_CHARS} characters for optimal AI context processing...]`;
  }
  return cleaned;
}

function countWords(text: string): number {
  const matches = text.trim().match(/\S+/g);
  return matches ? matches.length : 0;
}

function formatExcelCellValue(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    if (Array.isArray(obj.richText)) {
      return obj.richText
        .map((part) => (part && typeof part === 'object' ? String((part as { text?: unknown }).text ?? '') : ''))
        .join('');
    }
    if ('result' in obj && obj.result !== undefined) {
      return formatExcelCellValue(obj.result);
    }
    if ('text' in obj && obj.text !== undefined) {
      return String(obj.text);
    }
  }
  return String(value);
}

function escapeCsvCell(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export async function parseReferenceFile(
  buffer: Buffer,
  filename: string,
  mimeType = ''
): Promise<ParsedReferenceDocument> {
  const lowerName = filename.toLowerCase();
  const ext = lowerName.includes('.') ? lowerName.split('.').pop() || 'txt' : 'txt';
  const normalizedExt = ext.trim();

  let extractedText = '';
  let metaSummary = '';

  if (normalizedExt === 'txt' || normalizedExt === 'md' || mimeType === 'text/plain' || mimeType === 'text/markdown') {
    extractedText = buffer.toString('utf8');
    metaSummary = normalizedExt === 'md' ? 'Markdown Document' : 'Plain Text Document';
  } else if (normalizedExt === 'csv' || mimeType === 'text/csv') {
    extractedText = buffer.toString('utf8');
    metaSummary = 'CSV Data Table';
  } else if (
    normalizedExt === 'xlsx' ||
    normalizedExt === 'xls' ||
    mimeType.includes('spreadsheetml') ||
    mimeType.includes('ms-excel')
  ) {
    if (normalizedExt === 'xls') {
      throw new Error(
        'Legacy binary .xls files are no longer supported for security reasons. Please save the spreadsheet as .xlsx or .csv and re-upload.'
      );
    }
    const ExcelJS = await import('exceljs');
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer as unknown as Parameters<typeof workbook.xlsx.load>[0]);

    const parts: string[] = [];
    for (const worksheet of workbook.worksheets) {
      const rows: string[] = [];
      worksheet.eachRow({ includeEmpty: false }, (row) => {
        const values = Array.isArray(row.values) ? row.values.slice(1) : [];
        const line = values.map((cell) => escapeCsvCell(formatExcelCellValue(cell))).join(',');
        if (line.trim()) {
          rows.push(line);
        }
      });
      if (rows.length > 0) {
        parts.push(`### Spreadsheet Sheet: ${worksheet.name}\n${rows.join('\n')}`);
      }
    }
    extractedText = parts.join('\n\n');
    metaSummary = `Excel Workbook (${workbook.worksheets.length} sheet${workbook.worksheets.length === 1 ? '' : 's'})`;
  } else if (
    normalizedExt === 'docx' ||
    normalizedExt === 'doc' ||
    mimeType.includes('wordprocessingml') ||
    mimeType === 'application/msword'
  ) {
    try {
      const mammoth = await import('mammoth');
      const result = await mammoth.extractRawText({ buffer });
      extractedText = result.value || '';
      metaSummary = 'Microsoft Word Document (.docx)';
    } catch (docxErr) {
      if (normalizedExt === 'doc') {
        const latinText = buffer
          .toString('utf8')
          .replace(/[^\x20-\x7E\u0600-\u06FF\n\r\t]/g, ' ')
          .replace(/\s{3,}/g, '\n');
        extractedText = latinText;
        metaSummary = 'Legacy Word Document (.doc)';
      } else {
        throw docxErr;
      }
    }
  } else if (normalizedExt === 'pdf' || mimeType === 'application/pdf') {
    const { PDFParse } = await import('pdf-parse');
    const parser = new PDFParse({ data: new Uint8Array(buffer) });
    try {
      const textResult = await parser.getText();
      extractedText = textResult.text || '';
      const totalPages = typeof textResult.total === 'number' ? textResult.total : 1;
      metaSummary = `PDF Document (${totalPages} page${totalPages === 1 ? '' : 's'})`;
    } finally {
      await parser.destroy().catch(() => {});
    }
  } else {
    throw new Error(
      `Unsupported reference format ".${normalizedExt}". Please upload PDF (.pdf), Word (.docx/.doc), Excel (.xlsx/.csv), Markdown (.md), or Text (.txt).`
    );
  }

  const finalText = normalizeExtractedText(extractedText);
  if (!finalText) {
    throw new Error(
      `No readable text could be extracted from "${filename}". If it is a scanned image-only PDF or empty document, please provide a text-searchable document.`
    );
  }

  return {
    filename,
    extension: normalizedExt,
    text: finalText,
    wordCount: countWords(finalText),
    charCount: finalText.length,
    metaSummary,
  };
}
