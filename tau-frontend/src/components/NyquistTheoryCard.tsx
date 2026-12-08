import { useEffect, useMemo, useState } from 'react';
import Plot from 'react-plotly.js';
import { stability, type StabilityResponse } from '../api';
import type { Block } from '../types';

interface Props {
  onShowInStability: () => void;
}

const TEST_BLOCKS: Block[] = [
  { id: 't1', type: 'gain', params: { K: 2 } },
  { id: 't2', type: 'aperiodic', params: { K: 1, T: 1 } },
  { id: 't3', type: 'aperiodic', params: { K: 1, T: 0.5 } },
];

// Проверка: лежит ли точка (px, py) внутри замкнутого контура (ray casting)
function pointInPolygon(px: number, py: number, polyX: number[], polyY: number[]): boolean {
  let inside = false;
  for (let i = 0, j = polyX.length - 1; i < polyX.length; j = i++) {
    const xi = polyX[i], yi = polyY[i];
    const xj = polyX[j], yj = polyY[j];
    const intersect =
      yi > py !== yj > py &&
      px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export default function NyquistTheoryCard({ onShowInStability }: Props) {
  const [data, setData] = useState<StabilityResponse | null>(null);
  const [criticalX, setCriticalX] = useState(-1);

  useEffect(() => {
    stability(TEST_BLOCKS).then(setData).catch(console.error);
  }, []);

  const encircles = useMemo(() => {
    if (!data) return false;
    // Проверяем, лежит ли точка (criticalX, 0) внутри годографа
    // (упрощённо: только для тестовой схемы с контуром в правой полуплоскости)
    return pointInPolygon(criticalX, 0, data.nyquist_re, data.nyquist_im);
  }, [data, criticalX]);

  return (
    <div className="theory-card">
      <div className="theory-card-header">
        <h2>Критерий Найквиста</h2>
        <code className="formula">W(jω) не должна охватывать (−1; j0)</code>
      </div>

      <p className="theory-whatis">
        <b>Что это:</b> строим годограф разомкнутой системы W(jω). Если он{' '}
        <b>не охватывает</b> критическую точку (-1; j0) — замкнутая система устойчива.
        Если охватывает — неустойчива.
      </p>

      <p className="theory-everyday">
        <b>Аналогия:</b> представьте, что вы наматываете верёвку (годограф) вокруг колышка (точка (−1; j0)). Если верёвка обвила колышек — система «зацепилась» за неустойчивость.
        Если прошла мимо — всё в порядке.
      </p>

      <div className="nyquist-interactive">
        <div className="nyquist-controls">
          <h3>Сдвиньте критическую точку</h3>
          <p className="hint">
            В реальной системе точка (-1; j0) фиксирована. Но мы двигаем её, чтобы
            увидеть, как меняется вердикт при изменении коэффициента усиления.
          </p>
          <label className="slider-row">
            <span>Re точки: <b>{criticalX.toFixed(2)}</b></span>
            <input
              type="range"
              min={-3}
              max={-0.5}
              step={0.05}
              value={criticalX}
              onChange={(e) => setCriticalX(parseFloat(e.target.value))}
              style={{ width: '100%' }}
            />
          </label>
          <div className={`nyquist-verdict ${encircles ? 'bad' : 'ok'}`}>
            {encircles
              ? '⚠️ Точка ВНУТРИ контура → система НЕУСТОЙЧИВА'
              : '✅ Точка ВНЕ контура → система УСТОЙЧИВА'}
          </div>
        </div>

        {data && (
          <Plot
            data={[
              {
                x: data.nyquist_re, y: data.nyquist_im,
                type: 'scatter', mode: 'lines', name: 'W(jω)',
                line: { color: '#0ea5e9', width: 2 },
              },
              {
                x: [criticalX], y: [0],
                mode: 'markers+text',
                text: [`(${criticalX.toFixed(2)}; 0)`],
                textposition: 'top center',
                marker: { color: '#dc2626', size: 14 },
                type: 'scatter', name: 'критическая точка',
              },
            ]}
            layout={{
              title: { text: 'Годограф Найквиста' },
              xaxis: { title: { text: 'Re' }, zeroline: true, range: [-3.5, 2.5] },
              yaxis: { title: { text: 'Im' }, zeroline: true, range: [-1.5, 1.5] },
              width: 520, height: 380,
            }}
            config={{ displayModeBar: false }}
          />
        )}
      </div>

      <div className="theory-properties">
        <b>Ключевые свойства:</b>
        <ul>
          <li>Точка (−1; j0) — «граница устойчивости»: чем ближе годограф к ней, тем меньше запасы.</li>
          <li>Если годограф проходит через (-1; j0) — система на границе устойчивости (колебания без затухания).</li>
          <li>Для разомкнутой системы с правыми корнями (P ≠ 0) правило усложняется: Z = P − N, где N — число охватов.</li>
          <li>Чем больше коэффициент усиления K, тем ближе годограф подходит к (-1; j0).</li>
          <li>Правило работает для систем, у которых W<sub>раз</sub> не имеет правых корней в знаменателе.</li>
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