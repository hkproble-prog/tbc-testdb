import { create } from 'zustand';

export interface Question {
  id: string;
  order: number;
  type: 'multiple' | 'short';
  question: string;
  options: string[];
  answer: string;
  explanation: string;
}

export interface QuizSet {
  id: string;
  title: string;
  description: string;
  status: 'draft' | 'active' | 'closed';
  accessCode: string;
  settings: {
    questionCount: number;
    difficulty: 'easy' | 'medium' | 'hard';
    questionType: 'multiple' | 'short' | 'mixed';
    timerSeconds: number;
    retryLimit: number | null;
  };
  createdAt: Date;
  questionCount?: number;
}

export interface Submission {
  id: string;
  nickname: string;
  department: string | null;
  score: number;
  totalQuestions: number;
  totalTimeMs: number;
  submittedAt: Date;
  answers: Array<{
    questionId: string;
    selectedAnswer: string;
    isCorrect: boolean;
    timeSpentMs: number;
  }>;
}

export interface RankingEntry {
  rank: number;
  nickname: string;
  department: string | null;
  score: number;
  totalTimeMs: number;
  submittedAt: Date;
}

interface AppState {
  isAdmin: boolean;
  setIsAdmin: (v: boolean) => void;

  nickname: string;
  department: string;
  setNickname: (n: string) => void;
  setDepartment: (d: string) => void;

  currentSetId: string | null;
  setCurrentSetId: (id: string | null) => void;

  currentSubmission: Submission | null;
  setCurrentSubmission: (s: Submission | null) => void;
}

export const useStore = create<AppState>((set) => ({
  isAdmin: sessionStorage.getItem('isAdmin') === 'true',
  setIsAdmin: (v) => {
    sessionStorage.setItem('isAdmin', String(v));
    set({ isAdmin: v });
  },

  nickname: '',
  department: '',
  setNickname: (n) => set({ nickname: n }),
  setDepartment: (d) => set({ department: d }),

  currentSetId: null,
  setCurrentSetId: (id) => set({ currentSetId: id }),

  currentSubmission: null,
  setCurrentSubmission: (s) => set({ currentSubmission: s }),
}));
