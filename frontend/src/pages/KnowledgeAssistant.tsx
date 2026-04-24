import React, { useState } from 'react';
import FileUploader from '../components/Upload/FileUploader';
import ChatInterface from '../components/Chat/ChatInterface';

const KnowledgeAssistant: React.FC = () => {
  const [, setLastUpload] = useState<{ id: string, chunks: number } | null>(null);

  const handleUploadSuccess = (docId: string, chunks: number) => {
    setLastUpload({ id: docId, chunks });
  };

  return (
    <div className="app-container">
      <header>
        <h1>AI Knowledge Assistant</h1>
        <p>Your intelligent companion for document insights and Q&A.</p>
      </header>
      
      <main className="main-layout">
        <aside>
          <FileUploader onUploadSuccess={handleUploadSuccess} />
        </aside>
        
        <section style={{ height: '100%' }}>
          <ChatInterface />
        </section>
      </main>
    </div>
  );
};

export default KnowledgeAssistant;
