import { BLOCK_META, type BlockType } from '../types';

interface Props {
  onAdd: (type: BlockType) => void;
}

export default function BlockPalette({ onAdd }: Props) {
  const types = Object.keys(BLOCK_META) as BlockType[];
  return (
    <div className="palette">
      <h3>Добавить звено</h3>
      {types.map((t) => (
        <button key={t} className="palette-btn" onClick={() => onAdd(t)}>
          <span className="palette-label">{BLOCK_META[t].label}</span>
          <span className="palette-formula">{BLOCK_META[t].formula}</span>
        </button>
      ))}
    </div>
  );
}