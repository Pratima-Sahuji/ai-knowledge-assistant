import mongoose from 'mongoose';

const DocumentSchema = new mongoose.Schema({
  documentId: { type: String, required: true, unique: true },
  fileName: { type: String, required: true },
  uploadTimestamp: { type: Date, default: Date.now },
  numberOfChunks: { type: Number, default: 0 },
});

export default mongoose.model('Document', DocumentSchema);
