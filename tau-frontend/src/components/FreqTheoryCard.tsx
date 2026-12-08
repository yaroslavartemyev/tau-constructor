import { useEffect, useState } from 'react';
import Plot from 'react-plotly.js';
import { InlineMath } from 'react-katex';
import { analyze } from '../api';
import type { AnalyzeResponse, Block } from '../types';
import type { FreqCard } from '../freqTheoryData';

interface Props {
  card: FreqCard;
  blocks: Block[];
}

export default function FreqTheoryCard({ card, blocks }: Props) {
  const [graphs, setGraphs] = useState<AnalyzeResponse | null>(null);
  const [quizAnswer, setQuizAnswer] = useState<number | null>(null);
  const [quizChecked, setQuizChecked] = useState(false);
  const isCorrect = quizChecked && quizAnswer === card.quiz.correct;

  useEffect(() => {
    analyze(blocks).then(setGraphs).catch(console.error);
  }, [blocks]);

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

      {graphs && (
        <div className="theory-mini-graphs" style={{ justifyContent: 'center' }}>
          <Plot
            data={[{
              x: graphs.omega, y: graphs.mag_db,
              type: 'scatter', mode: 'lines',
              line: { color: '#2563eb' },
            }]}
            layout={{
              title: { text: 'ЛАХ (L, дБ)' },
              xaxis: { type: 'log', title: { text: 'ω, рад/с' } },
              yaxis: { title: { text: 'L, дБ' } },
              width: 320, height: 240, margin: { t: 30, l: 40, r: 10, b: 40 },
            }}
            config={{ displayModeBar: false }}
          />
          <Plot
            data={[{
              x: graphs.omega, y: graphs.phase_deg,
              type: 'scatter', mode: 'lines',
              line: { color: '#dc2626' },
            }]}
            layout={{
              title: { text: 'ЛФХ (φ, °)' },
              xaxis: { type: 'log', title: { text: 'ω, рад/с' } },
              yaxis: { title: { text: 'φ, °' }, range: [-200, 20] },
              width: 320, height: 240, margin: { t: 30, l: 40, r: 10, b: 40 },
            }}
            config={{ displayModeBar: false }}
          />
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