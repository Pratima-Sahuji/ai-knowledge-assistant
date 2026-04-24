import { Router } from 'express';
import multer from 'multer';
import { uploadDocument, queryDocuments, listDocuments } from '../controllers/document.controller.js';

const router = Router();
const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

router.post('/upload', upload.single('file'), uploadDocument);
router.post('/query', queryDocuments);
router.get('/docs', listDocuments);

export default router;
