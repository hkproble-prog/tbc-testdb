import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../lib/firebase';

export default function Home() {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) { setError('접속 코드를 입력해주세요.'); return; }
    setLoading(true);
    setError('');
    try {
      const q = query(
        collection(db, 'quizSets'),
        where('accessCode', '==', code.toUpperCase()),
        where('status', '==', 'active')
      );
      const snap = await getDocs(q);
      if (snap.empty) {
        setError('유효하지 않은 코드이거나 비공개 세트입니다.');
        return;
      }
      const setId = snap.docs[0].id;
      navigate(`/quiz/${setId}/enter`);
    } catch (e) {
      console.error(e);
      setError('오류가 발생했습니다. 다시 시도해주세요.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-500 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center text-white mb-8">
          <div className="text-6xl mb-4">🧠</div>
          <h1 className="text-4xl font-extrabold mb-2">AI 퀴즈</h1>
          <p className="text-indigo-200">사내 교육 퀴즈 플랫폼</p>
        </div>

        <div className="bg-white rounded-2xl shadow-2xl p-8 space-y-4">
          <form onSubmit={handleJoin} className="space-y-3">
            <label className="block text-gray-700 font-semibold text-sm">퀴즈 코드로 참여</label>
            <input
              value={code}
              onChange={(e) => { setCode(e.target.value.toUpperCase()); setError(''); }}
              placeholder="6자리 코드 입력 (예: QUIZ01)"
              maxLength={6}
              className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 text-lg font-mono tracking-widest text-center uppercase focus:outline-none focus:border-indigo-500 transition"
              autoFocus
            />
            {error && <p className="text-red-500 text-sm text-center">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 rounded-xl transition text-lg disabled:opacity-50"
            >
              {loading ? '확인 중...' : '참여하기 →'}
            </button>
          </form>

          <div className="border-t pt-4">
            <button
              onClick={() => navigate('/quiz/list')}
              className="w-full border-2 border-indigo-200 text-indigo-600 font-semibold py-3 rounded-xl hover:bg-indigo-50 transition"
            >
              📋 공개 퀴즈 목록 보기
            </button>
          </div>
        </div>

        <button
          onClick={() => navigate('/admin/login')}
          className="w-full mt-4 text-white/60 hover:text-white text-sm py-2 transition text-center"
        >
          관리자로 로그인
        </button>
      </div>
    </div>
  );
}
