const path = require('path');
const { PDFParse } = require('pdf-parse');
const mammoth = require('mammoth');

/** Extracts plain text from an uploaded CV buffer (PDF, DOCX or TXT). */
async function extractText(file) {
  const ext = path.extname(file.originalname).toLowerCase();
  if (ext === '.pdf') {
    const parser = new PDFParse({ data: file.buffer });
    try {
      const out = await parser.getText();
      return { text: out.text || '', pages: out.total, fileType: 'pdf' };
    } finally {
      await parser.destroy();
    }
  }
  if (ext === '.docx') {
    const out = await mammoth.extractRawText({ buffer: file.buffer });
    return { text: out.value || '', pages: null, fileType: 'docx' };
  }
  return { text: file.buffer.toString('utf8'), pages: null, fileType: 'txt' };
}

module.exports = { extractText };
