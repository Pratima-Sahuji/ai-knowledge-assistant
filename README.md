# AI Knowledge Assistant (RAG Pipeline)

A full-stack intelligent document retrieval and Q&A system. 
Users can upload their PDF and text documents securely, have them automatically chunked and stored as embeddings in Pinecone, and chat with a specialized AI to extract knowledge directly sourced from the documents.

## Architecture: How the RAG Pipeline Works

This project implements **Retrieval-Augmented Generation (RAG)**:

1. **Document Ingestion**:
   - The user seamlessly uploads a `PDF/TXT` on the frontend.
   - The backend `multer` middleware receives the file and `pdf-parse` extracts raw text.
2. **Chunking & Storage**:
   - `LangChain.js` takes the text and uses a `RecursiveCharacterTextSplitter` to break the text into manageable semantic blocks (1000 characters).
   - `OpenAIEmbeddings` transforms these blocks into dense vector representations.
   - Vectors are stored securely in **Pinecone**, while relational document metadata (filename, chunks) is committed to **MongoDB**.
3. **Contextual Querying**:
   - A user asks a question via the React Chat Interface.
   - The question is converted into a vector and sent to Pinecone to search for similarity.
   - The **Top K** (4) most relevant chunks are extracted.
   - The returned similarity score acts as our **Confidence Score** metric.
   - **OpenAI (gpt-3.5-turbo/gpt-4)** is prompted with the provided context chunks + the user query, resolving accurate non-hallucinated answers.
   - The backend securely streams back the Answer + Source chunks + Confidence percentage.

## Tech Stack

- **Backend**: Node.js, Express, JavaScript (ESM)
- **Frontend**: React, Vite, Vanilla CSS (Rich Aesthetic UI)
- **AI & Orchestration**: LangChain.js, OpenAI API, Pinecone Vector DB
- **Database**: Mongoose (MongoDB)
- **Ops**: Docker Compose

---

## 🛠️ Setup Instructions

### Environment Variables

Before starting the system, create `.env` files.

1. **Backend `.env`** (`backend/.env`):
```text
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/rag_assistant
PINECONE_API_KEY=your_pinecone_api_key
PINECONE_INDEX=your_pinecone_index_name
OPENAI_API_KEY=your_openai_api_key
```

2. **Frontend `.env`** (`frontend/.env`):
```text
VITE_API_URL=http://localhost:5000/api
```

### Option 1: Local Setup

1. **Backend**
   ```bash
   cd backend
   npm install
   npm run dev
   ```

2. **Frontend**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

3. Ensure you have a MongoDB instance running locally on `27017` or use an Atlas string in the `.env`.

### Option 2: Docker Setup (Full Stack)

Ensure you populate the environment variables globally or adjust `docker-compose.yml` to pull from your `.env`.

```bash
docker-compose up --build
```
The Frontend will be available at `http://localhost:5173` and the backend at `http://localhost:5000`.

---

## 🔌 API Documentation

| Method | Endpoint      | Description |
|--------|--------------|-------------|
| POST   | `/api/upload` | Form-data `file` (pdf/txt). Returns documentId and chunks. |
| POST   | `/api/query`  | JSON `{"question": "..."}`. Returns Answer, Sources, Confidence. |
| GET    | `/api/docs`   | Returns a list of uploaded documents recorded in MongoDB. |

For detailed payloads, import `postman_collection.json` into Postman.
