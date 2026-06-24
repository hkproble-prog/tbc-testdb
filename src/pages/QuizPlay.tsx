import { useEffect, useState, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { collection, getDocs, orderBy, query, doc, getDoc, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useStore } from '../store/useStore';
import Timer from '../components/Timer';
import type { Question } from '../store/useStore';

interface Answer {
  questionId: string;
  selectedAnswer: string;
  timeSpentMs: number;
}

export default function QuizPlay() {
  const { setId } = useParams<{ setId: string }>();
  const navigate = useNavigate();
  const { nickname, department, setCurrentSubmission } = useStore();

  const [questions, setQuestions] = useState<Question[]>([]);
  const [settings, setSettings] = useState<{ timerSeconds: number }>({ timerSeconds: 30 });
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [timeLeft, setTimeLeft] = useState(30);
  const [questionStartTime, setQuestionStartTime] = useState(Date.now());
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showTimeout, setShowTimeout] = useState(false);
  const [shortAnswer, setShortAnswer] = useState('');

  useEffect(() => {
    if (!nickname) { navigate('/'); return; }
    const load = async () => {
      const setSnap = await getDoc(doc(db, 'quizSets', setId!));
      if (!setSnap.exists()) { navigate('/'); return; }
      const data = setSnap.data();
      setSettings({ timerSeconds: data.settings?.timerSeconds || 30 });

      const qSnap = await getDocs(query(collection(db, 'quizSets', setId!, 'questions'), orderBy('order', 'asc')));
      const qs = qSnap.docs.map((d) => ({ id: d.id, ...d.data() })) as Question[];
      setQuestions(qs);
      setTimeLeft(data.settings?.timerSeconds || 30);
      setLoading(false);
    };
    load();
  }, [setId, nickname, navigate]);

  useEffect(() => {
    if (loading || submitting || questions.length === 0) return;
    setTimeLeft(settings.timerSeconds);
    setQuestionStartTime(Date.now());
    setShortAnswer('');
    const interval = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) { clearInterval(interval); return 0; }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [current, loading, questions.length, settings.timerSeconds, submitting]);

  const handleAnswer = useCallback((selectedAnswer: string) => {
    if (submitting) return;
    const timeSpentMs = Date.now() - questionStartTime;
    const newAnswers = [...answers, { questionId: questions[current].id, selectedAnswer, timeSpentMs }];
    setAnswers(newAnswers);

    if (current + 1 >= questions.length) {
      submitQuiz(newAnswers);
    } else {
      setCurrent((c) => c + 1);
    }
  }, [answers, current, questions, questionStartTime, submitting]);

  const handleTimeout = useCallback(() => {
    if (submitting) return;
    setShowTimeout(true);
    setTimeout(() => {
      setShowTimeout(false);
      handleAnswer('');
    }, 800);
  }, [handleAnswer, submitting]);

  const submitQuiz = async (finalAnswers: Answer[]) => {
    setSubmitting(true);
    try {
      const qSnap = await getDocs(collection(db, 'quizSets', setId!, 'questions'));
      const qMap: Record<string, Question> = {};
      qSnap.docs.forEach((d) => { qMap[d.id] = { id: d.id, ...d.data() } as Question; });

      let score = 0;
      const detailedAnswers = finalAnswers.map((a) => {
        const q = qMap[a.questionId];
        const isCorrect = q && a.selectedAnswer.trim() !== '' &&
          a.selectedAnswer.trim().toLowerCase() === q.answer.trim().toLowerCase();
        if (isCorrect) score++;
        return { ...a, isCorrect: !!isCorrect };
      });

      const totalTimeMs = finalAnswers.reduce((s, a) => s + a.timeSpentMs, 0);

      const subRef = await addDoc(collection(db, 'quizSets', setId!, 'submissions'), {
        nickname,
        department: department || null,
        score,
        totalQuestions: questions.length,
        totalTimeMs,
        submittedAt: serverTimestamp(),
        answers: detailedAnswers,
      });

      setCurrentSubmission({
        id: subRef.id,
        nickname,
        department: department || null,
        score,
        totalQuestions: questions.length,
        totalTimeMs,
        submittedAt: new Date(),
        answers: detailedAnswers,
      });

      navigate(`/quiz/${setId}/result`);
    } catch (e) {
      console.error(e);
      alert('제출에 실패했습니다.');
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="text-4xl mb-3 animate-spin">⏳</div>
          <p className="text-gray-500">퀴즈를 불러오는 중...</p>
        </div>
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <p className="text-gray-500">문제가 없습니다.</p>
          <button onClick={() => navigate('/')} className="mt-4 bg-indigo-600 text-white px-6 py-2 rounded-lg">홈으로</button>
        </div>
      </div>
    );
  }

  const q = questions[current];
  const progress = ((current) / questions.length) * 100;

  return (
    <div className="min-h-screen bg-gray-50 relative">
      {showTimeout && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-red-500 text-white text-2xl font-bold px-8 py-6 rounded-2xl shadow-2xl animate-pulse">
            ⏰ 시간 초과!
          </div>
        </div>
      )}

      <div className="max-w-2xl mx-auto p-4">
        <div className="flex justify-between items-center mb-4">
          <div className="text-sm text-gray-500 font-medium">
            {current + 1} / {questions.length}
          </div>
          <Timer
            seconds={timeLeft}
            totalSeconds={settings.timerSeconds}
            onTimeout={handleTimeout}
          />
        </div>

        <div className="w-full bg-gray-200 rounded-full h-2 mb-6">
          <div
            className="bg-indigo-600 h-2 rounded-full transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
          <p className="text-xs text-indigo-500 font-semibold mb-3">Q{current + 1}</p>
          <p className="text-gray-800 text-lg font-medium leading-relaxed">{q.question}</p>
        </div>

        {q.type === 'multiple' ? (
          <div className="space-y-3">
            {q.options.map((opt, i) => (
              <button
                key={i}
                onClick={() => handleAnswer(opt)}
                disabled={submitting}
                className="w-full text-left bg-white border-2 border-gray-200 rounded-xl px-5 py-4 text-gray-700 font-medium hover:border-indigo-400 hover:bg-indigo-50 transition disabled:opacity-50"
              >
                <span className="text-indigo-500 font-bold mr-3">{String.fromCharCode(65 + i)}.</span>
                {opt}
              </button>
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            <input
              value={shortAnswer}
              onChange={(e) => setShortAnswer(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') handleAnswer(shortAnswer); }}
              placeholder="정답을 입력하세요..."
              className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 text-lg focus:outline-none focus:border-indigo-500 transition"
              autoFocus
            />
            <button
              onClick={() => handleAnswer(shortAnswer)}
              disabled={submitting || !shortAnswer.trim()}
              className="w-full bg-indigo-600 text-white font-bold py-3 rounded-xl hover:bg-indigo-700 transition disabled:opacity-50"
            >
              제출
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
