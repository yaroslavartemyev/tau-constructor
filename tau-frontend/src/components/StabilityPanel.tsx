import Plot from 'react-plotly.js';
import type { StabilityResponse } from '../api';

interface Props {
  data: StabilityResponse;
}

export default function StabilityPanel({ data }: Props) {
  const n = data.char_den.length - 1;
  const allStable =
    data.hurwitz_stable && data.mikhailov_stable && data.nyquist_stable;

  // Максимальный |Re| корня, чтобы красиво выставить пределы
  const maxAbsRe = Math.max(1, ...data.roots_re.map(Math.abs)) * 1.3;
  const maxAbsIm = Math.max(1, ...data.roots_im.map(Math.abs)) * 1.3;

  return (
    <div className="stability">
      <h2 className={`verdict ${allStable ? 'stable' : 'unstable'}`}>
        {allStable ? 'Система УСТОЙЧИВА' : 'Система НЕУСТОЙЧИВА'}
      </h2>

      <div className="criteria-grid">
        {/* Гурвиц */}
        <div className="criterion">
          <h3 className={data.hurwitz_stable ? 'ok' : 'bad'}>
            Гурвиц: {data.hurwitz_stable ? 'устойчива' : 'неустойчива'}
          </h3>
          <p>Определители: {data.hurwitz_dets.map((d) => d.toFixed(3)).join(', ')}</p>
          <p className="hint">Все Δᵢ &gt; 0 и a₀ &gt; 0 — устойчива.</p>
          {data.hurwitz_matrix.length > 0 && (
            <table className="hurwitz-table">
              <tbody>
                {data.hurwitz_matrix.map((row, i) => (
                  <tr key={i}>
                    {row.map((v, j) => (
                      <td key={j}>{v.toFixed(2)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Михайлов */}
        <div className="criterion">
          <h3 className={data.mikhailov_stable ? 'ok' : 'bad'}>
            Михайлов: {data.mikhailov_stable ? 'устойчива' : 'неустойчива'}
          </h3>
          <p>
            Квадрантов пройдено: {data.mikhailov_quadrants} из {n} (n={n})
          </p>
          <Plot
            data={[{
              x: data.mikhailov_re, y: data.mikhailov_im,
              type: 'scatter', mode: 'lines', name: 'D(jω)',
              line: { color: '#7c3aed' },
            }]}
            layout={{
              title: { text: 'Годограф Михайлова' },
              xaxis: { title: { text: 'Re' }, zeroline: true },
              yaxis: { title: { text: 'Im' }, zeroline: true },
              width: 420, height: 320,
            }}
          />
        </div>

        {/* Найквист */}
        <div className="criterion">
          <h3 className={data.nyquist_stable ? 'ok' : 'bad'}>
            Найквист: {data.nyquist_stable ? 'устойчива' : 'неустойчива'}
          </h3>
          <p>Охватывает (-1; j0): {data.nyquist_encircles ? 'да' : 'нет'}</p>
          <Plot
            data={[
              {
                x: data.nyquist_re, y: data.nyquist_im,
                type: 'scatter', mode: 'lines', name: 'W(jω)',
                line: { color: '#0ea5e9' },
              },
              {
                x: [-1], y: [0], mode: 'markers+text',
                text: ['(-1; j0)'],
                marker: { color: 'red', size: 12 },
                type: 'scatter', name: 'точка (-1; j0)',
                textposition: 'top center',
              },
            ]}
            layout={{
              title: { text: 'Годограф Найквиста' },
              xaxis: {
                title: { text: 'Re' }, zeroline: true,
                range: [-2, 1.5],
              },
              yaxis: { title: { text: 'Im' }, zeroline: true, range: [-1, 1] },
              width: 420, height: 320,
            }}
          />
        </div>

        {/* Корни хар. уравнения */}
        <div className="criterion">
          <h3 className={allStable ? 'ok' : 'bad'}>
            Корни характеристического уравнения
          </h3>
          <p>
            {data.roots_re.length} корней; {data.roots_re.filter((r) => r > 0).length} с Re &gt; 0
          </p>
          <Plot
            data={[{
              x: data.roots_re,
              y: data.roots_im,
              type: 'scatter',
              mode: 'markers+text',
              text: data.roots_re.map((_, i) => `p${i + 1}`),
              marker: {
                color: data.roots_re.map((r) => (r > 0 ? '#dc2626' : '#16a34a')),
                size: 14,
                symbol: 'x',
              },
              textposition: 'top center',
            }]}
            layout={{
              title: { text: 'Корни на комплексной плоскости' },
              xaxis: {
                title: { text: 'Re(p)' }, zeroline: true,
                range: [-maxAbsRe, maxAbsRe],
              },
              yaxis: {
                title: { text: 'Im(p)' }, zeroline: true,
                range: [-maxAbsIm, maxAbsIm],
              },
              width: 420, height: 320,
              shapes: [{
                type: 'line', x0: 0, x1: 0, y0: -maxAbsIm, y1: maxAbsIm,
                line: { color: '#94a3b8', width: 1, dash: 'dot' },
              }],
            }}
          />
        </div>
      </div>
    </div>
  );
}