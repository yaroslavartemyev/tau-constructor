import Plot from 'react-plotly.js';
import type { AnalyzeResponse } from '../types';

interface Props {
  data: AnalyzeResponse;
}

export default function Charts({ data }: Props) {
  return (
    <div className="charts">
      <Plot
        data={[{
          x: data.omega, y: data.mag_db,
          type: 'scatter', mode: 'lines', name: 'L(ω)',
          line: { color: '#2563eb' },
        }]}
        layout={{
          title: { text: 'ЛАХ — L(ω)' },
          xaxis: { type: 'log', title: { text: 'ω, рад/с' } },
          yaxis: { title: { text: 'L, дБ' } },
          width: 520, height: 320, margin: { t: 40 },
        }}
        config={{ responsive: true }}
      />

      <Plot
        data={[{
          x: data.omega, y: data.phase_deg,
          type: 'scatter', mode: 'lines', name: 'φ(ω)',
          line: { color: '#dc2626' },
        }]}
        layout={{
          title: { text: 'ЛФХ — φ(ω)' },
          xaxis: { type: 'log', title: { text: 'ω, рад/с' } },
          yaxis: {
            title: { text: 'φ, °' },
            range: [-120, 20],
            tickvals: [-90, -60, -30, 0],
          },
          width: 520, height: 320, margin: { t: 40 },
        }}
        config={{ responsive: true }}
      />

      <Plot
        data={[{
          x: data.t, y: data.h,
          type: 'scatter', mode: 'lines', name: 'h(t)',
          line: { color: '#16a34a' },
        }]}
        layout={{
          title: { text: 'Переходная характеристика h(t)' },
          xaxis: { title: { text: 't, с' } },
          yaxis: { title: { text: 'h' } },
          width: 520, height: 320, margin: { t: 40 },
        }}
        config={{ responsive: true }}
      />
    </div>
  );
}