const path = require('path');
const crypto = require('crypto');
const multer = require('multer');

const MAX_SIZE = 2 * 1024 * 1024; // 2 MB
const ALLOWED = {
  '.pdf': ['application/pdf'],
  '.docx': ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/octet-stream', 'application/zip'],
  '.txt': ['text/plain'],
};

function fileFilter(allowedExt) {
  return (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!allowedExt.includes(ext) || !ALLOWED[ext].includes(file.mimetype)) {
      const err = new Error(`Only ${allowedExt.map((e) => e.slice(1).toUpperCase()).join(', ')} files are allowed.`);
      err.status = 400;
      return cb(err);
    }
    cb(null, true);
  };
}

/** Keeps the file in memory — used by the ATS analyzer (file is never written to disk). */
const cvMemory = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_SIZE }, fileFilter: fileFilter(['.pdf', '.docx', '.txt']) });

/** Stores the CV on disk — used by expert requests so the expert can download it. */
const cvDisk = multer({
  storage: multer.diskStorage({
    destination: path.join(__dirname, '..', 'uploads'),
    filename: (req, file, cb) => cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${path.extname(file.originalname).toLowerCase()}`),
  }),
  limits: { fileSize: MAX_SIZE },
  fileFilter: fileFilter(['.pdf', '.docx']),
});

module.exports = { cvMemory, cvDisk };
