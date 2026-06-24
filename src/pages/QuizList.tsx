import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import { db } from '../lib/firebase';
import type { QuizSet } from '../store/useStore';

export default function QuizList() {
  const [sets, setSets] = useState<QuizSet[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetch = async () => {
      try {
        const q = query(
          collection(db, 'quizSets'),
          where('status', '==', 'active'),
          orderBy('createdAt', 'desc')
        );
        const snap = await getDocs(q);
        setSets(snap.docs.map((d) => ({ id: d.id, ...d.data(), createdAt: d.data().createdAt?.toDate?.() ?? new Date() })) as QuizSet[]);
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, []);

  const diffLabel: Record<string, string> = { easy: '쉬움', medium: '보통', hard: '어려움' };
  const diffColor: Record<string, string> = { easy: 'text-green-600 bg-green-100', medium: 'text-yellow-600 bg-yellow-100', hard: 'text-red-600 bg-red-100' };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-indigo-700 text-white px-6 py-4 flex justify-between items-center">
        <h1 className="text-xl font-bold">📋 공개 퀴즈 목록</h1>
        <button onClick={() => navigate('/')} className="bg-indigo-800 px-4 py-2 rounded-lg text-sm hover:bg-indigo-900 transition">
          ← 홈
        </button>
      </header>
      <main className="max-w-2xl mx-auto p-6">
        {loading ? (
          <div className="text-center py-20 text-gray-400">불러오는 중...</div>
        ) : sets.length === 0 ? (
          <div className="text-center py-20 text-gray-400">
            <div className="text-5xl mb-3">📝</div>
            <p>현재 공개된 퀴즈가 없습니다.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {sets.map((set) => (
              <div
                key={set.id}
                onClick={() => navigate(`/quiz/${set.id}/enter`)}
                className="bg-white rounded-xl shadow p-5 border border-gray-100 cursor-pointer hover:shadow-md hover:border-indigo-200 transition"
              >
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">{set.title}</h3>
                    {set.description && <p className="text-gray-500 text-sm mt-1">{set.description}</p>}
                    <div className="flex flex-wrap gap-2 mt-2">
                      <span className="text-xs bg-indigo-100 text-indigo-700 px-2 py-1 rounded-full">
                        {set.settings?.questionCount}문제
                      </span>
                      <span className={`text-xs px-2 py-1 rounded-full ${diffColor[set.settings?.difficulty] || ''}`}>
                        {diffLabel[set.settings?.difficulty] || '보통'}
                      </span>
                      <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-full">
                        ⏱ {set.settings?.timerSeconds}초/문제
                      </span>
                    </div>
                  </div>
                  <span className="text-indigo-600 text-2xl">→</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
