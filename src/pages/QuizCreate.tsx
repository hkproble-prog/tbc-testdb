import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { collection, addDoc, doc, writeBatch, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { generateQuestions, type GeneratedQuestion } from '../lib/openai';

function generateCode() {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

export default function QuizCreate() {
  const navigate = useNavigate();
  const [step, setStep] = useState<'setup' | 'review'>('setup');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [inputType, setInputType] = useState<'topic' | 'text'>('topic');
  const [content, setContent] = useState('');
  const [questionCount, setQuestionCount] = useState(10);
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [questionType, setQuestionType] = useState<'multiple' | 'short' | 'mixed'>('multiple');
  const [timerSeconds, setTimerSeconds] = useState(30);
  const [retryLimit, setRetryLimit] = useState<number | null>(null);

  const [questions, setQuestions] = useState<GeneratedQuestion[]>([]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) { setError('세트 제목을 입력해주세요.'); return; }
    if (!content.trim()) { setError('주제나 내용을 입력해주세요.'); return; }
    setError('');
    setLoading(true);
    try {
      const result = await generateQuestions({ inputType, content, questionCount, difficulty, questionType });
      setQuestions(result);
      setStep('review');
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'AI 문제 생성에 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      const accessCode = generateCode();
      const setRef = await addDoc(collection(db, 'quizSets'), {
        title,
        description,
        createdBy: 'admin',
        createdAt: serverTimestamp(),
        status: 'active',
        startDate: null,
        endDate: null,
        accessCode,
        shareUrl: `${window.location.origin}/quiz/${accessCode}`,
        settings: { questionCount: questions.length, difficulty, questionType, timerSeconds, retryLimit },
      });

      const batch = writeBatch(db);
      questions.forEach((q, i) => {
        const qRef = doc(collection(db, 'quizSets', setRef.id, 'questions'));
        batch.set(qRef, {
          order: i + 1,
          type: q.type,
          question: q.question,
          options: q.options || [],
          answer: q.answer,
          explanation: q.explanation,
          createdAt: serverTimestamp(),
        });
      });
      await batch.commit();

      alert(`퀴즈 세트가 저장되었습니다!\n접속 코드: ${accessCode}`);
      navigate('/admin');
    } catch (e) {
      console.error(e);
      setError('저장에 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const removeQuestion = (idx: number) => setQuestions((q) => q.filter((_, i) => i !== idx));

  const updateQuestion = (idx: number, field: keyof GeneratedQuestion, value: string) => {
    setQuestions((prev) => prev.map((q, i) => i === idx ? { ...q, [field]: value } : q));
  };

  if (step === 'review') {
    return (
      <div className="min-h-screen bg-gray-50">
        <header className="bg-indigo-700 text-white px-6 py-4 flex justify-between items-center">
          <h1 className="text-xl font-bold">문제 검토 및 편집</h1>
          <div className="flex gap-2">
            <button onClick={() => setStep('setup')} className="bg-indigo-800 px-4 py-2 rounded-lg text-sm hover:bg-indigo-900 transition">
              ← 돌아가기
            </button>
            <button
              onClick={handleSave}
              disabled={loading}
              className="bg-white text-indigo-700 font-bold px-4 py-2 rounded-lg text-sm hover:bg-indigo-50 transition disabled:opacity-50"
            >
              {loading ? '저장 중...' : '저장 & 공개'}
            </button>
          </div>
        </header>
        <main className="max-w-3xl mx-auto p-6 space-y-4">
          <p className="text-gray-600 text-sm">총 {questions.length}문제 | 수정 후 저장하세요.</p>
          {error && <p className="text-red-500 text-sm">{error}</p>}
          {questions.map((q, idx) => (
            <div key={idx} className="bg-white rounded-xl shadow p-5 border border-gray-100">
              <div className="flex justify-between items-center mb-3">
                <span className="font-bold text-indigo-600">Q{idx + 1}. {q.type === 'multiple' ? '객관식' : '단답형'}</span>
                <button
                  onClick={() => removeQuestion(idx)}
                  className="text-red-400 hover:text-red-600 text-sm"
                >
                  삭제
                </button>
              </div>
              <textarea
                value={q.question}
                onChange={(e) => updateQuestion(idx, 'question', e.target.value)}
                className="w-full border border-gray-200 rounded-lg p-2 text-sm mb-2 focus:outline-none focus:border-indigo-400"
                rows={2}
              />
              {q.type === 'multiple' && (
                <div className="space-y-1 mb-2">
                  {q.options.map((opt, oi) => (
                    <input
                      key={oi}
                      value={opt}
                      onChange={(e) => {
                        const newOpts = [...q.options];
                        newOpts[oi] = e.target.value;
                        setQuestions((prev) => prev.map((pq, pi) => pi === idx ? { ...pq, options: newOpts } : pq));
                      }}
                      className="w-full border border-gray-200 rounded-lg px-3 py-1 text-sm focus:outline-none focus:border-indigo-400"
                      placeholder={`보기 ${oi + 1}`}
                    />
                  ))}
                </div>
              )}
              <div className="flex gap-2">
                <div className="flex-1">
                  <label className="text-xs text-gray-500">정답</label>
                  <input
                    value={q.answer}
                    onChange={(e) => updateQuestion(idx, 'answer', e.target.value)}
                    className="w-full border border-green-300 rounded-lg px-3 py-1 text-sm focus:outline-none focus:border-green-500 bg-green-50"
                  />
                </div>
              </div>
              <div className="mt-2">
                <label className="text-xs text-gray-500">해설</label>
                <textarea
                  value={q.explanation}
                  onChange={(e) => updateQuestion(idx, 'explanation', e.target.value)}
                  className="w-full border border-gray-200 rounded-lg p-2 text-sm focus:outline-none focus:border-indigo-400"
                  rows={2}
                />
              </div>
            </div>
          ))}
          <button
            onClick={handleSave}
            disabled={loading}
            className="w-full bg-indigo-600 text-white font-bold py-3 rounded-xl hover:bg-indigo-700 transition disabled:opacity-50"
          >
            {loading ? '저장 중...' : '저장 & 공개하기'}
          </button>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-indigo-700 text-white px-6 py-4 flex justify-between items-center">
        <h1 className="text-xl font-bold">퀴즈 세트 생성</h1>
        <button onClick={() => navigate('/admin')} className="bg-indigo-800 px-4 py-2 rounded-lg text-sm hover:bg-indigo-900 transition">
          ← 대시보드
        </button>
      </header>

      <main className="max-w-2xl mx-auto p-6">
        <form onSubmit={handleGenerate} className="space-y-5">
          <div className="bg-white rounded-xl shadow p-5 space-y-4">
            <h2 className="font-bold text-gray-700">기본 정보</h2>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="퀴즈 세트 제목 (예: 개인정보보호법 기초)"
              className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:border-indigo-500 transition"
            />
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="설명 (선택)"
              className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:border-indigo-500 transition"
            />
          </div>

          <div className="bg-white rounded-xl shadow p-5 space-y-4">
            <h2 className="font-bold text-gray-700">입력 방식</h2>
            <div className="flex gap-2">
              {(['topic', 'text'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setInputType(t)}
                  className={`flex-1 py-2 rounded-lg font-medium text-sm transition ${inputType === t ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
                >
                  {t === 'topic' ? '주제 입력' : '본문 텍스트'}
                </button>
              ))}
            </div>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={inputType === 'topic' ? '예: 개인정보보호법의 주요 원칙과 의무사항' : '학습 자료 텍스트를 붙여넣으세요...'}
              className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:border-indigo-500 transition min-h-[120px]"
            />
          </div>

          <div className="bg-white rounded-xl shadow p-5 space-y-4">
            <h2 className="font-bold text-gray-700">문제 설정</h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm text-gray-600 mb-1 block">문제 수</label>
                <select
                  value={questionCount}
                  onChange={(e) => setQuestionCount(Number(e.target.value))}
                  className="w-full border-2 border-gray-200 rounded-xl px-3 py-2 focus:outline-none focus:border-indigo-500"
                >
                  {[5, 10, 20].map((n) => <option key={n} value={n}>{n}문제</option>)}
                </select>
              </div>
              <div>
                <label className="text-sm text-gray-600 mb-1 block">난이도</label>
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as 'easy' | 'medium' | 'hard')}
                  className="w-full border-2 border-gray-200 rounded-xl px-3 py-2 focus:outline-none focus:border-indigo-500"
                >
                  <option value="easy">쉬움</option>
                  <option value="medium">보통</option>
                  <option value="hard">어려움</option>
                </select>
              </div>
              <div>
                <label className="text-sm text-gray-600 mb-1 block">문제 유형</label>
                <select
                  value={questionType}
                  onChange={(e) => setQuestionType(e.target.value as 'multiple' | 'short' | 'mixed')}
                  className="w-full border-2 border-gray-200 rounded-xl px-3 py-2 focus:outline-none focus:border-indigo-500"
                >
                  <option value="multiple">객관식</option>
                  <option value="short">단답형</option>
                  <option value="mixed">혼합</option>
                </select>
              </div>
              <div>
                <label className="text-sm text-gray-600 mb-1 block">문제당 타이머</label>
                <select
                  value={timerSeconds}
                  onChange={(e) => setTimerSeconds(Number(e.target.value))}
                  className="w-full border-2 border-gray-200 rounded-xl px-3 py-2 focus:outline-none focus:border-indigo-500"
                >
                  {[15, 30, 60, 90].map((s) => <option key={s} value={s}>{s}초</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="text-sm text-gray-600 mb-1 block">재도전 횟수</label>
              <select
                value={retryLimit === null ? 'null' : String(retryLimit)}
                onChange={(e) => setRetryLimit(e.target.value === 'null' ? null : Number(e.target.value))}
                className="w-full border-2 border-gray-200 rounded-xl px-3 py-2 focus:outline-none focus:border-indigo-500"
              >
                <option value="null">무제한</option>
                <option value="1">1회</option>
                <option value="3">3회</option>
              </select>
            </div>
          </div>

          {error && <p className="text-red-500 text-sm">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-indigo-600 text-white font-bold py-4 rounded-xl text-lg hover:bg-indigo-700 transition disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                </svg>
                AI 문제 생성 중... (최대 30초)
              </>
            ) : (
              '🤖 AI 문제 생성하기'
            )}
          </button>
        </form>
      </main>
    </div>
  );
}
