import { useState } from 'react';
import { InlineMath } from 'react-katex';
import type { StructuralCard } from '../structuralTheoryData';

interface Props {
  card: StructuralCard;
}

export default function StructuralTheoryCard({ card }: Props) {
  const [quizAnswer, setQuizAnswer] = useState<number | null>(null);
  const [quizChecked, setQuizChecked] = useState(false);
  const isCorrect = quizChecked && quizAnswer === card.quiz.correct;

  return (
    <div className="theory-card">
      <div className="theory-card-header">
        <h2>{card.title}</h2>
        <code className="formula">{card.formula}</code>
      </div>

      <p className="theory-whatis">
        <b>Что это:</b> {card.whatIsIt}
      </p>

      <p className="theory-everyday">
        <b>Бытовой пример:</b> {card.everyday}
      </p>

      <div className="structural-visual">
        <div className="structural-block">
          <span className="block-name">W₁</span>
          <span className="block-formula">{card.example.w1}</span>
        </div>
        <span className="structural-operator">
          {card.id === 'serial' ? '→' : card.id === 'parallel' ? '+' : '⟲'}
        </span>
        <div className="structural-block">
          <span className="block-name">W₂</span>
          <span className="block-formula">{card.example.w2}</span>
        </div>
        <span className="structural-operator">=</span>
        <div className="structural-block result">
          <span className="block-name">W</span>
          <span className="block-formula">{card.example.result}</span>
        </div>
      </div>

      <div className="theory-properties">
        <b>Ключевые свойства:</b>
        <ul>
          {card.properties.map((p, i) => (
            <li key={i}>{p}</li>
          ))}
        </ul>
      </div>

      <div className="theory-quiz">
        <h3>Проверьте себя</h3>
        <p>{card.quiz.question}</p>
        <div className="quiz-options">
          {card.quiz.options.map((opt, i) => (
            <label
              key={i}
              className={
                quizChecked
                  ? i === card.quiz.correct
                    ? 'correct'
                    : i === quizAnswer
                    ? 'wrong'
                    : ''
                  : ''
              }
            >
              <input
                type="radio"
                name={`quiz-${card.id}`}
                checked={quizAnswer === i}
                onChange={() => {
                  setQuizAnswer(i);
                  setQuizChecked(false);
                }}
              />{' '}
              {opt}
            </label>
          ))}
        </div>
        <button
          onClick={() => setQuizChecked(true)}
          disabled={quizAnswer === null}
        >
          Проверить
        </button>
        {quizChecked && (
          <div className={`quiz-result ${isCorrect ? 'ok' : 'bad'}`}>
            <b>{isCorrect ? '✅ Верно!' : '❌ Неверно.'}</b>{' '}
            {card.quiz.explanation}
          </div>
        )}
      </div>
    </div>
  );
}