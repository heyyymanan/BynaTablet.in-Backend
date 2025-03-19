import multer from "multer";
import path from "path";


const generateUniqueFilename = (originalname) => {
    const ext = path.extname(originalname); // Get file extension
    const name = path.basename(originalname, ext); // Get file name without extension
    const timestamp = Date.now(); // Correct way to get current timestamp in milliseconds
    const randomStr = Math.random().toString(36).substring(2, 8); // Generate random string
    return `${name}-${timestamp}-${randomStr}${ext}`; // Unique filename
};


const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, "./public/temp");  // Set destination folder
    },
    filename: function (req, file, cb) {
        const uniqueFilename = generateUniqueFilename(file.originalname);  
        cb(null, uniqueFilename);  
    }
})

export const upload = multer({ storage });
