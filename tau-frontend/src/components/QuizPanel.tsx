import { useMemo, useState } from 'react';
import { QUIZ_QUESTIONS, type QuizQuestion } from '../quizData';

type Topic = QuizQuestion['topic'] | 'all';

const TOPIC_LABELS: Record<Topic, string> = {
  all: 'Все темы',
  blocks: 'Типовые звенья',
  structural: 'Структурные схемы',
  freq: 'Частотные характеристики',
  stability: 'Устойчивость',
  synthesis: 'Синтез',
  examples: 'Примеры',
};

export default function QuizPanel() {
  const [topic, setTopic] = useState<Topic>('all');
  const [shuffle, setShuffle] = useState(false);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  // checked хранит id вопросов, которые уже проверены
  const [checked, setChecked] = useState<Record<string, boolean>>({});

  const questions = useMemo(() => {
    let list = QUIZ_QUESTIONS;
    if (topic !== 'all') list = list.filter((q) => q.topic === topic);
    if (shuffle) list = [...list].sort(() => Math.random() - 0.5);
    return list;
  }, [topic, shuffle]);

  const resetQuiz = () => {
    setAnswers({});
    setChecked({});
  };

  const handleCheckQuestion = (id: string) => {
    setChecked((prev) => ({ ...prev, [id]: true }));
  };

  const correctCount = questions.reduce(
    (acc, q) => (answers[q.id] === q.correct && checked[q.id] ? acc + 1 : acc),
    0,
  );
  const checkedCount = questions.filter((q) => checked[q.id]).length;
  const answeredCount = Object.keys(answers).length;

  return (
    <div className="quiz-panel">
      <h2>Тестирование по всему курсу</h2>
      <p className="theory-intro">
        Проверьте себя по всем темам. У каждого вопроса есть объяснение — читайте его, даже если ответили верно.
      </p>

      <div className="quiz-controls">
        <div className="quiz-topics">
          {(Object.keys(TOPIC_LABELS) as Topic[]).map((t) => (
            <button
              key={t}
              className={topic === t ? 'active' : ''}
              onClick={() => {
                setTopic(t);
                resetQuiz();
              }}
            >
              {TOPIC_LABELS[t]}
            </button>
          ))}
        </div>
        <div className="quiz-actions">
          <label>
            <input
              type="checkbox"
              checked={shuffle}
              onChange={(e) => {
                setShuffle(e.target.checked);
                resetQuiz();
              }}
            />{' '}
            Перемешать
          </label>
          <button onClick={resetQuiz}>Сбросить</button>
        </div>
      </div>

      <div className="quiz-stats">
        Отвечено: <b>{answeredCount}</b> из <b>{questions.length}</b>
        {checkedCount > 0 && (
          <>
            {' '}· Проверено: <b>{checkedCount}</b> · Правильно: <b>{correctCount}</b>
          </>
        )}
      </div>

      <div className="quiz-list">
        {questions.map((q, idx) => {
          const userAnswer = answers[q.id];
          const isChecked = !!checked[q.id];
          const isCorrect = userAnswer === q.correct;
          return (
            <div key={q.id} className="quiz-card">
              <div className="quiz-card-header">
                <span className="quiz-topic-badge">{TOPIC_LABELS[q.topic]}</span>
                <span className="quiz-num">Вопрос {idx + 1}</span>
              </div>
              <p className="quiz-question">{q.question}</p>
              <div className="quiz-options">
                {q.options.map((opt, i) => {
                  let cls = '';
                  if (isChecked) {
                    if (i === q.correct) cls = 'correct';
                    else if (i === userAnswer) cls = 'wrong';
                  }
                  return (
                    <label key={i} className={cls}>
                      <input
                        type="radio"
                        name={q.id}
                        checked={userAnswer === i}
                        onChange={() => {
                          setAnswers((prev) => ({ ...prev, [q.id]: i }));
                          // при смене ответа сбрасываем проверку этого вопроса
                          setChecked((prev) => ({ ...prev, [q.id]: false }));
                        }}
                        disabled={isChecked}
                      />{' '}
                      {opt}
                    </label>
                  );
                })}
              </div>

              {/* Кнопка проверки для каждого вопроса */}
              {!isChecked && (
                <button
                  className="quiz-check-single"
                  onClick={() => handleCheckQuestion(q.id)}
                  disabled={userAnswer === undefined}
                >
                  Проверить ответ
                </button>
              )}

              {isChecked && (
                <div className={`quiz-explanation ${isCorrect ? 'ok' : 'bad'}`}>
                  <b>{isCorrect ? '✅ Верно!' : '❌ Неверно.'}</b> {q.explanation}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}