import { useEffect, useState } from 'react';
import Plot from 'react-plotly.js';
import { analyze } from '../api';
import type { AnalyzeResponse } from '../types';
import type { TheoryCard as TheoryCardType } from '../theoryData';

interface Props {
  card: TheoryCardType;
  onShowInConstructor: (card: TheoryCardType) => void;
}

export default function TheoryCard({ card, onShowInConstructor }: Props) {
  const [graphs, setGraphs] = useState<AnalyzeResponse | null>(null);
  const [quizAnswer, setQuizAnswer] = useState<number | null>(null);
  const [quizChecked, setQuizChecked] = useState(false);

  // Загружаем h(t) и ЛАХ для этой карточки
  useEffect(() => {
    analyze([
      { id: 'card', type: card.blockType, params: card.params },
    ])
      .then(setGraphs)
      .catch(console.error);
  }, [card]);

  const isCorrect = quizChecked && quizAnswer === card.quiz.correct;

  return (
    <div className="theory-card">
      <div className="theory-card-header">
        <h2>{card.title}</h2>
        <code className="formula">{card.formula}</code>
      </div>

      <p className="theory-whatis"><b>Что это:</b> {card.whatIsIt}</p>
      <p className="theory-everyday"><b>Бытовой пример:</b> {card.everyday}</p>

{graphs && (
  <div className="theory-mini-graphs">
    <Plot
      data={[{
        x: graphs.t, y: graphs.h,
        type: 'scatter', mode: 'lines',
        line: { color: '#16a34a' },
      }]}
      layout={{
        title: { text: 'h(t)' },
        xaxis: { title: { text: 't' } },
        yaxis: { title: { text: 'h' } },
        width: 300, height: 220, margin: { t: 30, l: 40, r: 10, b: 40 },
      }}
      config={{ displayModeBar: false }}
    />
    {card.blockType !== 'delay' ? (
      <Plot
        data={[{
          x: graphs.omega, y: graphs.mag_db,
          type: 'scatter', mode: 'lines',
          line: { color: '#2563eb' },
        }]}
        layout={{
          title: { text: 'ЛАХ' },
          xaxis: { type: 'log', title: { text: 'ω' } },
          yaxis: { title: { text: 'L, дБ' } },
          width: 300, height: 220, margin: { t: 30, l: 40, r: 10, b: 40 },
        }}
        config={{ displayModeBar: false }}
      />
    ) : (
      <div className="theory-delay-note">
        <p><b>ЛАХ:</b> горизонталь на уровне 0 дБ</p>
        <p><b>ЛФХ:</b> линейно убывает (φ = −ω·τ)</p>
      </div>
    )}
  </div>
)}

      <div className="theory-properties">
        <b>Ключевые свойства:</b>
        <ul>
          {card.properties.map((p, i) => (
            <li key={i}>{p}</li>
          ))}
        </ul>
      </div>

      <div className="theory-actions">
        <button onClick={() => onShowInConstructor(card)}>
          Показать в конструкторе →
        </button>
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