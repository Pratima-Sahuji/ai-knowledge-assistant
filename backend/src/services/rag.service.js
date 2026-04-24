import { Pinecone } from '@pinecone-database/pinecone';
import { PineconeStore } from '@langchain/pinecone';
import { OpenAIEmbeddings, ChatOpenAI } from '@langchain/openai';
import { RecursiveCharacterTextSplitter } from '@langchain/textsplitters';
import { PromptTemplate } from '@langchain/core/prompts';
import { StringOutputParser } from '@langchain/core/output_parsers';
import { RunnableSequence, RunnablePassthrough } from '@langchain/core/runnables';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const pdfParse = require('pdf-parse');

const formatDocumentsAsString = (documents) => documents.map((doc) => doc.pageContent).join("\\n\\n");

export class RagService {
  constructor() {
    this.pinecone = null;
    this.embeddings = new OpenAIEmbeddings({
      modelName: 'text-embedding-3-small',
    });
    
    this.chatModel = new ChatOpenAI({
      modelName: 'gpt-3.5-turbo',
      temperature: 0,
      maxTokens: 500
    });
    
    this.initPinecone();
  }

  async initPinecone() {
    if (!process.env.PINECONE_API_KEY) {
      console.warn('[RagService] missing PINECONE_API_KEY');
      return;
    }
    this.pinecone = new Pinecone({
      apiKey: process.env.PINECONE_API_KEY,
    });
    console.log('[RagService] Pinecone client initialized');
  }

  getIndex() {
    if (!this.pinecone) throw new Error('Pinecone not initialized');
    return this.pinecone.index(process.env.PINECONE_INDEX || 'rag-index');
  }

  async extractText(buffer, mimetype) {
    console.log('[RagService] Starting text extraction...');
    if (mimetype === 'application/pdf') {
      const data = await pdfParse(buffer);
      console.log('[RagService] PDF Text extracted');
      return data.text;
    } else {
      const text = buffer.toString('utf-8');
      console.log('[RagService] TXT Text extracted');
      return text;
    }
  }

  async processAndStoreDocument(text, documentId, fileName) {
    console.log('[RagService] Splitting text into chunks...');
    const splitter = new RecursiveCharacterTextSplitter({
      chunkSize: 1000,
      chunkOverlap: 200,
    });

    const output = await splitter.createDocuments([text], [{ documentId, fileName }]);
    console.log(`[RagService] Created ${output.length} chunks`);

    if (!process.env.PINECONE_API_KEY) {
       console.log('[RagService] Skipping Pinecone upload, no API key');
       return output.length;
    }

    const pineconeIndex = this.getIndex();
    await PineconeStore.fromDocuments(output, this.embeddings, {
      pineconeIndex,
    });
    
    console.log('[RagService] Embeddings created and stored in Pinecone successfully.');
    return output.length;
  }

  async query(question) {
    console.log(`[RagService] Query received: "${question}"`);
    
    if (!process.env.PINECONE_API_KEY) {
        throw new Error('Pinecone not configured.');
    }
    if (!process.env.OPENAI_API_KEY) {
        throw new Error('OpenAI not configured.');
    }

    const pineconeIndex = this.getIndex();
    const vectorStore = await PineconeStore.fromExistingIndex(this.embeddings, { pineconeIndex });
    
    console.log('[RagService] Fetching similar documents...');
    const results = await vectorStore.similaritySearchWithScore(question, 4); 
    console.log(`[RagService] Retrieval results count: ${results.length}`);

    if (results.length === 0) {
      return {
        answer: "No relevant information found in uploaded documents.",
        sources: [],
        confidence: 0
      };
    }

    const topScore = results[0][1];
    
    if (topScore < 0.2) {
       return {
        answer: "No highly relevant information found in uploaded documents. Please rephrase or upload related documents.",
        sources: [],
        confidence: topScore
      };
    }

    const docs = results.map(r => r[0]);

    const prompt = PromptTemplate.fromTemplate(`
      You are an AI Knowledge Assistant. Use the following pieces of context to answer the question at the end.
      If the context doesn't contain the answer, say "I don't have enough context to answer this question." Do not hallucinate.

      Context: {context}

      Question: {question}

      Answer:
    `);

    try {
      const chain = RunnableSequence.from([
        {
          context: () => formatDocumentsAsString(docs),
          question: new RunnablePassthrough(),
        },
        prompt,
        this.chatModel,
        new StringOutputParser(),
      ]);

      const answer = await chain.invoke(question);

      return {
        answer,
        sources: docs.map(d => ({ text: d.pageContent.substring(0, 200) + '...', metadata: d.metadata })),
        confidence: topScore
      };
    } catch (e) {
      console.error('[RagService] OpenAI Error: ', e);
      throw new Error('OpenAI API Failure');
    }
  }
}

export const ragService = new RagService();
