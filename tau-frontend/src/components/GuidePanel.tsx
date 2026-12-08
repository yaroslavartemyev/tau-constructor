import { useEffect, useState } from 'react';
import { GUIDE_LEVELS } from '../guideData';

interface Props {
  onNavigateToSection: (section: 'structural' | 'stability' | 'freq' | 'blocks') => void;
  onNavigateToConstructor: () => void;
}

const STORAGE_KEY = 'tau_guide_progress';

export default function GuidePanel({ onNavigateToSection, onNavigateToConstructor }: Props) {
  const [currentLevel, setCurrentLevel] = useState(1);
  const [completed, setCompleted] = useState<number[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : [];
  });
  const [quizAnswer, setQuizAnswer] = useState<number | null>(null);
  const [quizChecked, setQuizChecked] = useState(false);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(completed));
  }, [completed]);

  // При смене уровня сбрасываем квиз
  useEffect(() => {
    setQuizAnswer(null);
    setQuizChecked(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [currentLevel]);

  const level = GUIDE_LEVELS.find((l) => l.id === currentLevel)!;
  const isCorrect = quizChecked && quizAnswer === level.controlPoint.correct;
  const isLevelCompleted = completed.includes(currentLevel);

  const handleCheck = () => {
    setQuizChecked(true);
    if (quizAnswer === level.controlPoint.correct && !isLevelCompleted) {
      setCompleted((prev) => [...prev, currentLevel]);
    }
  };

  const handleNext = () => {
    if (currentLevel < GUIDE_LEVELS.length) {
      setCurrentLevel(currentLevel + 1);
    }
  };

  const handlePrev = () => {
    if (currentLevel > 1) {
      setCurrentLevel(currentLevel - 1);
    }
  };

  const totalLevels = GUIDE_LEVELS.length;
  const progress = Math.round((completed.length / totalLevels) * 100);

  return (
    <div className="guide-panel">
      {/* Левая колонка: таймлайн уровней */}
      <aside className="guide-timeline">
        <h3>Маршрут</h3>
        <div className="progress-bar">
          <div className="progress-fill" style={{ width: `${progress}%` }} />
        </div>
        <p className="progress-text">
          Пройдено {completed.length} из {totalLevels}
        </p>
        <ul>
          {GUIDE_LEVELS.map((l) => (
            <li
              key={l.id}
              className={`timeline-item ${currentLevel === l.id ? 'active' : ''} ${
                completed.includes(l.id) ? 'done' : ''
              }`}
              onClick={() => setCurrentLevel(l.id)}
            >
              <span className="timeline-num">{completed.includes(l.id) ? '✓' : l.id}</span>
              <span className="timeline-title">{l.title}</span>
            </li>
          ))}
        </ul>
      </aside>

      {/* Правая колонка: контент уровня */}
      <section className="guide-content">
        <div className="guide-header">
          <span className="guide-level-badge">Уровень {level.id}</span>
          <h2>{level.title}</h2>
          <p className="guide-goal">🎯 {level.goal}</p>
        </div>

        {level.topics.length === 0 ? (
          <div className="guide-placeholder">
            Этот уровень ещё в разработке. Скоро здесь появится текст, примеры и контрольная точка.
          </div>
        ) : (
          <>
            {level.topics.map((topic, i) => (
              <div key={topic.id} className="guide-topic">
                <h3>
                  {i + 1}. {topic.title}
                </h3>
                <p>{topic.explanation}</p>
                <div className="guide-topic-actions">
                  {topic.linkTo && (
                    <button
                      className="guide-link-btn"
                      onClick={() => onNavigateToSection(topic.linkTo as any)}
                    >
                      {topic.linkLabel} →
                    </button>
                  )}
                  {topic.tryInConstructor && (
                    <button className="guide-link-btn" onClick={onNavigateToConstructor}>
                      {topic.linkLabel} →
                    </button>
                  )}
                </div>
              </div>
            ))}

            <div className="guide-control-point">
              <h3>🎯 Контрольная точка</h3>
              <p>{level.controlPoint.question}</p>
              <div className="quiz-options">
                {level.controlPoint.options.map((opt, i) => (
                  <label
                    key={i}
                    className={
                      quizChecked
                        ? i === level.controlPoint.correct
                          ? 'correct'
                          : i === quizAnswer
                          ? 'wrong'
                          : ''
                        : ''
                    }
                  >
                    <input
                      type="radio"
                      name={`guide-quiz-${level.id}`}
                      checked={quizAnswer === i}
                      onChange={() => {
                        setQuizAnswer(i);
                        setQuizChecked(false);
                      }}
                    />{' '}
                    {opt}
                  </label>
                ))}
              </div>
              <button onClick={handleCheck} disabled={quizAnswer === null || quizChecked}>
                Проверить
              </button>
              {quizChecked && (
                <div className={`quiz-result ${isCorrect ? 'ok' : 'bad'}`}>
                  <b>{isCorrect ? '✅ Верно!' : '❌ Неверно.'}</b>{' '}
                  {level.controlPoint.explanation}
                </div>
              )}
            </div>

            <div className="guide-nav">
              <button onClick={handlePrev} disabled={currentLevel === 1}>
                ← Предыдущий
              </button>
              <button
                onClick={handleNext}
                disabled={currentLevel === totalLevels || !isLevelCompleted}
                className={isLevelCompleted ? 'primary' : ''}
              >
                Следующий уровень →
              </button>
            </div>
          </>
        )}
      </section>
    </div>
  );
}