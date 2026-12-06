import { mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import multer from 'multer'

export const uploadsDirectory = fileURLToPath(new URL('../uploads/', import.meta.url))
export const imageExtensions = {
    'image/jpeg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp'
}

mkdirSync(uploadsDirectory, { recursive: true })

const fileFilter = (req, file, callback) => {
    if (!Object.prototype.hasOwnProperty.call(imageExtensions, file.mimetype)) {
        callback(new Error('Upload a JPG, PNG, or WebP image.'))
        return
    }

    callback(null, true)
}

const upload = multer({
    storage: multer.memoryStorage(),
    fileFilter,
    limits: { fileSize: 5 * 1024 * 1024 }
})

export default upload
