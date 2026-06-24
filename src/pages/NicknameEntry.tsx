import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useStore } from '../store/useStore';

export default function NicknameEntry() {
  const { setId } = useParams<{ setId: string }>();
  const navigate = useNavigate();
  const { setNickname, setDepartment, setCurrentSetId } = useStore();
  const [nick, setNick] = useState('');
  const [dept, setDept] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [quizTitle, setQuizTitle] = useState('');

  useState(() => {
    if (!setId) return;
    getDoc(doc(db, 'quizSets', setId)).then((snap) => {
      if (snap.exists()) setQuizTitle(snap.data().title || '');
    });
  });

  const handleStart = async (e: React.FormEvent) => {
    e.preventDefault();
    if (nick.trim().length < 2) { setError('닉네임은 2자 이상 입력해주세요.'); return; }
    if (nick.trim().length > 10) { setError('닉네임은 10자 이하로 입력해주세요.'); return; }
    setLoading(true);
    try {
      const snap = await getDoc(doc(db, 'quizSets', setId!));
      if (!snap.exists() || snap.data().status !== 'active') {
        setError('해당 퀴즈를 찾을 수 없거나 비공개 상태입니다.');
        setLoading(false);
        return;
      }
      setNickname(nick.trim());
      setDepartment(dept.trim());
      setCurrentSetId(setId!);
      navigate(`/quiz/${setId}/play`);
    } catch {
      setError('오류가 발생했습니다.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-600 to-purple-700 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-8">
        <div className="text-center mb-6">
          <div className="text-5xl mb-3">👤</div>
          {quizTitle && <p className="text-indigo-600 font-semibold text-sm mb-1">{quizTitle}</p>}
          <h1 className="text-2xl font-bold text-gray-800">닉네임 입력</h1>
          <p className="text-gray-500 text-sm mt-1">퀴즈에 참여하기 위해 닉네임을 입력하세요</p>
        </div>
        <form onSubmit={handleStart} className="space-y-4">
          <input
            value={nick}
            onChange={(e) => { setNick(e.target.value); setError(''); }}
            placeholder="닉네임 (2~10자)"
            maxLength={10}
            className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 text-lg focus:outline-none focus:border-indigo-500 transition"
            autoFocus
          />
          <input
            value={dept}
            onChange={(e) => setDept(e.target.value)}
            placeholder="부서/팀 (선택)"
            className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:border-indigo-500 transition"
          />
          {error && <p className="text-red-500 text-sm">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 rounded-xl transition text-lg disabled:opacity-50"
          >
            {loading ? '확인 중...' : '퀴즈 시작하기 🚀'}
          </button>
        </form>
        <button onClick={() => navigate('/')} className="w-full mt-3 text-gray-400 hover:text-gray-600 text-sm py-2 transition">
          ← 홈으로
        </button>
      </div>
    </div>
  );
}
