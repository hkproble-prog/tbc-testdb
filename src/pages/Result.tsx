import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { collection, getDocs, orderBy, query } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useStore } from '../store/useStore';
import type { Question } from '../store/useStore';

export default function Result() {
  const { setId } = useParams<{ setId: string }>();
  const navigate = useNavigate();
  const { currentSubmission, nickname } = useStore();
  const [questions, setQuestions] = useState<Question[]>([]);

  useEffect(() => {
    if (!currentSubmission) { navigate('/'); return; }
    getDocs(query(collection(db, 'quizSets', setId!, 'questions'), orderBy('order', 'asc')))
      .then((snap) => setQuestions(snap.docs.map((d) => ({ id: d.id, ...d.data() })) as Question[]));
  }, [setId, currentSubmission, navigate]);

  if (!currentSubmission) return null;

  const { score, totalQuestions, totalTimeMs, answers } = currentSubmission;
  const pct = Math.round((score / totalQuestions) * 100);
  const totalSec = Math.round(totalTimeMs / 1000);

  const grade = pct >= 90 ? { emoji: '🏆', label: '완벽해요!', color: 'text-yellow-500' }
    : pct >= 70 ? { emoji: '🎉', label: '잘했어요!', color: 'text-green-500' }
    : pct >= 50 ? { emoji: '👍', label: '괜찮아요!', color: 'text-blue-500' }
    : { emoji: '💪', label: '다시 도전!', color: 'text-red-500' };

  const qMap: Record<string, Question> = {};
  questions.forEach((q) => { qMap[q.id] = q; });

  return (
    <div className="min-h-screen bg-gray-50 pb-10">
      <div className="bg-gradient-to-br from-indigo-600 to-purple-700 text-white pt-10 pb-20 px-4 text-center">
        <div className="text-6xl mb-2">{grade.emoji}</div>
        <h1 className="text-3xl font-extrabold mb-1">{grade.label}</h1>
        <p className="text-indigo-200 text-sm">{nickname}님의 결과</p>

        <div className="mt-6 bg-white/20 rounded-2xl p-5 max-w-sm mx-auto backdrop-blur-sm">
          <div className="text-5xl font-extrabold mb-1 text-white">{pct}%</div>
          <div className="text-indigo-100">{score} / {totalQuestions} 정답</div>
          <div className="text-indigo-200 text-sm mt-1">⏱ 총 {totalSec}초 소요</div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 -mt-10">
        <div className="flex gap-3 mb-6">
          <button
            onClick={() => navigate(`/quiz/${setId}/leaderboard`)}
            className="flex-1 bg-white shadow-lg rounded-xl py-3 text-indigo-600 font-bold hover:shadow-xl transition"
          >
            🏅 리더보드
          </button>
          <button
            onClick={() => navigate('/')}
            className="flex-1 bg-indigo-600 shadow-lg rounded-xl py-3 text-white font-bold hover:bg-indigo-700 transition"
          >
            홈으로
          </button>
        </div>

        <h2 className="font-bold text-gray-700 mb-3 text-lg">문제별 결과</h2>
        <div className="space-y-4">
          {answers.map((a, idx) => {
            const q = qMap[a.questionId];
            if (!q) return null;
            return (
              <div
                key={idx}
                className={`bg-white rounded-xl shadow p-5 border-l-4 ${a.isCorrect ? 'border-green-500' : 'border-red-400'}`}
              >
                <div className="flex justify-between items-start mb-2">
                  <span className="font-bold text-gray-700 text-sm">Q{idx + 1}</span>
                  <span className={`text-sm font-bold ${a.isCorrect ? 'text-green-500' : 'text-red-500'}`}>
                    {a.isCorrect ? '✓ 정답' : '✗ 오답'}
                  </span>
                </div>
                <p className="text-gray-800 font-medium mb-3">{q.question}</p>
                <div className="space-y-1 text-sm">
                  {!a.isCorrect && a.selectedAnswer && (
                    <p className="text-red-500">내 답: {a.selectedAnswer}</p>
                  )}
                  {!a.isCorrect && !a.selectedAnswer && (
                    <p className="text-gray-400">시간 초과</p>
                  )}
                  <p className="text-green-600 font-medium">정답: {q.answer}</p>
                  {q.explanation && (
                    <p className="text-gray-500 mt-2 bg-gray-50 rounded-lg p-3 leading-relaxed">{q.explanation}</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
