import multer from "multer";
import path from "path";

const generateUniqueFilename = (originalname) => {
  const ext = path.extname(originalname); // Get file extension
  const name = path.basename(originalname, ext); // Get file name without extension
  const timestamp = Date.now(); // Current timestamp
  const randomStr = Math.random().toString(36).substring(2, 8); // Random string
  return `${name}-${timestamp}-${randomStr}${ext}`; // Unique filename
};

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "./public/temp"); // Folder to save uploads
  },
  filename: function (req, file, cb) {
    const uniqueFilename = generateUniqueFilename(file.originalname);
    cb(null, uniqueFilename);
  },
});

// ✅ Add limits + optional file type filter
const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|webp/;
  const ext = path.extname(file.originalname).toLowerCase();
  if (allowedTypes.test(ext)) {
    cb(null, true);
  } else {
    cb(new Error("Only images (jpeg, jpg, png, webp) are allowed"), false);
  }
};

export const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB per file
  fileFilter,
});
