import { useEffect, useState } from 'react';
import Plot from 'react-plotly.js';
import { InlineMath } from 'react-katex';
import { analyze } from '../api';
import type { AnalyzeResponse } from '../types';
import type { FreqCard } from '../freqTheoryData';

interface Props {
  card: FreqCard;
}

export default function MarginsTheoryCard({ card }: Props) {
  const [K, setK] = useState(1);
  const [graphs, setGraphs] = useState<AnalyzeResponse | null>(null);
  const [quizAnswer, setQuizAnswer] = useState<number | null>(null);
  const [quizChecked, setQuizChecked] = useState(false);

  const isCorrect = quizChecked && quizAnswer === card.quiz.correct;

  // Схема: K / ((p+1)(0.5p+1))
  useEffect(() => {
    analyze([
      { id: 'mg1', type: 'gain', params: { K } },
      { id: 'mg2', type: 'aperiodic', params: { K: 1, T: 1 } },
      { id: 'mg3', type: 'aperiodic', params: { K: 1, T: 0.5 } },
    ])
      .then(setGraphs)
      .catch(console.error);
  }, [K]);

  // Находим частоту среза (где mag_db ≈ 0) и запас по фазе
  let phaseMargin: number | null = null;
  let crossoverFreq: number | null = null;
  if (graphs) {
    for (let i = 1; i < graphs.mag_db.length; i++) {
      if (graphs.mag_db[i - 1] > 0 && graphs.mag_db[i] <= 0) {
        crossoverFreq = graphs.omega[i];
        phaseMargin = 180 + graphs.phase_deg[i];
        break;
      }
    }
  }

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
            Коэффициент усиления <InlineMath math="K" />: <b>{K.toFixed(2)}</b>
          </span>
          <input
            type="range"
            min={0.1}
            max={20}
            step={0.1}
            value={K}
            onChange={(e) => setK(parseFloat(e.target.value))}
            style={{ width: '100%' }}
          />
        </label>

        {phaseMargin !== null && (
          <div
            className={`nyquist-verdict ${phaseMargin >= 30 ? 'ok' : 'bad'}`}
            style={{ marginBottom: 12 }}
          >
            Запас по фазе:{' '}
            <b>{phaseMargin.toFixed(1)}°</b>
            {crossoverFreq !== null && (
              <> (на ω = {crossoverFreq.toFixed(2)} рад/с)</>
            )}{' '}
            {phaseMargin >= 30 ? '→ норма' : '→ опасно близко к границе'}
          </div>
        )}

        {graphs && (
          <Plot
            data={[{
              x: graphs.omega, y: graphs.mag_db,
              type: 'scatter', mode: 'lines',
              line: { color: '#2563eb', width: 2 },
            }]}
            layout={{
              title: { text: 'ЛАХ разомкнутой' },
              xaxis: { type: 'log', title: { text: 'ω, рад/с' } },
              yaxis: { title: { text: 'L, дБ' } },
              width: 520, height: 280,
              shapes: [{
                type: 'line',
                x0: 0.01, x1: 1000, y0: 0, y1: 0,
                line: { color: '#94a3b8', width: 1, dash: 'dot' },
              }],
            }}
            config={{ displayModeBar: false }}
          />
        )}

        {graphs && (
          <Plot
            data={[{
              x: graphs.omega, y: graphs.phase_deg,
              type: 'scatter', mode: 'lines',
              line: { color: '#dc2626', width: 2 },
            }]}
            layout={{
              title: { text: 'ЛФХ разомкнутой' },
              xaxis: { type: 'log', title: { text: 'ω, рад/с' } },
              yaxis: { title: { text: 'φ, °' }, range: [-200, 20] },
              width: 520, height: 280,
              shapes: [{
                type: 'line',
                x0: 0.01, x1: 1000, y0: -180, y1: -180,
                line: { color: '#94a3b8', width: 1, dash: 'dot' },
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