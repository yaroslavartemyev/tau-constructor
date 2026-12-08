import { useState } from 'react';
import Plot from 'react-plotly.js';
import { autotune, type SynthResponse } from '../api';
import type { Block } from '../types';

interface Props {
  data: SynthResponse;
  controller: 'P' | 'PI' | 'PID';
  kp: number; ki: number; kd: number;
  blocks: Block[];
  onControllerChange: (c: 'P' | 'PI' | 'PID') => void;
  onKpChange: (v: number) => void;
  onKiChange: (v: number) => void;
  onKdChange: (v: number) => void;
}

export default function SynthesisPanel({
  data, controller, kp, ki, kd, blocks,
  onControllerChange, onKpChange, onKiChange, onKdChange,
}: Props) {
  const [maxOvershoot, setMaxOvershoot] = useState(20);
  const [maxSettling, setMaxSettling] = useState(2);
  const [autotuning, setAutotuning] = useState(false);
  const [autotuneMsg, setAutotuneMsg] = useState<string | null>(null);
  const [autotuneFound, setAutotuneFound] = useState<boolean | null>(null);

  const handleAutotune = async () => {
    setAutotuning(true);
    setAutotuneMsg(null);
    setAutotuneFound(null);
    try {
      const res = await autotune({
        blocks,
        controller,
        max_overshoot: maxOvershoot,
        max_settling: maxSettling,
      });
      onKpChange(res.kp);
      onKiChange(res.ki);
      onKdChange(res.kd);
      setAutotuneMsg(res.message);
      setAutotuneFound(res.found);
    } catch (e) {
      setAutotuneMsg(e instanceof Error ? e.message : String(e));
      setAutotuneFound(false);
    } finally {
      setAutotuning(false);
    }
  };

  return (
    <div className="synthesis">
      <div className="synth-controls">
        <h3>Регулятор</h3>
        <div className="radio-group">
          {(['P', 'PI', 'PID'] as const).map((c) => (
            <label key={c} style={{ marginRight: 12 }}>
              <input
                type="radio"
                name="controller"
                value={c}
                checked={controller === c}
                onChange={() => onControllerChange(c)}
              />{' '}
              {c}
            </label>
          ))}
        </div>

        <div className="param-row">
          <span>Kp (пропорц.)</span>
          <input type="number" step="0.1" value={kp} onChange={(e) => onKpChange(parseFloat(e.target.value) || 0)} />
        </div>
        <input type="range" min={0} max={20} step={0.1} value={kp} onChange={(e) => onKpChange(parseFloat(e.target.value))} style={{ width: '100%' }} />

        {controller !== 'P' && (
          <>
            <div className="param-row">
              <span>Ki (интегр.)</span>
              <input type="number" step="0.1" value={ki} onChange={(e) => onKiChange(parseFloat(e.target.value) || 0)} />
            </div>
            <input type="range" min={0} max={10} step={0.1} value={ki} onChange={(e) => onKiChange(parseFloat(e.target.value))} style={{ width: '100%' }} />
          </>
        )}

        {controller === 'PID' && (
          <>
            <div className="param-row">
              <span>Kd (диффер.)</span>
              <input type="number" step="0.1" value={kd} onChange={(e) => onKdChange(parseFloat(e.target.value) || 0)} />
            </div>
            <input type="range" min={0} max={10} step={0.1} value={kd} onChange={(e) => onKdChange(parseFloat(e.target.value))} style={{ width: '100%' }} />
          </>
        )}

        <div className="metrics">
          <p>Перерегулирование: <b>{data.overshoot.toFixed(1)}%</b></p>
          <p>Время регулирования: <b>{data.settling_time.toFixed(2)} с</b></p>
        </div>

        {/* ===== АВТОПОДБОР ===== */}
        <div className="autotune-block">
          <h3>🎯 Автоподбор</h3>
          <p className="hint">Задайте требования — алгоритм подберёт коэффициенты.</p>

          <div className="param-row">
            <span>Перерегулирование ≤</span>
            <input type="number" step="1" value={maxOvershoot} onChange={(e) => setMaxOvershoot(parseFloat(e.target.value) || 0)} />
          </div>
          <div className="param-row">
            <span>Время регулирования ≤</span>
            <input type="number" step="0.1" value={maxSettling} onChange={(e) => setMaxSettling(parseFloat(e.target.value) || 0)} />
          </div>

          <button
            className="autotune-btn"
            onClick={handleAutotune}
            disabled={autotuning}
          >
            {autotuning ? 'Подбираем…' : 'Подобрать коэффициенты'}
          </button>

          {autotuneMsg && (
            <div className={`autotune-result ${autotuneFound ? 'ok' : 'bad'}`}>
              {autotuneMsg}
            </div>
          )}
        </div>
      </div>

      <div className="synth-charts">
        <Plot
          data={[{ x: data.t, y: data.h, type: 'scatter', mode: 'lines', line: { color: '#16a34a' } }]}
          layout={{ title: { text: 'h(t) замкнутой системы' }, xaxis: { title: { text: 't, с' } }, yaxis: { title: { text: 'h' } }, width: 500, height: 350 }}
        />
        <Plot
          data={[{ x: data.omega, y: data.mag_db, type: 'scatter', mode: 'lines', line: { color: '#2563eb' } }]}
          layout={{ title: { text: 'ЛАХ разомкнутой' }, xaxis: { type: 'log', title: { text: 'ω, рад/с' } }, yaxis: { title: { text: 'L, дБ' } }, width: 500, height: 350 }}
        />
      </div>
    </div>
  );
}