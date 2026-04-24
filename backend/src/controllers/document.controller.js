import { v4 as uuidv4 } from 'uuid';
import { ragService } from '../services/rag.service.js';
import Document from '../models/Document.js';

export const uploadDocument = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: true, answer: 'No file uploaded. Please upload a PDF or TXT file.' });
    }

    const { originalname, mimetype, buffer } = req.file;
    if (mimetype !== 'application/pdf' && mimetype !== 'text/plain') {
      return res.status(400).json({ error: true, answer: 'Invalid file type. Only PDF and TXT are allowed.' });
    }

    console.log(`[Controller] File uploaded: ${originalname}`);

    // Extract text
    const text = await ragService.extractText(buffer, mimetype);

    const documentId = uuidv4();
    
    // Process and store in Pinecone
    const numberOfChunks = await ragService.processAndStoreDocument(text, documentId, originalname);

    // Save metadata in MongoDB/Fallback
    const newDoc = new Document({
      documentId,
      fileName: originalname,
      numberOfChunks
    });
    
    try {
        await newDoc.save();
        console.log(`[Controller] Metadata saved to DB`);
    } catch (e) {
        console.error('[Controller] DB save failed, but vector stored successfully.', e);
    }

    return res.status(200).json({
      message: 'Document processed successfully',
      documentId,
      chunks: numberOfChunks
    });
  } catch (error) {
    console.error('[Controller Error] File upload error: ', error);
    return res.status(500).json({ error: true, answer: 'Failed to process document' });
  }
};

export const queryDocuments = async (req, res) => {
  try {
    const { question } = req.body;
    if (!question) {
      return res.status(400).json({ error: true, answer: 'Question is required' });
    }

    const result = await ragService.query(question);
    
    return res.status(200).json(result);
  } catch (error) {
    console.error('[Controller Error] Query error: ', error);
    if (error.message === 'OpenAI API Failure') {
      return res.status(503).json({
        answer: "AI service is temporarily unavailable. Please try again.",
        error: true
      });
    }
    return res.status(500).json({
      answer: "Search service is currently unavailable.",
      error: true
    });
  }
};

export const listDocuments = async (req, res) => {
  try {
    const docs = await Document.find().sort({ uploadTimestamp: -1 }).select('-__v -_id');
    return res.status(200).json(docs);
  } catch (error) {
    console.error('[Controller Error] List docs error: ', error);
    return res.status(500).json({ error: true, message: 'Failed to list documents' });
  }
};
