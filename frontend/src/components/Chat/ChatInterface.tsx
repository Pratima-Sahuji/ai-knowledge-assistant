import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, ShieldCheck } from 'lucide-react';
import api from '../../api';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  sources?: any[];
  confidence?: number;
  isError?: boolean;
}

const ChatInterface: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([{
    role: 'assistant',
    content: 'Hello! I am your AI Knowledge Assistant. Ask me anything based on the documents you have uploaded.'
  }]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMessage = input;
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setIsLoading(true);

    try {
      const response = await api.post('/query', { question: userMessage });
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: response.data.answer,
        sources: response.data.sources,
        confidence: response.data.confidence
      }]);
    } catch (error: any) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: error.response?.data?.answer || "An unexpected error occurred while querying.",
        isError: true,
        confidence: 0
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="glass-panel chat-container">
      <div className="chat-history">
        {messages.map((msg, idx) => (
          <div key={idx} className={`message ${msg.role} ${msg.isError ? 'error' : ''}`}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem', padding: '0 0.5rem' }}>
              {msg.role === 'assistant' ? <Bot size={16} /> : <User size={16} />}
              <span style={{ fontSize: '0.85rem', fontWeight: 500 }}>
                {msg.role === 'assistant' ? 'AI Assistant' : 'You'}
              </span>
            </div>
            
            <div className="message-bubble">
              <p>{msg.content}</p>
              
              {/* Confidence Badge */}
              {msg.role === 'assistant' && msg.confidence !== undefined && msg.confidence > 0 && (
                <div className="confidence-badge">
                  <ShieldCheck size={14} />
                  Confidence: { (msg.confidence * 100).toFixed(1) }%
                </div>
              )}

              {/* Source Attributions */}
              {msg.sources && msg.sources.length > 0 && (
                <div style={{ marginTop: '1rem' }}>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Sources:</span>
                  {msg.sources.map((s, i) => (
                    <div key={i} className="source-attribution">
                      <div style={{ fontWeight: 600, marginBottom: '0.25rem' }}>📄 {s.metadata?.fileName || 'Document'}</div>
                      <span style={{ opacity: 0.8 }}>"{s.text}"</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="message assistant">
            <div className="message-bubble" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <div className="spinner" style={{ width: '16px', height: '16px', border: '2px solid var(--primary)', borderTopColor: 'transparent', borderRadius: '50%' }}></div>
              Thinking...
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="chat-input-area">
        <input
          type="text"
          className="chat-input"
          placeholder="Ask a question about your documents..."
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleSend()}
          disabled={isLoading}
        />
        <button 
          className="send-btn" 
          onClick={handleSend}
          disabled={isLoading || !input.trim()}
        >
          <Send size={20} style={{ marginLeft: '-2px' }} />
        </button>
      </div>
    </div>
  );
};

export default ChatInterface;
