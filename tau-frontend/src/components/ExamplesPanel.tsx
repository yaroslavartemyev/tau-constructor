import { useEffect, useMemo, useState } from 'react';
import {
  EXAMPLES,
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  type ExampleCategory,
  type ExampleSection,
} from '../examplesData';

const FILTER_KEY = 'tau_examples_filter';
const OPEN_KEY = 'tau_examples_open';

type Filter = 'all' | ExampleCategory;

interface Props {
  onNavigateToSection?: (section: ExampleSection) => void;
  onNavigateToConstructor?: () => void;
}

export default function ExamplesPanel({ onNavigateToSection, onNavigateToConstructor }: Props) {
  const [filter, setFilter] = useState<Filter>(() => {
    const saved = localStorage.getItem(FILTER_KEY);
    if (saved === 'all') return 'all';
    if (saved && (CATEGORY_ORDER as string[]).includes(saved)) return saved as ExampleCategory;
    return 'all';
  });

  const [openIds, setOpenIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(OPEN_KEY);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(FILTER_KEY, filter);
  }, [filter]);

  useEffect(() => {
    localStorage.setItem(OPEN_KEY, JSON.stringify(openIds));
  }, [openIds]);

  const filtered = useMemo(
    () => (filter === 'all' ? EXAMPLES : EXAMPLES.filter((e) => e.category === filter)),
    [filter]
  );

  const toggle = (id: string) => {
    setOpenIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleLink = (section: ExampleSection) => {
    if (section === 'constructor') {
      onNavigateToConstructor?.();
    } else {
      onNavigateToSection?.(section);
    }
  };

  return (
    <div className="examples-panel">
      <p className="examples-intro">
        Реальные задачи, в которых ТАУ работает «в железе». Каждый пример показывает, что здесь
        объект управления, что — регулятор, какие расчёты применяются и что будет, если их
        проигнорировать. Связанные разделы кликабельны — можно сразу перейти к теории или
        конструктору.
      </p>

      <div className="examples-filters">
        <button
          className={filter === 'all' ? 'active' : ''}
          onClick={() => setFilter('all')}
        >
          Все ({EXAMPLES.length})
        </button>
        {CATEGORY_ORDER.map((cat) => {
          const count = EXAMPLES.filter((e) => e.category === cat).length;
          return (
            <button
              key={cat}
              className={filter === cat ? 'active' : ''}
              onClick={() => setFilter(cat)}
            >
              {CATEGORY_LABELS[cat]} ({count})
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="examples-empty">В этой категории пока нет примеров.</div>
      ) : (
        <div className="examples-grid">
          {filtered.map((ex) => {
            const isOpen = openIds.includes(ex.id);
            return (
              <article key={ex.id} className="example-card">
                <header className="example-card-header">
                  <h3>{ex.title}</h3>
                  <span className={`example-badge ${ex.category}`}>
                    {CATEGORY_LABELS[ex.category]}
                  </span>
                </header>
                <p className="example-oneliner">{ex.oneliner}</p>

                <button className="example-toggle" onClick={() => toggle(ex.id)}>
                  {isOpen ? 'Свернуть ▲' : 'Показать подробнее ▼'}
                </button>

                {isOpen && (
                  <div className="example-body">
                    {ex.rows.map((row, i) => (
                      <div key={i} className="example-row">
                        <span className="example-row-label">{row.label}</span>
                        <span>{row.text}</span>
                      </div>
                    ))}

                    {ex.links && ex.links.length > 0 && (
                      <div className="example-links">
                        {ex.links.map((link, i) => (
                          <button
                            key={i}
                            className="example-link-btn"
                            onClick={() => handleLink(link.section)}
                          >
                            {link.label} →
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}