import { useEffect, useRef, useState } from 'react';
import Plot from 'react-plotly.js';

interface DataPoint {
  t: number;
  value: number;
}

export default function HardwarePanel() {
  const [connected, setConnected] = useState(false);
  const [hasData, setHasData] = useState(false);
  const [data, setData] = useState<DataPoint[]>([]);
  const [packetCount, setPacketCount] = useState(0);
  const [windowSize, setWindowSize] = useState(300);
  
  // Состояния для PID
  const [pidEnabled, setPidEnabled] = useState(false);
  const [setpoint, setSetpoint] = useState(1.5);
  const [kp, setKp] = useState(1.0);
  const [ki, setKi] = useState(0.5);
  const [kd, setKd] = useState(0.1);

  const wsRef = useRef<WebSocket | null>(null);
  const t0Ref = useRef<number | null>(null);

  const connect = () => {
    const ws = new WebSocket('ws://127.0.0.1:8000/ws/hardware');
    wsRef.current = ws;

    ws.onopen = () => {
      setConnected(true);
      // Синхронизируем начальное состояние при подключении
      ws.send(`SET,SP,${setpoint}`);
      ws.send(`SET,KP,${kp}`);
      ws.send(`SET,KI,${ki}`);
      ws.send(`SET,KD,${kd}`);
    };

    ws.onclose = () => {
      setConnected(false);
      setHasData(false);
      setPidEnabled(false);
    };

    ws.onmessage = (event) => {
      const raw = event.data;
      // Если бэкенд присылает подтверждение команд — можно логировать
      if (raw.startsWith('CMD_OK')) {
        console.log('Команда доставлена:', raw);
        return;
      }

      try {
        let value: number | null = null;
        if (raw.startsWith('{')) {
          const obj = JSON.parse(raw);
          value = obj.value ?? obj.actual ?? null;
        } else {
          const parts = raw.split(',');
          const num = parseFloat(parts[parts.length - 1]);
          if (!isNaN(num)) value = num;
        }
        if (value !== null) {
          const now = Date.now();
          if (t0Ref.current === null) t0Ref.current = now;
          setData((prev) => [...prev.slice(-(windowSize - 1)), { t: now, value }]);
          setHasData(true);
          setPacketCount((c) => c + 1);
        }
      } catch (e) {
        // Игнорируем непарсящиеся строки (например, служебные)
      }
    };
  };

  const disconnect = () => {
    wsRef.current?.close();
    wsRef.current = null;
    t0Ref.current = null;
    setConnected(false);
    setHasData(false);
    setPidEnabled(false);
  };

  const clearGraph = () => {
    setData([]);
    setPacketCount(0);
    setHasData(false);
    t0Ref.current = null;
  };

  const sendCmd = (cmd: string) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(cmd);
    }
  };

  const togglePid = () => {
    const newState = !pidEnabled;
    setPidEnabled(newState);
    sendCmd(`PID,${newState ? 1 : 0}`);
  };

  useEffect(() => {
    return () => disconnect();
  }, []);

  const t0 = t0Ref.current ?? (data[0]?.t ?? 0);
  const x = data.map((d) => (d.t - t0) / 1000);
  const y = data.map((d) => d.value);

  return (
    <div className="hardware-panel">
      <h2>🔌 Железо (Live)</h2>

      <div className="hardware-status" style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap', marginBottom: '16px' }}>
        <span className={connected ? 'status-ok' : 'status-bad'}>
          {connected ? '✅ Подключено к мосту' : '❌ Нет соединения'}
        </span>

        {connected && (
          <span className={hasData ? 'status-ok' : 'status-wait'}>
            {hasData ? '📡 Данные идут' : '⏳ Ждём данные с платы…'}
          </span>
        )}

        {connected && <span className="status-info">Пакетов: {packetCount}</span>}

        <button onClick={connected ? disconnect : connect}>
          {connected ? 'Отключить' : 'Подключить'}
        </button>

        {data.length > 0 && (
          <button onClick={clearGraph} className="hw-clear-btn">
            Очистить график
          </button>
        )}

        <select
          value={windowSize}
          onChange={(e) => setWindowSize(Number(e.target.value))}
          style={{ marginLeft: 'auto', padding: '4px' }}
        >
          <option value={100}>10 сек</option>
          <option value={300}>30 сек</option>
          <option value={600}>60 сек</option>
          <option value={1800}>180 сек</option>
        </select>
      </div>

      {/* Панель управления PID */}
      <div className="hardware-controls" style={{ 
        background: '#fff', padding: '16px', borderRadius: '8px', 
        boxShadow: '0 1px 3px rgba(0,0,0,.08)', marginBottom: '16px',
        display: 'flex', flexWrap: 'wrap', gap: '24px', alignItems: 'center'
      }}>
        <button 
          onClick={togglePid}
          style={{ 
            background: pidEnabled ? '#dc2626' : '#16a34a', 
            color: 'white', border: 'none', padding: '8px 16px', 
            borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' 
          }}
        >
          {pidEnabled ? '⏹ Выключить PID' : '▶ Включить PID'}
        </button>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <label style={{ fontSize: '12px', color: '#475569' }}>Уставка (SP): {setpoint.toFixed(2)}</label>
          <input type="range" min={0} max={3.3} step={0.05} value={setpoint}
            onChange={(e) => { setSetpoint(Number(e.target.value)); sendCmd(`SET,SP,${e.target.value}`); }}
          />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <label style={{ fontSize: '12px', color: '#475569' }}>Kp: {kp.toFixed(2)}</label>
          <input type="range" min={0} max={10} step={0.1} value={kp}
            onChange={(e) => { setKp(Number(e.target.value)); sendCmd(`SET,KP,${e.target.value}`); }}
          />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <label style={{ fontSize: '12px', color: '#475569' }}>Ki: {ki.toFixed(2)}</label>
          <input type="range" min={0} max={5} step={0.05} value={ki}
            onChange={(e) => { setKi(Number(e.target.value)); sendCmd(`SET,KI,${e.target.value}`); }}
          />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <label style={{ fontSize: '12px', color: '#475569' }}>Kd: {kd.toFixed(2)}</label>
          <input type="range" min={0} max={2} step={0.05} value={kd}
            onChange={(e) => { setKd(Number(e.target.value)); sendCmd(`SET,KD,${e.target.value}`); }}
          />
        </div>
      </div>

      <Plot
        data={[
          {
            x,
            y,
            type: 'scatter',
            mode: 'lines',
            line: { color: '#16a34a', width: 2 },
            name: 'Сигнал с платы',
          },
          {
            x: [x[0] ?? 0, x[x.length - 1] ?? 10],
            y: [setpoint, setpoint],
            type: 'scatter',
            mode: 'lines',
            line: { color: '#2563eb', width: 1.5, dash: 'dash' },
            name: 'Уставка',
          }
        ]}
        layout={{
          title: { text: 'Сигнал с микроконтроллера (В)' },
          xaxis: { title: { text: 'Время, с' }, range: [0, 30] },
          yaxis: {
            title: { text: 'Значение' },
            range: [0, 3.3],
          },
          width: 800,
          height: 400,
          margin: { l: 50, r: 20, t: 40, b: 50 },
          legend: { orientation: 'h', y: 1.1 },
        }}
        config={{ displayModeBar: false }}
      />

      <p className="hardware-hint" style={{ marginTop: '16px', fontSize: '13px', color: '#64748b' }}>
        Запустите мост: <code>cd hardware && python hardware_bridge.py</code>
        <br />
        Плата отправляет <code>DATA,&lt;значение&gt;</code> и принимает <code>SET,U,&lt;val&gt;</code> для PWM.
      </p>
    </div>
  );
}