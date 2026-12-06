import { HashRouter, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';
import LibraryPage from './pages/Library';
import ReadBooks from './pages/ReadBooks';
import ImportPage from './pages/Import';
import BookDetail from './pages/BookDetail';
import Reader from './pages/Reader';
import HistoryPage from './pages/History';

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="library" element={<LibraryPage />} />
          <Route path="read-books" element={<ReadBooks />} />
          <Route path="import" element={<ImportPage />} />
          <Route path="book/:id" element={<BookDetail />} />
          <Route path="read/:bookId/:chapterIndex" element={<Reader />} />
          <Route path="history" element={<HistoryPage />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
