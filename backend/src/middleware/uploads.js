import multer from 'multer';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { ApiError } from './security.js';
import sharp from 'sharp';
export const imageDirectory = path.resolve(process.env.UPLOAD_DIR || './storage/images');
export const privateDirectory = path.resolve(process.env.PRIVATE_UPLOAD_DIR || './storage/resumes');
export const imageUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 0 } }).single('file');
export const resumeUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024, files: 1, fields: 0 } }).single('file');
export async function upload(req, res) {
  if (!req.file) throw new ApiError(400, 'Choose a file.');
  let { buffer } = req.file;
  const { mimetype } = req.file;
  const resume = req.path.endsWith('/resume');
  const pdf = resume || req.path.endsWith('/brochure');
  let extension;
  if (pdf) {
    if (mimetype !== 'application/pdf' || buffer.subarray(0, 5).toString() !== '%PDF-' || !buffer.subarray(Math.max(0, buffer.length - 1024)).includes(Buffer.from('%%EOF'))) throw new ApiError(400, 'Upload a valid PDF.');
    extension = 'pdf';
  } else if (mimetype === 'image/jpeg' && buffer[0] === 255 && buffer[1] === 216 && buffer[2] === 255) extension = 'jpg';
  else if (mimetype === 'image/png' && buffer.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) extension = 'png';
  else if (mimetype === 'image/webp' && buffer.subarray(0, 4).toString() === 'RIFF' && buffer.subarray(8, 12).toString() === 'WEBP') extension = 'webp';
  else throw new ApiError(400, 'Upload a JPG, PNG or WebP image.');
  if (!pdf) {
    try {
      // Decode and re-encode to reject malformed images and strip metadata/payloads.
      const image = sharp(buffer, { limitInputPixels: 40000000, failOn: 'error' }).rotate().resize({ width: 4000, height: 4000, fit: 'inside', withoutEnlargement: true });
      buffer = await image.toFormat(extension === 'jpg' ? 'jpeg' : extension).toBuffer();
    } catch { throw new ApiError(400, 'The image is invalid or too large to process.'); }
  }
  const filename = `${randomUUID()}.${extension}`;
  const directory = resume ? privateDirectory : imageDirectory;
  await mkdir(directory, { recursive: true }); await writeFile(path.join(directory, filename), buffer, { flag: 'wx', mode: 0o600 });
  res.status(201).json(resume ? { filename } : { url: `/uploads/${filename}` });
}
