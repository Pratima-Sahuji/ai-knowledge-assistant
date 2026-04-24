import React, { useState, useRef, ChangeEvent } from 'react';
import { UploadCloud, FileText, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import api from '../../api';

interface FileUploaderProps {
  onUploadSuccess: (docId: string, chunks: number) => void;
}

const FileUploader: React.FC<FileUploaderProps> = ({ onUploadSuccess }) => {
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const selectedFile = e.target.files[0];
      if (selectedFile.type !== 'application/pdf' && selectedFile.type !== 'text/plain') {
        setStatus('error');
        setErrorMessage('Only PDF and TXT files are allowed.');
        setFile(null);
        return;
      }
      setFile(selectedFile);
      setStatus('idle');
      setErrorMessage('');
    }
  };

  const handleUpload = async () => {
    if (!file) return;

    setIsUploading(true);
    setStatus('idle');
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await api.post('/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      setStatus('success');
      onUploadSuccess(response.data.documentId, response.data.chunks);
      setTimeout(() => {
        setFile(null);
        setStatus('idle');
      }, 3000);
    } catch (error: any) {
      setStatus('error');
      setErrorMessage(error.response?.data?.answer || 'Failed to upload document.');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="glass-panel" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <h2 style={{ marginBottom: '1rem', fontWeight: 600 }}>Knowledge Base</h2>
      <p style={{ color: 'var(--text-muted)', marginBottom: '2rem', fontSize: '0.9rem' }}>
        Upload a PDF or Text document to extract insights and chat with it.
      </p>

      <div 
        className="uploader-box" 
        onClick={() => fileInputRef.current?.click()}
      >
        <input 
          type="file" 
          ref={fileInputRef} 
          style={{ display: 'none' }} 
          accept=".pdf,.txt" 
          onChange={handleFileChange}
        />
        
        {!file && status !== 'success' && status !== 'error' && (
          <>
            <UploadCloud size={48} className="uploader-icon" />
            <h3>Click to browse</h3>
            <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem', fontSize: '0.85rem' }}>
              Maximum file size: 10MB
            </p>
          </>
        )}

        {file && status !== 'success' && status !== 'error' && (
          <>
            <FileText size={48} className="uploader-icon" />
            <h3 style={{wordBreak: 'break-all'}}>{file.name}</h3>
            <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem', fontSize: '0.85rem' }}>
              {(file.size / 1024 / 1024).toFixed(2)} MB
            </p>
          </>
        )}

        {status === 'error' && (
          <>
            <AlertCircle size={48} style={{ color: 'var(--error)', marginBottom: '1rem' }} />
            <h3 style={{ color: 'var(--error)' }}>Upload Failed</h3>
            <p style={{ color: 'var(--error)', marginTop: '0.5rem', fontSize: '0.85rem' }}>
              {errorMessage}
            </p>
          </>
        )}

        {status === 'success' && (
          <>
            <CheckCircle size={48} style={{ color: 'var(--success)', marginBottom: '1rem' }} />
            <h3 style={{ color: 'var(--success)' }}>Upload Complete</h3>
            <p style={{ color: 'var(--success)', marginTop: '0.5rem', fontSize: '0.85rem' }}>
              Document properly embedded.
            </p>
          </>
        )}
      </div>

      <button 
        className="upload-btn" 
        onClick={handleUpload} 
        disabled={!file || isUploading || status === 'success'}
        style={{ alignSelf: 'center' }}
      >
        {isUploading ? (
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Loader2 size={18} className="spinner" /> Processing...
          </span>
        ) : 'Upload Document'}
      </button>
    </div>
  );
};

export default FileUploader;
