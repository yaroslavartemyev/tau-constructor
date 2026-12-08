import { useEffect, useState } from 'react';
import Plot from 'react-plotly.js';
import { InlineMath } from 'react-katex';
import { analyze } from '../api';
import type { AnalyzeResponse } from '../types';
import type { FreqCard } from '../freqTheoryData';

interface Props {
  card: FreqCard;
}

export default function CornerFreqCard({ card }: Props) {
  const [T, setT] = useState(1);
  const [graphs, setGraphs] = useState<AnalyzeResponse | null>(null);
  const [quizAnswer, setQuizAnswer] = useState<number | null>(null);
  const [quizChecked, setQuizChecked] = useState(false);

  const isCorrect = quizChecked && quizAnswer === card.quiz.correct;

  // Одно апериодическое звено с параметром T
  useEffect(() => {
    analyze([{ id: 'c1', type: 'aperiodic', params: { K: 1, T } }])
      .then(setGraphs)
      .catch(console.error);
  }, [T]);

  return (
    <div className="theory-card">
      <div className="theory-card-header">
        <h2>{card.title}</h2>
        <code className="formula">{card.formula}</code>
      </div>

      <p className="theory-whatis"><b>Что это:</b> {card.whatIsIt}</p>
      <p className="theory-everyday"><b>Бытовой пример:</b> {card.everyday}</p>

      <div className="theory-interactive">
        <label className="slider-row">
          <span>
            Постоянная времени <InlineMath math="T" />: <b>{T.toFixed(2)}</b> с
            {' '}(сопрягающая <InlineMath math={String.raw`\omega = 1/T = ${(1 / T).toFixed(2)}`} /> рад/с)
          </span>
          <input
            type="range"
            min={0.1}
            max={10}
            step={0.1}
            value={T}
            onChange={(e) => setT(parseFloat(e.target.value))}
            style={{ width: '100%' }}
          />
        </label>

        {graphs && (
          <Plot
            data={[{
              x: graphs.omega, y: graphs.mag_db,
              type: 'scatter', mode: 'lines',
              line: { color: '#2563eb', width: 2 },
            }]}
            layout={{
              title: { text: 'ЛАХ апериодического звена' },
              xaxis: { type: 'log', title: { text: 'ω, рад/с' } },
              yaxis: { title: { text: 'L, дБ' } },
              width: 520, height: 300,
              shapes: [{
                type: 'line',
                x0: 1 / T, x1: 1 / T,
                y0: -60, y1: 10,
                line: { color: '#dc2626', width: 1, dash: 'dot' },
              }],
            }}
            config={{ displayModeBar: false }}
          />
        )}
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
            <b>{isCorrect ? '✅ Верно!' : '❌ Неверно.'}</b> {card.quiz.explanation}
          </div>
        )}
      </div>
    </div>
  );
}