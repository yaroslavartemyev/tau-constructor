import { BLOCK_META, type Block } from '../types';

interface Props {
  block: Block | null;
  onChange: (id: string, param: string, value: number) => void;
}

export default function ParamPanel({ block, onChange }: Props) {
  if (!block) {
    return <div className="param-panel">Выберите звено на схеме, чтобы настроить параметры</div>;
  }
  const meta = BLOCK_META[block.type];
  return (
    <div className="param-panel">
      <h3>{meta.label} — {meta.formula}</h3>
      {Object.entries(block.params).map(([key, val]) => (
        <label key={key} className="param-row">
          <span>{meta.paramLabels[key] ?? key}</span>
          <input
            type="number"
            step="0.1"
            value={val}
            onChange={(e) => onChange(block.id, key, parseFloat(e.target.value) || 0)}
          />
        </label>
      ))}
    </div>
  );
}