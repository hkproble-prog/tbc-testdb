import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { doc, onSnapshot, getDoc } from 'firebase/firestore';
import { collection, getDocs, orderBy, query, limit } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useStore } from '../store/useStore';

interface RankEntry {
  rank: number;
  nickname: string;
  department: string | null;
  score: number;
  totalQuestions: number;
  totalTimeMs: number;
}

export default function Leaderboard() {
  const { setId } = useParams<{ setId: string }>();
  const navigate = useNavigate();
  const { nickname } = useStore();
  const [rankings, setRankings] = useState<RankEntry[]>([]);
  const [quizTitle, setQuizTitle] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!setId) return;
    getDoc(doc(db, 'quizSets', setId)).then((snap) => {
      if (snap.exists()) setQuizTitle(snap.data().title || '');
    });
  }, [setId]);

  useEffect(() => {
    if (!setId) return;
    const buildRankings = async () => {
      const q = query(
        collection(db, 'quizSets', setId, 'submissions'),
        orderBy('score', 'desc'),
        orderBy('totalTimeMs', 'asc'),
        limit(50)
      );
      const snap = await getDocs(q);
      const data = snap.docs.map((d, i) => ({
        rank: i + 1,
        nickname: d.data().nickname,
        department: d.data().department || null,
        score: d.data().score,
        totalQuestions: d.data().totalQuestions,
        totalTimeMs: d.data().totalTimeMs,
      }));
      setRankings(data);
      setLoading(false);
    };
    buildRankings();

    const unsub = onSnapshot(
      collection(db, 'quizSets', setId, 'submissions'),
      () => { buildRankings(); }
    );
    return () => unsub();
  }, [setId]);

  const rankEmoji = (r: number) => r === 1 ? '🥇' : r === 2 ? '🥈' : r === 3 ? '🥉' : `${r}`;
  const formatTime = (ms: number) => {
    const s = Math.floor(ms / 1000);
    return `${Math.floor(s / 60)}분 ${s % 60}초`;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-gradient-to-r from-indigo-700 to-purple-700 text-white px-6 py-5 text-center">
        <h1 className="text-2xl font-extrabold">🏆 리더보드</h1>
        {quizTitle && <p className="text-indigo-200 text-sm mt-1">{quizTitle}</p>}
      </header>

      <main className="max-w-2xl mx-auto p-4">
        <div className="flex gap-3 mb-5">
          <button
            onClick={() => navigate(-1)}
            className="flex-1 bg-white shadow rounded-xl py-2.5 text-gray-600 font-medium hover:shadow-md transition text-sm"
          >
            ← 돌아가기
          </button>
          <button
            onClick={() => navigate('/')}
            className="flex-1 bg-indigo-600 shadow rounded-xl py-2.5 text-white font-medium hover:bg-indigo-700 transition text-sm"
          >
            홈으로
          </button>
        </div>

        {loading ? (
          <div className="text-center py-20 text-gray-400">불러오는 중...</div>
        ) : rankings.length === 0 ? (
          <div className="text-center py-20 text-gray-400">
            <div className="text-5xl mb-3">📊</div>
            <p>아직 응시자가 없습니다.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {rankings.map((r) => {
              const isMe = r.nickname === nickname;
              return (
                <div
                  key={r.rank}
                  className={`flex items-center gap-4 rounded-xl px-5 py-4 shadow ${
                    isMe
                      ? 'bg-indigo-600 text-white ring-2 ring-indigo-400'
                      : r.rank <= 3
                      ? 'bg-white border-2 border-yellow-200'
                      : 'bg-white'
                  }`}
                >
                  <div className={`text-2xl font-extrabold w-10 text-center ${isMe ? 'text-white' : 'text-gray-700'}`}>
                    {rankEmoji(r.rank)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className={`font-bold truncate ${isMe ? 'text-white' : 'text-gray-800'}`}>
                      {r.nickname} {isMe && <span className="text-xs font-normal opacity-80">(나)</span>}
                    </div>
                    {r.department && (
                      <div className={`text-xs truncate ${isMe ? 'text-indigo-200' : 'text-gray-400'}`}>{r.department}</div>
                    )}
                  </div>
                  <div className="text-right">
                    <div className={`font-extrabold text-lg ${isMe ? 'text-white' : 'text-indigo-600'}`}>
                      {r.score}/{r.totalQuestions}
                    </div>
                    <div className={`text-xs ${isMe ? 'text-indigo-200' : 'text-gray-400'}`}>{formatTime(r.totalTimeMs)}</div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
