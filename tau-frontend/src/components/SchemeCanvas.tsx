import { BLOCK_META, type Block } from '../types';

interface Props {
  blocks: Block[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onRemove: (id: string) => void;
  onMove: (id: string, dir: -1 | 1) => void;
}

export default function SchemeCanvas({ blocks, selectedId, onSelect, onRemove, onMove }: Props) {
  if (blocks.length === 0) {
    return <div className="canvas-empty">Схема пуста — добавьте звенья из палитры слева</div>;
  }
  return (
    <div className="canvas">
      <div className="canvas-arrow">g(t) →</div>
      {blocks.map((b, idx) => (
        <div key={b.id} className="canvas-item">
          <div
            className={`block ${selectedId === b.id ? 'selected' : ''}`}
            onClick={() => onSelect(b.id)}
          >
            <div className="block-label">{BLOCK_META[b.type].label}</div>
            <div className="block-formula">{BLOCK_META[b.type].formula}</div>
            <div className="block-params">
              {Object.entries(b.params).map(([k, v]) => (
                <span key={k}>{k}={v} </span>
              ))}
            </div>
          </div>
          <div className="block-controls">
            <button onClick={() => onMove(b.id, -1)} disabled={idx === 0}>←</button>
            <button onClick={() => onMove(b.id, 1)} disabled={idx === blocks.length - 1}>→</button>
            <button onClick={() => onRemove(b.id)}>✕</button>
          </div>
        </div>
      ))}
      <div className="canvas-arrow">→ y(t)</div>
    </div>
  );
}