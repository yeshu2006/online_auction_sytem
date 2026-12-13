const multer = require('multer');

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB per image
    files: 4,
  },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_TYPES.includes(file.mimetype)) {
      const err = new Error('Only JPG, PNG, and WebP images are allowed');
      err.statusCode = 400;
      return cb(err);
    }
    return cb(null, true);
  },
});

/**
 * Wraps Multer upload.array('images', 4) so upload errors return clean 400 JSON.
 */
const uploadImages = (req, res, next) => {
  upload.array('images', 4)(req, res, (err) => {
    if (!err) return next();

    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ message: 'Each image must be 5 MB or smaller' });
      }
      if (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE') {
        return res.status(400).json({ message: 'You can upload up to 4 images per listing' });
      }
      return res.status(400).json({ message: err.message });
    }

    return res.status(err.statusCode || 400).json({ message: err.message });
  });
};

module.exports = { uploadImages };
