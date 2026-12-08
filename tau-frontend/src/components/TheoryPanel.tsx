import { useEffect, useState } from 'react';
import TheoryCard from './TheoryCard';
import StabilityIntroCard from './StabilityIntroCard';
import HurwitzTheoryCard from './HurwitzTheoryCard';
import MikhailovTheoryCard from './MikhailovTheoryCard';
import StructuralTheoryCard from './StructuralTheoryCard';
import FreqTheoryCard from './FreqTheoryCard';
import CornerFreqCard from './CornerFreqCard';
import MarginsTheoryCard from './MarginsTheoryCard';
import LaxNyquistCard from './LaxNyquistCard';
import { THEORY_CARDS, type TheoryCard as TheoryCardType } from '../theoryData';
import { STRUCTURAL_CARDS } from '../structuralTheoryData';
import { FREQ_CARDS } from '../freqTheoryData';
import type { Block } from '../types';

interface Props {
  initialSection?: 'blocks' | 'structural' | 'freq' | 'stability';
  onShowInConstructor: (card: TheoryCardType) => void;
  onShowUnstable: () => void;
  onShowInStability: () => void;
}

export default function TheoryPanel({ initialSection = 'blocks', onShowInConstructor, onShowUnstable, onShowInStability }: Props) {
  const [section, setSection] = useState<'blocks' | 'structural' | 'freq' | 'stability'>(initialSection);

  useEffect(() => {
    setSection(initialSection);
  }, [initialSection]);

  const testBlocks: Block[] = [
    { id: 'f1', type: 'gain', params: { K: 2 } },
    { id: 'f2', type: 'aperiodic', params: { K: 1, T: 1 } },
    { id: 'f3', type: 'aperiodic', params: { K: 1, T: 0.5 } },
  ];

  return (
    <div className="theory-panel">
      <div className="theory-section-tabs">
        <button className={section === 'blocks' ? 'active' : ''} onClick={() => setSection('blocks')}>Типовые звенья</button>
        <button className={section === 'structural' ? 'active' : ''} onClick={() => setSection('structural')}>Структурные схемы</button>
        <button className={section === 'freq' ? 'active' : ''} onClick={() => setSection('freq')}>Частотные характеристики</button>
        <button className={section === 'stability' ? 'active' : ''} onClick={() => setSection('stability')}>Устойчивость</button>
      </div>

      {section === 'blocks' && (
        <>
          <h2>Теория: типовые звенья</h2>
          <p className="theory-intro">
            Любая САУ раскладывается на произведение типовых звеньев. Понимая, как ведёт себя
            каждое звено, вы понимаете всю систему.
          </p>
          <div className="theory-cards-grid">
            {THEORY_CARDS.map((card) => (
              <TheoryCard key={card.id} card={card} onShowInConstructor={onShowInConstructor} />
            ))}
          </div>
        </>
      )}

      {section === 'structural' && (
        <>
          <h2>Теория: структурные схемы</h2>
          <p className="theory-intro">
            Из типовых звеньев можно собрать сложную систему тремя способами:
            последовательно, параллельно и с обратной связью.
          </p>
          <div className="theory-cards-grid">
            {STRUCTURAL_CARDS.map((card) => (
              <StructuralTheoryCard key={card.id} card={card} />
            ))}
          </div>
        </>
      )}

      {section === 'freq' && (
        <>
          <h2>Теория: частотные характеристики</h2>
          <p className="theory-intro">
            ЛАХ и ЛФХ — это «отпечаток» системы в частотной области. Они показывают, как система
            реагирует на разные частоты.
          </p>
          <div className="theory-cards-grid">
            {FREQ_CARDS.map((card) => {
              if (card.id === 'corner-freq') return <CornerFreqCard key={card.id} card={card} />;
              if (card.id === 'margins') return <MarginsTheoryCard key={card.id} card={card} />;
              if (card.id === 'lax-nyquist') return <LaxNyquistCard key={card.id} card={card} />;
              return <FreqTheoryCard key={card.id} card={card} blocks={testBlocks} />;
            })}
          </div>
        </>
      )}

      {section === 'stability' && (
        <>
          <h2>Теория: устойчивость</h2>
          <p className="theory-intro">
            Три подхода к проверке устойчивости: по корням (прямой), по определителям (Гурвиц)
            и по годографам (Михайлов, Найквист).
          </p>
          <div className="theory-cards-grid">
            <StabilityIntroCard onShowUnstable={onShowUnstable} />
            <HurwitzTheoryCard onShowInStability={onShowInStability} />
            <MikhailovTheoryCard onShowInStability={onShowInStability} />
          </div>
        </>
      )}
    </div>
  );
}