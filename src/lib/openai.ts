export interface GeneratedQuestion {
  order: number;
  type: 'multiple' | 'short';
  question: string;
  options: string[];
  answer: string;
  explanation: string;
}

export interface GenerateSettings {
  inputType: 'topic' | 'text';
  content: string;
  questionCount: number;
  difficulty: 'easy' | 'medium' | 'hard';
  questionType: 'multiple' | 'short' | 'mixed';
}

const difficultyLabel: Record<string, string> = {
  easy: '쉬움',
  medium: '보통',
  hard: '어려움',
};

const typeLabel: Record<string, string> = {
  multiple: '객관식 4지선다',
  short: '단답형',
  mixed: '혼합 (객관식+단답형)',
};

export async function generateQuestions(settings: GenerateSettings): Promise<GeneratedQuestion[]> {
  const prompt = `당신은 기업 교육용 퀴즈 문제를 생성하는 전문가입니다.

[입력 내용]
${settings.content}

[요구사항]
- 문제 수: ${settings.questionCount}개
- 난이도: ${difficultyLabel[settings.difficulty]}
- 유형: ${typeLabel[settings.questionType]} (multiple=객관식 4지선다, short=단답형, mixed=혼합)
- 언어: 한국어

[출력 형식] JSON 배열만 출력하세요. 다른 텍스트 없이.
[
  {
    "order": 1,
    "type": "multiple",
    "question": "문제 내용",
    "options": ["보기1", "보기2", "보기3", "보기4"],
    "answer": "정답",
    "explanation": "해설 (2-3문장)"
  }
]

[주의사항]
- 정답이 항상 특정 위치에 오지 않도록 무작위 배치
- 오답 보기는 그럴듯하게 작성 (명백히 틀린 보기 지양)
- 해설은 왜 정답인지, 왜 다른 보기가 틀렸는지 포함
- 단답형의 경우 options는 빈 배열 []로 설정`;

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${import.meta.env.VITE_OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 4000,
      temperature: 0.7,
    }),
  });

  if (!response.ok) {
    const err = await response.json();
    throw new Error(err.error?.message || 'OpenAI API 오류');
  }

  const data = await response.json();
  const text = data.choices[0].message.content.trim();

  const jsonMatch = text.match(/\[[\s\S]*\]/);
  if (!jsonMatch) throw new Error('AI 응답 파싱 실패');

  return JSON.parse(jsonMatch[0]) as GeneratedQuestion[];
}
