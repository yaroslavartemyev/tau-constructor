import { useEffect, useMemo, useRef, useState } from 'react';
import './App.css';
import { analyze, stability, synthesize, type StabilityResponse, type SynthResponse } from './api';
import { BLOCK_META, type AnalyzeResponse, type Block, type BlockType } from './types';
import BlockPalette from './components/BlockPalette';
import SchemeCanvas from './components/SchemeCanvas';
import ParamPanel from './components/ParamPanel';
import Charts from './components/Charts';
import StabilityPanel from './components/StabilityPanel';
import SynthesisPanel from './components/SynthesisPanel';
import TheoryPanel from './components/TheoryPanel';
import GuidePanel from './components/GuidePanel';
import TrainerPanel from './components/TrainerPanel';
import ExamplesPanel from './components/ExamplesPanel';
import QuizPanel from './components/QuizPanel';
import type { TheoryCard } from './theoryData';
import HardwarePanel from './components/HardwarePanel';

let nextId = 10;

type Tab = 'guide' | 'constructor' | 'stability' | 'synthesis' | 'theory' | 'trainer' | 'examples' | 'quiz' | 'hardware';

export default function App() {
  const [tab, setTab] = useState<Tab>('guide');
  const [theorySection, setTheorySection] = useState<'blocks' | 'structural' | 'freq' | 'stability'>('blocks');

  const [blocks, setBlocks] = useState<Block[]>(() => {
    const saved = localStorage.getItem('tau_scheme');
    if (saved) {
      try { return JSON.parse(saved); } catch { /* ignore */ }
    }
    return [
      { id: 'b1', type: 'gain', params: { ...BLOCK_META.gain.defaults } },
      { id: 'b2', type: 'aperiodic', params: { ...BLOCK_META.aperiodic.defaults } },
    ];
  });

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [data, setData] = useState<AnalyzeResponse | null>(null);
  const [stabData, setStabData] = useState<StabilityResponse | null>(null);

  const [synthData, setSynthData] = useState<SynthResponse | null>(null);
  const [controller, setController] = useState<'P' | 'PI' | 'PID'>('P');
  const [kp, setKp] = useState(1);
  const [ki, setKi] = useState(0);
  const [kd, setKd] = useState(0);

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const debounceRef = useRef<number | null>(null);

  const selectedBlock = useMemo(
    () => blocks.find((b) => b.id === selectedId) ?? null,
    [blocks, selectedId],
  );

  useEffect(() => {
    localStorage.setItem('tau_scheme', JSON.stringify(blocks));
  }, [blocks]);

  useEffect(() => {
    if (tab === 'theory' || tab === 'guide' || tab === 'trainer' || tab === 'examples' || tab === 'quiz') return;
    if (blocks.length === 0) return;
    if (debounceRef.current) clearTimeout(debounceRef.current);

    debounceRef.current = window.setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        if (tab === 'constructor') {
          const res = await analyze(blocks);
          setData(res);
        } else if (tab === 'stability') {
          const res = await stability(blocks);
          setStabData(res);
        } else if (tab === 'synthesis') {
          const res = await synthesize({ blocks, controller, kp, ki, kd });
          setSynthData(res);
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
      } finally {
        setLoading(false);
      }
    }, 200);
  }, [blocks, tab, controller, kp, ki, kd]);

  const addBlock = (type: BlockType) => {
    const id = `b${nextId++}`;
    setBlocks((prev) => [...prev, { id, type, params: { ...BLOCK_META[type].defaults } }]);
    setSelectedId(id);
  };

  const removeBlock = (id: string) => {
    setBlocks((prev) => prev.filter((b) => b.id !== id));
    if (selectedId === id) setSelectedId(null);
  };

  const moveBlock = (id: string, dir: -1 | 1) => {
    setBlocks((prev) => {
      const idx = prev.findIndex((b) => b.id === id);
      if (idx < 0) return prev;
      const newIdx = idx + dir;
      if (newIdx < 0 || newIdx >= prev.length) return prev;
      const copy = [...prev];
      [copy[idx], copy[newIdx]] = [copy[newIdx], copy[idx]];
      return copy;
    });
  };

  const changeParam = (id: string, param: string, value: number) => {
    setBlocks((prev) =>
      prev.map((b) =>
        b.id === id ? { ...b, params: { ...b.params, [param]: value } } : b,
      ),
    );
  };

  const changeController = (c: 'P' | 'PI' | 'PID') => {
    setController(c);
    if (c === 'P') { setKi(0); setKd(0); }
    else if (c === 'PI') { setKd(0); }
  };

  const loadPreset = (preset: 'second_order' | 'oscillatory' | 'integrator') => {
    let newBlocks: Block[] = [];
    if (preset === 'second_order') {
      newBlocks = [
        { id: `b${nextId++}`, type: 'gain', params: { K: 1 } },
        { id: `b${nextId++}`, type: 'aperiodic', params: { K: 1, T: 1 } },
        { id: `b${nextId++}`, type: 'aperiodic', params: { K: 1, T: 0.5 } },
      ];
    } else if (preset === 'oscillatory') {
      newBlocks = [
        { id: `b${nextId++}`, type: 'gain', params: { K: 2 } },
        { id: `b${nextId++}`, type: 'oscillatory', params: { K: 1, T: 1, xi: 0.2 } },
      ];
    } else if (preset === 'integrator') {
      newBlocks = [
        { id: `b${nextId++}`, type: 'integrator', params: { K: 1 } },
        { id: `b${nextId++}`, type: 'aperiodic', params: { K: 1, T: 1 } },
      ];
    }
    setBlocks(newBlocks);
    if (newBlocks.length > 0) setSelectedId(newBlocks[0].id);
  };

  const handleShowInConstructor = (card: TheoryCard) => {
    const newBlock: Block = {
      id: `b${nextId++}`,
      type: card.blockType,
      params: { ...card.params },
    };
    setBlocks([newBlock]);
    setSelectedId(newBlock.id);
    setTab('constructor');
  };

  const handleShowUnstable = () => {
    const newBlocks: Block[] = [
      { id: `b${nextId++}`, type: 'gain', params: { K: 10 } },
      { id: `b${nextId++}`, type: 'aperiodic', params: { K: 1, T: 1 } },
      { id: `b${nextId++}`, type: 'aperiodic', params: { K: 1, T: 0.5 } },
    ];
    setBlocks(newBlocks);
    setSelectedId(newBlocks[0].id);
    setTab('stability');
  };

  return (
    <div className="app">
      <header className="app-header">
        <nav className="tabs">
          <button className={tab === 'guide' ? 'active' : ''} onClick={() => setTab('guide')}>Путеводитель</button>
          <button className={tab === 'constructor' ? 'active' : ''} onClick={() => setTab('constructor')}>Конструктор</button>
          <button className={tab === 'stability' ? 'active' : ''} onClick={() => setTab('stability')}>Устойчивость</button>
          <button className={tab === 'synthesis' ? 'active' : ''} onClick={() => setTab('synthesis')}>Синтез</button>
          <button className={tab === 'theory' ? 'active' : ''} onClick={() => setTab('theory')}>Теория</button>
          <button className={tab === 'trainer' ? 'active' : ''} onClick={() => setTab('trainer')}>Тренажёр</button>
          <button className={tab === 'examples' ? 'active' : ''} onClick={() => setTab('examples')}>Примеры</button>
          <button className={tab === 'quiz' ? 'active' : ''} onClick={() => setTab('quiz')}>Тестирование</button>
          <button className={tab === 'hardware' ? 'active' : ''} onClick={() => setTab('hardware')}>Плата</button>
        </nav>
      </header>

      <main className="app-main">
        {tab === 'guide' && (
          <GuidePanel
            onNavigateToSection={(section) => {
              setTheorySection(section);
              setTab('theory');
            }}
            onNavigateToConstructor={() => setTab('constructor')}
          />
        )}

        {tab === 'theory' && (
          <TheoryPanel
            initialSection={theorySection}
            onShowInConstructor={handleShowInConstructor}
            onShowUnstable={handleShowUnstable}
            onShowInStability={() => setTab('stability')}
          />
        )}

        {tab === 'trainer' && <TrainerPanel />}
        {tab === 'examples' && <ExamplesPanel />}
        {tab === 'quiz' && <QuizPanel />}

        {tab !== 'guide' && tab !== 'theory' && tab !== 'trainer' && tab !== 'examples' && tab !== 'quiz' && tab !== 'hardware' && (
          <aside className="app-left">
            <div className="presets">
              <h3>Быстрый старт</h3>
              <button onClick={() => loadPreset('second_order')}>2-й порядок</button>
              <button onClick={() => loadPreset('oscillatory')}>Колебательное</button>
              <button onClick={() => loadPreset('integrator')}>Интегратор</button>
            </div>
            <BlockPalette onAdd={addBlock} />
            <ParamPanel block={selectedBlock} onChange={changeParam} />
          </aside>
        )}

        {tab !== 'guide' && tab !== 'theory' && tab !== 'trainer' && tab !== 'examples' && tab !== 'quiz' && tab !== 'hardware' && (
          <section className="app-center">
            <SchemeCanvas
              blocks={blocks}
              selectedId={selectedId}
              onSelect={setSelectedId}
              onRemove={removeBlock}
              onMove={moveBlock}
            />

            {loading && <div className="status">Считаем…</div>}
            {error && <div className="error">Ошибка: {error}</div>}

            {tab === 'constructor' && data && <Charts data={data} />}
            {tab === 'stability' && stabData && <StabilityPanel data={stabData} />}
            {tab === 'synthesis' && synthData && (
              <SynthesisPanel
                data={synthData}
                controller={controller}
                kp={kp} ki={ki} kd={kd}
                blocks={blocks}
                onControllerChange={changeController}
                onKpChange={setKp}
                onKiChange={setKi}
                onKdChange={setKd}
              />
            )}
          </section>
        )}
        {tab === 'hardware' && <HardwarePanel />}
      </main>
    </div>
  );
}