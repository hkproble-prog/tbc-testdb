import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { collection, getDocs, doc, updateDoc, deleteDoc, query, orderBy } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useStore } from '../store/useStore';
import type { QuizSet } from '../store/useStore';

export default function AdminDashboard() {
  const [sets, setSets] = useState<QuizSet[]>([]);
  const [loading, setLoading] = useState(true);
  const { setIsAdmin } = useStore();
  const navigate = useNavigate();

  const fetchSets = async () => {
    try {
      const q = query(collection(db, 'quizSets'), orderBy('createdAt', 'desc'));
      const snap = await getDocs(q);
      const data = snap.docs.map((d) => ({
        id: d.id,
        ...d.data(),
        createdAt: d.data().createdAt?.toDate?.() ?? new Date(),
      })) as QuizSet[];
      setSets(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchSets(); }, []);

  const toggleStatus = async (set: QuizSet) => {
    const newStatus = set.status === 'active' ? 'closed' : 'active';
    await updateDoc(doc(db, 'quizSets', set.id), { status: newStatus });
    fetchSets();
  };

  const handleDelete = async (id: string) => {
    if (!confirm('퀴즈 세트를 삭제하시겠습니까?')) return;
    await deleteDoc(doc(db, 'quizSets', id));
    fetchSets();
  };

  const handleLogout = () => {
    setIsAdmin(false);
    navigate('/');
  };

  const diffLabel: Record<string, string> = { easy: '쉬움', medium: '보통', hard: '어려움' };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-indigo-700 text-white px-6 py-4 flex justify-between items-center shadow">
        <h1 className="text-xl font-bold">🎓 관리자 대시보드</h1>
        <div className="flex gap-3">
          <button
            onClick={() => navigate('/admin/create')}
            className="bg-white text-indigo-700 font-bold px-4 py-2 rounded-lg hover:bg-indigo-50 transition text-sm"
          >
            + 퀴즈 세트 생성
          </button>
          <button
            onClick={handleLogout}
            className="bg-indigo-800 px-4 py-2 rounded-lg hover:bg-indigo-900 transition text-sm"
          >
            로그아웃
          </button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-6">
        <h2 className="text-xl font-bold text-gray-700 mb-4">퀴즈 세트 목록</h2>

        {loading ? (
          <div className="text-center py-20 text-gray-400">불러오는 중...</div>
        ) : sets.length === 0 ? (
          <div className="text-center py-20 text-gray-400">
            <div className="text-5xl mb-3">📝</div>
            <p>아직 퀴즈 세트가 없습니다.</p>
            <button
              onClick={() => navigate('/admin/create')}
              className="mt-4 bg-indigo-600 text-white px-6 py-2 rounded-lg hover:bg-indigo-700 transition"
            >
              첫 퀴즈 세트 만들기
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {sets.map((set) => (
              <div key={set.id} className="bg-white rounded-xl shadow p-5 border border-gray-100">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">{set.title}</h3>
                    <div className="flex flex-wrap gap-2 mt-2">
                      <span className="text-xs bg-indigo-100 text-indigo-700 px-2 py-1 rounded-full">
                        코드: {set.accessCode}
                      </span>
                      <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-full">
                        {set.settings?.questionCount}문제
                      </span>
                      <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-full">
                        {diffLabel[set.settings?.difficulty] || '보통'}
                      </span>
                      <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-full">
                        타이머 {set.settings?.timerSeconds}초
                      </span>
                    </div>
                    <p className="text-xs text-gray-400 mt-2">
                      생성일: {set.createdAt instanceof Date ? set.createdAt.toLocaleDateString('ko-KR') : ''}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <span
                      className={`text-xs font-bold px-3 py-1 rounded-full ${
                        set.status === 'active'
                          ? 'bg-green-100 text-green-700'
                          : 'bg-gray-100 text-gray-500'
                      }`}
                    >
                      {set.status === 'active' ? '공개' : '비공개'}
                    </span>
                  </div>
                </div>
                <div className="flex gap-2 mt-4 border-t pt-3">
                  <button
                    onClick={() => toggleStatus(set)}
                    className={`flex-1 text-sm py-2 rounded-lg font-medium transition ${
                      set.status === 'active'
                        ? 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        : 'bg-green-100 text-green-700 hover:bg-green-200'
                    }`}
                  >
                    {set.status === 'active' ? '비공개로 전환' : '공개로 전환'}
                  </button>
                  <button
                    onClick={() => navigate(`/admin/leaderboard/${set.id}`)}
                    className="flex-1 text-sm py-2 rounded-lg font-medium bg-indigo-100 text-indigo-700 hover:bg-indigo-200 transition"
                  >
                    리더보드 보기
                  </button>
                  <button
                    onClick={() => handleDelete(set.id)}
                    className="text-sm px-4 py-2 rounded-lg font-medium bg-red-100 text-red-600 hover:bg-red-200 transition"
                  >
                    삭제
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
