import { useEffect, useState } from 'react';
import Plot from 'react-plotly.js';
import { InlineMath } from 'react-katex';
import { stability, type StabilityResponse } from '../api';
import type { Block } from '../types';

interface Props {
  onShowInStability: () => void;
}

export default function MikhailovTheoryCard({ onShowInStability }: Props) {
  const [K, setK] = useState(1);
  const [data, setData] = useState<StabilityResponse | null>(null);

  useEffect(() => {
    const blocks: Block[] = [
      { id: 'm1', type: 'gain', params: { K } },
      { id: 'm2', type: 'aperiodic', params: { K: 1, T: 1 } },
      { id: 'm3', type: 'aperiodic', params: { K: 1, T: 0.5 } },
      { id: 'm4', type: 'aperiodic', params: { K: 1, T: 0.2 } },
    ];
    stability(blocks).then(setData).catch(console.error);
  }, [K]);

  const n = data ? data.char_den.length - 1 : 0;

  // Диагностика: выводим в консоль то, что пришло с сервера
  useEffect(() => {
    if (data) {
      console.log('Mikhailov data:', { K, stable: data.mikhailov_stable, quadrants: data.mikhailov_quadrants, n });
    }
  }, [data, K]);

  return (
    <div className="theory-card">
      <div className="theory-card-header">
        <h2>Критерий Михайлова</h2>
        <code className="formula">годограф D(jω) проходит n квадрантов</code>
      </div>

      <p className="theory-whatis">
        <b>Что это:</b> Частотный критерий. Берём характеристический полином замкнутой системы{' '}
        <InlineMath math={String.raw`D(p) = a_0 p^n + a_1 p^{n-1} + \dots + a_n`} /> и подставляем{' '}
        <InlineMath math="p = j\omega" />. Строим годограф <InlineMath math="D(j\omega)" /> при{' '}
        <InlineMath math={String.raw`\omega: 0 \to +\infty`} />.
      </p>

      <p className="theory-whatis">
        <b>Правило:</b> Если система устойчива, годограф начинается на положительной вещественной
        оси и <b>последовательно проходит</b> <InlineMath math="n" /> квадрантов.
      </p>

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

        {data && (
          <>
            <div className={`nyquist-verdict ${data.mikhailov_stable ? 'ok' : 'bad'}`}>
              {data.mikhailov_stable
                ? `✅ Пройдено ${data.mikhailov_quadrants} из ${n} квадрантов → система УСТОЙЧИВА`
                : `❌ Пройдено ${data.mikhailov_quadrants} из ${n} квадрантов → система НЕУСТОЙЧИВА`}
            </div>

            <Plot
              data={[{
                x: data.mikhailov_re,
                y: data.mikhailov_im,
                type: 'scatter',
                mode: 'lines',
                name: 'D(jω)',
                line: { color: '#7c3aed', width: 2 },
              }]}
              layout={{
                title: { text: 'Годограф Михайлова' },
                xaxis: { title: { text: 'Re' }, zeroline: true },
                yaxis: { title: { text: 'Im' }, zeroline: true },
                width: 460, height: 360,
              }}
              config={{ displayModeBar: false }}
            />
          </>
        )}
      </div>

      <div className="theory-actions">
        <button onClick={onShowInStability}>
          Показать в «Устойчивости» →
        </button>
      </div>
    </div>
  );
}