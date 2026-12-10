import { useEffect, useState } from 'react';
import Plot from 'react-plotly.js';
import { InlineMath } from 'react-katex';
import { analyze, stability, type StabilityResponse } from '../api';
import type { AnalyzeResponse } from '../types';
import type { FreqCard } from '../freqTheoryData';
import type { Block } from '../types';

interface Props {
  card: FreqCard;
}

export default function LaxNyquistCard({ card }: Props) {
  const [K, setK] = useState(1);
  const [analyzeData, setAnalyzeData] = useState<AnalyzeResponse | null>(null);
  const [stabilityData, setStabilityData] = useState<StabilityResponse | null>(null);
  const [quizAnswer, setQuizAnswer] = useState<number | null>(null);
  const [quizChecked, setQuizChecked] = useState(false);

  const isCorrect = quizChecked && quizAnswer === card.quiz.correct;

const blocks: Block[] = [
  { id: 'ln1', type: 'gain', params: { K } },
  { id: 'ln2', type: 'aperiodic', params: { K: 1, T: 1 } },
  { id: 'ln3', type: 'aperiodic', params: { K: 1, T: 0.5 } },
];

  useEffect(() => {
    analyze(blocks).then(setAnalyzeData).catch(console.error);
    stability(blocks).then(setStabilityData).catch(console.error);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [K]);

  // Находим частоту среза и фазу на ней
  let phaseAtCrossover: number | null = null;
  if (analyzeData) {
    for (let i = 1; i < analyzeData.mag_db.length; i++) {
      if (analyzeData.mag_db[i - 1] > 0 && analyzeData.mag_db[i] <= 0) {
        phaseAtCrossover = analyzeData.phase_deg[i];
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

        {phaseAtCrossover !== null && stabilityData && (
          <div
            className={`nyquist-verdict ${stabilityData.nyquist_stable ? 'ok' : 'bad'}`}
            style={{ marginBottom: 12 }}
          >
            Фаза на частоте среза: <b>{phaseAtCrossover.toFixed(1)}°</b>{' '}
            {phaseAtCrossover > -180
              ? '→ годограф не охватывает (-1; j0) → система УСТОЙЧИВА'
              : '→ годограф охватывает (-1; j0) → система НЕУСТОЙЧИВА'}
          </div>
        )}

        {analyzeData && (
          <Plot
            data={[{
              x: analyzeData.omega, y: analyzeData.mag_db,
              type: 'scatter', mode: 'lines',
              line: { color: '#2563eb', width: 2 },
            }]}
            layout={{
              title: { text: 'ЛАХ разомкнутой' },
              xaxis: { type: 'log', title: { text: 'ω, рад/с' } },
              yaxis: { title: { text: 'L, дБ' } },
              width: 480, height: 260,
              shapes: [{
                type: 'line',
                x0: 0.01, x1: 1000, y0: 0, y1: 0,
                line: { color: '#94a3b8', width: 1, dash: 'dot' },
              }],
            }}
            config={{ displayModeBar: false }}
          />
        )}

        {stabilityData && (
          <Plot
            data={[
              {
                x: stabilityData.nyquist_re,
                y: stabilityData.nyquist_im,
                type: 'scatter', mode: 'lines', name: 'W(jω)',
                line: { color: '#0ea5e9', width: 2 },
              },
              {
                x: [-1], y: [0], mode: 'markers+text', text: ['(-1; j0)'],
                marker: { color: 'red', size: 12 },
                type: 'scatter', name: 'точка',
                textposition: 'top center',
              },
            ]}
            layout={{
              title: { text: 'Годограф Найквиста' },
              xaxis: { title: { text: 'Re' }, zeroline: true, range: [-2, 2] },
              yaxis: { title: { text: 'Im' }, zeroline: true, range: [-1.5, 1.5] },
              width: 480, height: 260,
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