import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useStore } from './store/useStore';
import Home from './pages/Home';
import AdminLogin from './pages/AdminLogin';
import AdminDashboard from './pages/AdminDashboard';
import QuizCreate from './pages/QuizCreate';
import QuizList from './pages/QuizList';
import NicknameEntry from './pages/NicknameEntry';
import QuizPlay from './pages/QuizPlay';
import Result from './pages/Result';
import Leaderboard from './pages/Leaderboard';

function AdminRoute({ children }: { children: React.ReactNode }) {
  const { isAdmin } = useStore();
  return isAdmin ? <>{children}</> : <Navigate to="/admin/login" replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
        <Route path="/admin/create" element={<AdminRoute><QuizCreate /></AdminRoute>} />
        <Route path="/admin/leaderboard/:setId" element={<AdminRoute><Leaderboard /></AdminRoute>} />
        <Route path="/quiz/list" element={<QuizList />} />
        <Route path="/quiz/:setId/enter" element={<NicknameEntry />} />
        <Route path="/quiz/:setId/play" element={<QuizPlay />} />
        <Route path="/quiz/:setId/result" element={<Result />} />
        <Route path="/quiz/:setId/leaderboard" element={<Leaderboard />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
