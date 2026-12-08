import { useEffect, useState } from 'react';
import Plot from 'react-plotly.js';
import { InlineMath, BlockMath } from 'react-katex';
import { stability, type StabilityResponse } from '../api';
import type { Block } from '../types';

interface Props {
  onShowInStability: () => void;
}

export default function HurwitzTheoryCard({ onShowInStability }: Props) {
  const [K, setK] = useState(1);
  const [data, setData] = useState<StabilityResponse | null>(null);

  const blocks: Block[] = [
    { id: 'h1', type: 'gain', params: { K } },
    { id: 'h2', type: 'aperiodic', params: { K: 1, T: 1 } },
    { id: 'h3', type: 'aperiodic', params: { K: 1, T: 0.5 } },
    { id: 'm4', type: 'aperiodic', params: { K: 1, T: 0.2 } },
  ];

  useEffect(() => {
    stability(blocks).then(setData).catch(console.error);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [K]);

  const maxAbsRe = data
    ? Math.max(1, ...data.roots_re.map(Math.abs)) * 1.3
    : 2;
  const maxAbsIm = data
    ? Math.max(1, ...data.roots_im.map(Math.abs)) * 1.3
    : 2;

  return (
    <div className="theory-card">
      <div className="theory-card-header">
        <h2>Критерий Гурвица</h2>
        <code className="formula">все Δᵢ &gt; 0 и a₀ &gt; 0 → устойчива</code>
      </div>

      <p className="theory-whatis">
        <b>Что это:</b> Алгебраический критерий. Берём характеристический полином замкнутой системы{' '}
        <InlineMath math={String.raw`a_0 p^n + a_1 p^{n-1} + \dots + a_n`} /> и строим из его коэффициентов
        специальную матрицу (матрицу Гурвица). Если все её главные миноры{' '}
        <InlineMath math={String.raw`\Delta_1, \Delta_2, \dots, \Delta_n`} /> положительны — система
        устойчива. Корни искать не нужно.
      </p>

      <p className="theory-everyday">
        <b>Аналогия:</b> это как проверить, что все шестерёнки в механизме крутятся в правильную
        сторону, не разбирая механизм. Если хотя бы одна «не та» — система неустойчива.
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
            <div className={`nyquist-verdict ${data.hurwitz_stable ? 'ok' : 'bad'}`}>
              {data.hurwitz_stable
                ? '✅ Все Δᵢ > 0 → система УСТОЙЧИВА'
                : '❌ Есть Δᵢ ≤ 0 → система НЕУСТОЙЧИВА'}
            </div>

            <p style={{ fontSize: 13, marginTop: 8 }}>
              Определители:{' '}
              {data.hurwitz_dets.map((d, i) => (
                <span key={i} style={{ marginRight: 12 }}>
                  <InlineMath math={String.raw`\Delta_{${i + 1}} = ${d.toFixed(3)}`} />
                </span>
              ))}
            </p>

            <Plot
              data={[{
                x: data.roots_re,
                y: data.roots_im,
                type: 'scatter',
                mode: 'markers+text',
                text: data.roots_re.map((_, i) => `p${i + 1}`),
                textposition: 'top center',
                marker: {
                  color: data.roots_re.map((r) => (r > 0 ? '#dc2626' : '#16a34a')),
                  size: 14,
                  symbol: 'x',
                },
              }]}
              layout={{
                title: { text: 'Корни на комплексной плоскости' },
                xaxis: {
                  title: { text: 'Re(p)' },
                  zeroline: true,
                  range: [-maxAbsRe, maxAbsRe],
                },
                yaxis: {
                  title: { text: 'Im(p)' },
                  zeroline: true,
                  range: [-maxAbsIm, maxAbsIm],
                },
                width: 420, height: 320,
                shapes: [{
                  type: 'line',
                  x0: 0, x1: 0, y0: -maxAbsIm, y1: maxAbsIm,
                  line: { color: '#94a3b8', width: 1, dash: 'dot' },
                }],
              }}
              config={{ displayModeBar: false }}
            />
          </>
        )}
      </div>

      <div className="theory-properties">
        <b>Ключевые свойства:</b>
        <ul>
          <li>Не требует нахождения корней — только коэффициенты полинома.</li>
          <li>
            Работает для систем любого порядка, но для <InlineMath math="n > 4" /> определители
            считать тяжело вручную.
          </li>
          <li>
            Необходимое условие: все коэффициенты <InlineMath math="a_i > 0" />. Но этого
            недостаточно.
          </li>
          <li>
            Достаточное условие: все главные миноры <InlineMath math="\Delta_i > 0" />.
          </li>
          <li>
            Двигайте <InlineMath math="K" /> вправо: при некотором значении корни перейдут через
            мнимую ось — система потеряет устойчивость.
          </li>
        </ul>
      </div>

      <div className="theory-actions">
        <button onClick={onShowInStability}>
          Показать в «Устойчивости» →
        </button>
      </div>
    </div>
  );
}