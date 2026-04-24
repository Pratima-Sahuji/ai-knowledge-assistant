import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import KnowledgeAssistant from './pages/KnowledgeAssistant';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<KnowledgeAssistant />} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
