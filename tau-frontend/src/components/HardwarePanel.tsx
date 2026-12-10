import { useEffect, useRef, useState } from 'react';
import Plot from 'react-plotly.js';

interface DataPoint { t: number; value: number; }

export default function HardwarePanel() {
  const [connected, setConnected] = useState(false);
  const [isDataFlowing, setIsDataFlowing] = useState(false);
  
  const [data, setData] = useState<DataPoint[]>([]);
  const [uData, setUData] = useState<DataPoint[]>([]);
  const [packetCount, setPacketCount] = useState(0);
  const [windowSize, setWindowSize] = useState(300);
  const [logs, setLogs] = useState<string[]>([]);
  
  const [pidEnabled, setPidEnabled] = useState(false);
  const [setpoint, setSetpoint] = useState(1.5);
  const [kp, setKp] = useState(1.0);
  const [ki, setKi] = useState(0.5);
  const [kd, setKd] = useState(0.1);
  const [model, setModel] = useState(0);

  const wsRef = useRef<WebSocket | null>(null);
  const t0Ref = useRef<number | null>(null);
  const lastDataTimeRef = useRef<number>(0);

  const addLog = (msg: string) => {
    const time = new Date().toLocaleTimeString('ru-RU', { hour12: false });
    setLogs((prev) => [...prev.slice(-19), `[${time}] ${msg}`]); // Храним 20 последних
  };

  const connect = () => {
    const ws = new WebSocket('ws://127.0.0.1:8000/ws/hardware');
    wsRef.current = ws;
    addLog('Подключение к мосту...');

    ws.onopen = () => {
      setConnected(true);
      addLog('✅ Подключено к мосту');
      ws.send(`SET,SP,${setpoint}`);
      ws.send(`SET,KP,${kp}`);
      ws.send(`SET,KI,${ki}`);
      ws.send(`SET,KD,${kd}`);
      ws.send(`SET,MODEL,${model}`);
    };

    ws.onclose = () => {
      setConnected(false);
      setPidEnabled(false);
      setIsDataFlowing(false);
      addLog('❌ Соединение потеряно');
    };

    ws.onerror = () => {
      addLog('⚠️ Ошибка WebSocket');
    };

    ws.onmessage = (event) => {
      const raw = event.data;
      
      // 1. Служебные сообщения от платы/бэкенда
      if (raw.startsWith('BOOT_OK') || raw.startsWith('LOG,')) {
        addLog(`Плата: ${raw}`);
        return;
      }
      if (raw.startsWith('PID,') || raw.startsWith('SET,')) {
        // Не логируем эхо наших же команд, чтобы не забивать консоль
        return;
      }
      
      // 2. Данные
      try {
        const now = Date.now();
        if (t0Ref.current === null) t0Ref.current = now;
        lastDataTimeRef.current = now;

        if (raw.startsWith('DATA_U,')) {
          const val = parseFloat(raw.split(',')[1]);
          if (!isNaN(val)) setUData(prev => [...prev.slice(-windowSize), { t: now, value: val }]);
        } else if (raw.startsWith('DATA,')) {
          const val = parseFloat(raw.split(',')[1]);
          if (!isNaN(val)) {
            setData(prev => [...prev.slice(-windowSize), { t: now, value: val }]);
            setPacketCount((c) => c + 1);
            setIsDataFlowing(true);
            
            // Логируем только каждый 100-й пакет, чтобы не флудить
            if (packetCount % 100 === 0) addLog(`RX: ${raw}`);
          }
        }
      } catch (e) {
        console.warn('Bad packet:', raw);
      }
    };
  };

  const disconnect = () => {
    wsRef.current?.close();
    wsRef.current = null;
    t0Ref.current = null;
    setConnected(false);
  };

  const clearGraph = () => {
    setData([]);
    setUData([]);
    setPacketCount(0);
    t0Ref.current = null;
    addLog('График очищен');
  };

  const sendCmd = (cmd: string) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(cmd);
      // Не логируем каждое движение ползунка, только финальные изменения
    }
  };

  const handleSetpoint = (v: number) => { setSetpoint(v); sendCmd(`SET,SP,${v}`); };
  const handleKp = (v: number) => { setKp(v); sendCmd(`SET,KP,${v}`); };
  const handleKi = (v: number) => { setKi(v); sendCmd(`SET,KI,${v}`); };
  const handleKd = (v: number) => { setKd(v); sendCmd(`SET,KD,${v}`); };

  const togglePid = () => {
    const newState = !pidEnabled;
    setPidEnabled(newState);
    sendCmd(`PID,${newState ? 1 : 0}`);
    addLog(`Режим: ${newState ? 'Замкнутая' : 'Разомкнутая'}`);
  };

  const changeModel = (newModel: number) => {
    setModel(newModel);
    sendCmd(`SET,MODEL,${newModel}`);
    clearGraph();
    addLog(`Модель изменена на ${newModel}`);
  };

  // Таймер: если данные не приходят 3 секунды — предупреждаем
  useEffect(() => {
    const interval = setInterval(() => {
      if (connected && Date.now() - lastDataTimeRef.current > 3000) {
        setIsDataFlowing(false);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [connected]);

  useEffect(() => {
    return () => disconnect();
  }, []);

  // Подготовка данных для графика
  const t0 = t0Ref.current ?? (data[0]?.t ?? 0);
  const x = data.map((d) => (d.t - t0) / 1000);
  const y = data.map((d) => d.value);
  
  const x_u = uData.map((d) => (d.t - t0) / 1000);
  const y_u = uData.map((d) => d.value * 3.3); // 0..1 -> 0..3.3

  // Скользящее окно
  const lastX = x[x.length - 1] || 0;
  const xMin = Math.max(0, lastX - (windowSize / 10));
  const xMax = Math.max(xMin + 10, lastX);

  return (
    <div className="hardware-panel" style={{ padding: '24px', width: '100%', boxSizing: 'border-box' }}>
      
      {/* Шапка */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h2 style={{ margin: 0, fontSize: '20px', color: '#1e293b' }}>Лаборатория ТАУ</h2>
        <div style={{ fontSize: '13px', color: '#64748b', display: 'flex', gap: '16px' }}>
          <span>Пакетов: <b>{packetCount}</b></span>
          {connected && (
            <span style={{ color: isDataFlowing ? '#16a34a' : '#dc2626' }}>
              {isDataFlowing ? '📡 Данные идут' : '⚠️ Нет данных'}
            </span>
          )}
        </div>
      </div>

      {/* Главный контейнер с Flexbox (график растягивается) */}
      <div style={{ display: 'flex', gap: '24px', alignItems: 'flex-start', width: '100%' }}>
        
        {/* ЛЕВАЯ КОЛОНКА: Пульт */}
        <div style={{ width: '320px', flexShrink: 0, display: 'flex', flexDirection: 'column', gap: '16px' }}>
          
          <div style={{ background: '#fff', padding: '16px', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,.08)' }}>
            <h3 style={{ margin: '0 0 16px 0', fontSize: '15px', color: '#1e293b' }}>Пульт управления</h3>
            
            <div style={{ marginBottom: '16px' }}>
              <button 
                onClick={connected ? disconnect : connect} 
                style={{ width: '100%', padding: '10px', background: connected ? '#f1f5f9' : '#2563eb', color: connected ? '#475569' : '#fff', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer', transition: '0.2s' }}
              >
                {connected ? 'Отключить' : '🔌 Подключить плату'}
              </button>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', padding: '10px', background: '#f8fafc', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
              <span style={{ fontSize: '13px', fontWeight: 'bold', color: '#1e293b' }}>Режим</span>
              <button 
                onClick={togglePid}
                style={{ 
                  background: pidEnabled ? '#dc2626' : '#16a34a', color: 'white', border: 'none', 
                  padding: '6px 14px', borderRadius: '20px', cursor: 'pointer', fontWeight: 'bold', fontSize: '12px', transition: '0.2s'
                }}
              >
                {pidEnabled ? 'Замкнутая' : 'Разомкнутая'}
              </button>
            </div>

            <div style={{ marginBottom: '16px' }}>
              <label style={{ fontSize: '12px', color: '#475569', display: 'block', marginBottom: '4px' }}>Модель объекта</label>
              <select 
                value={model} 
                onChange={(e) => changeModel(Number(e.target.value))}
                style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#fff', fontSize: '13px' }}
              >
                <option value={0}>Апериодическое (двигатель)</option>
                <option value={1}>Колебательное (пружина)</option>
                <option value={2}>Интегратор (бак)</option>
              </select>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ fontSize: '12px', color: '#475569', display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                  <span>Уставка (SP)</span> <b>{setpoint.toFixed(2)} В</b>
                </label>
                <input type="range" min={0} max={3.3} step={0.05} value={setpoint} 
                  onChange={(e) => handleSetpoint(Number(e.target.value))} style={{ width: '100%', accentColor: '#2563eb' }} />
              </div>
              <div>
                <label style={{ fontSize: '12px', color: '#475569', display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                  <span>Kp (Пропорц.)</span> <b>{kp.toFixed(2)}</b>
                </label>
                <input type="range" min={0} max={10} step={0.1} value={kp} 
                  onChange={(e) => handleKp(Number(e.target.value))} style={{ width: '100%', accentColor: '#2563eb' }} />
              </div>
              <div>
                <label style={{ fontSize: '12px', color: '#475569', display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                  <span>Ki (Интегр.)</span> <b>{ki.toFixed(2)}</b>
                </label>
                <input type="range" min={0} max={5} step={0.05} value={ki} 
                  onChange={(e) => handleKi(Number(e.target.value))} style={{ width: '100%', accentColor: '#2563eb' }} />
              </div>
              <div>
                <label style={{ fontSize: '12px', color: '#475569', display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                  <span>Kd (Дифф.)</span> <b>{kd.toFixed(2)}</b>
                </label>
                <input type="range" min={0} max={2} step={0.05} value={kd} 
                  onChange={(e) => handleKd(Number(e.target.value))} style={{ width: '100%', accentColor: '#2563eb' }} />
              </div>
            </div>
          </div>

          {/* КОНСОЛЬ */}
          <div style={{ background: '#1e293b', padding: '12px', borderRadius: '8px', color: '#10b981', fontFamily: 'monospace', fontSize: '11px', height: '220px', overflowY: 'auto', boxShadow: '0 1px 3px rgba(0,0,0,.08)' }}>
            {logs.map((log, i) => <div key={i} style={{ marginBottom: '2px' }}>{log}</div>)}
            {logs.length === 0 && <div style={{ color: '#64748b' }}>Ожидание логов...</div>}
          </div>
        </div>

        {/* ПРАВАЯ КОЛОНКА: График (растягивается) */}
        <div style={{ flex: 1, minWidth: 0, background: '#fff', padding: '20px', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,.08)' }}>
          
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ margin: 0, fontSize: '15px', color: '#1e293b' }}>Осциллограф</h3>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <select value={windowSize} onChange={(e) => { setWindowSize(Number(e.target.value)); clearGraph(); }} style={{ padding: '6px 10px', borderRadius: '4px', border: '1px solid #cbd5e1', fontSize: '13px', background: '#fff' }}>
                <option value={100}>10 сек</option>
                <option value={300}>30 сек</option>
                <option value={600}>60 сек</option>
              </select>
              <button onClick={clearGraph} style={{ padding: '6px 12px', background: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '4px', cursor: 'pointer', fontSize: '13px', color: '#475569' }}>
                Сброс
              </button>
            </div>
          </div>

          {/* Контейнер для Plotly */}
          <div style={{ width: '100%', height: '600px' }}>
            <Plot
              data={[
                { x, y, type: 'scatter', mode: 'lines', line: { color: '#16a34a', width: 2.5 }, name: 'Выход (y)' },
                { x: x_u, y: y_u, type: 'scatter', mode: 'lines', line: { color: '#2563eb', width: 1.5, dash: 'dot' }, name: 'Управление (u)' },
                { x: [xMin, xMax], y: [setpoint, setpoint], type: 'scatter', mode: 'lines', line: { color: '#dc2626', width: 2, dash: 'dash' }, name: 'Уставка (SP)' }
              ]}
              layout={{
                xaxis: { title: 'Время, с', range: [xMin, xMax], fixedrange: true, gridcolor: '#e2e8f0' },
                yaxis: { title: 'Напряжение, В', range: [0, 3.3], fixedrange: true, gridcolor: '#e2e8f0' },
                margin: { l: 50, r: 20, t: 20, b: 50 },
                legend: { orientation: 'h', y: 1.1, x: 0 },
                plot_bgcolor: '#f8fafc',
                paper_bgcolor: 'transparent',
                autosize: true,
              }}
              config={{ displayModeBar: false, responsive: true }}
              style={{ width: '100%', height: '100%' }}
              onClick={(e) => {
                if (!e.points || e.points.length === 0) return;
                const newSp = e.points[0].y;
                if (newSp >= 0 && newSp <= 3.3) {
                  handleSetpoint(newSp);
                }
              }}
            />
          </div>
          
          <div style={{ marginTop: '12px', fontSize: '12px', color: '#64748b', textAlign: 'center', background: '#f8fafc', padding: '8px', borderRadius: '6px' }}>
            💡 Кликните по графику, чтобы мгновенно изменить уставку
          </div>
        </div>

      </div>
    </div>
  );
}