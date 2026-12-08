import { useEffect, useState } from 'react';
import Plot from 'react-plotly.js';
import { getRandomTrainerTask, type TrainerTask } from '../api';

export default function TrainerPanel() {
  const [task, setTask] = useState<TrainerTask | null>(null);
  const [orderAnswer, setOrderAnswer] = useState<number | null>(null);
  const [stableAnswer, setStableAnswer] = useState<boolean | null>(null);
  const [checked, setChecked] = useState(false);
  const [score, setScore] = useState({ correct: 0, total: 0 });

  const loadTask = async () => {
    setOrderAnswer(null);
    setStableAnswer(null);
    setChecked(false);
    try {
      const t = await getRandomTrainerTask();
      setTask(t);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadTask();
  }, []);

  const handleCheck = () => {
    if (!task || orderAnswer === null || stableAnswer === null) return;
    setChecked(true);
    const orderOk = orderAnswer === task.correct_order;
    const stableOk = stableAnswer === task.correct_stable;
    if (orderOk && stableOk) {
      setScore((s) => ({ ...s, correct: s.correct + 1 }));
    }
    setScore((s) => ({ ...s, total: s.total + 1 }));
  };

  const orderOk = checked && task && orderAnswer === task.correct_order;
  const stableOk = checked && task && stableAnswer === task.correct_stable;

  return (
    <div className="trainer-panel">
      <div className="trainer-header">
        <h2>🎯 Тренажёр: годографы</h2>
        <p>Определите порядок системы и её устойчивость по картинкам.</p>
        <div className="trainer-score">
          Счёт: <b>{score.correct}</b> из <b>{score.total}</b>
        </div>
      </div>

      {task && (
        <>
          <h3>{task.title}</h3>
          <p className="trainer-desc">{task.description}</p>

          <div className="trainer-charts">
            <Plot
              data={[{
                x: task.mikhailov_re, y: task.mikhailov_im,
                type: 'scatter', mode: 'lines', name: 'D(jω)',
                line: { color: '#7c3aed', width: 2 },
              }]}
              layout={{
                title: { text: 'Годограф Михайлова' },
                xaxis: { title: { text: 'Re' }, zeroline: true },
                yaxis: { title: { text: 'Im' }, zeroline: true, range: [-5000, 5000] },
                width: 420, height: 320,
              }}
              config={{ displayModeBar: false }}
            />
            <Plot
              data={[
                {
                  x: task.nyquist_re, y: task.nyquist_im,
                  type: 'scatter', mode: 'lines', name: 'W(jω)',
                  line: { color: '#0ea5e9', width: 2 },
                },
                {
                  x: [-1], y: [0], mode: 'markers+text', text: ['(-1; j0)'],
                  marker: { color: 'red', size: 12 },
                  type: 'scatter', name: 'точка',
                  textposition: 'top center',
                },
              ]}
              layout={{
                title: { text: 'Годограф Найквиста' },
                xaxis: { title: { text: 'Re' }, zeroline: true },
                yaxis: { title: { text: 'Im' }, zeroline: true },
                width: 420, height: 320,
              }}
              config={{ displayModeBar: false }}
            />
          </div>

          <div className="trainer-questions">
            <div className="trainer-question">
              <p><b>1. Какой порядок у системы?</b></p>
              <div className="quiz-options">
                {[1, 2, 3, 4].map((n) => (
                  <label
                    key={n}
                    className={
                      checked
                        ? n === task.correct_order
                          ? 'correct'
                          : n === orderAnswer
                          ? 'wrong'
                          : ''
                        : ''
                    }
                  >
                    <input
                      type="radio"
                      name="order"
                      checked={orderAnswer === n}
                      onChange={() => setOrderAnswer(n)}
                      disabled={checked}
                    />{' '}
                    {n}
                  </label>
                ))}
              </div>
            </div>

            <div className="trainer-question">
              <p><b>2. Система устойчива?</b></p>
              <div className="quiz-options">
                {[true, false].map((val) => (
                  <label
                    key={String(val)}
                    className={
                      checked
                        ? val === task.correct_stable
                          ? 'correct'
                          : val === stableAnswer
                          ? 'wrong'
                          : ''
                        : ''
                    }
                  >
                    <input
                      type="radio"
                      name="stable"
                      checked={stableAnswer === val}
                      onChange={() => setStableAnswer(val)}
                      disabled={checked}
                    />{' '}
                    {val ? 'Да, устойчива' : 'Нет, неустойчива'}
                  </label>
                ))}
              </div>
            </div>
          </div>

          {!checked && (
            <button
              onClick={handleCheck}
              disabled={orderAnswer === null || stableAnswer === null}
              className="trainer-check-btn"
            >
              Проверить
            </button>
          )}

          {checked && (
            <div className={`trainer-result ${orderOk && stableOk ? 'ok' : 'bad'}`}>
              <b>{orderOk && stableOk ? '✅ Верно!' : '❌ Неверно.'}</b>{' '}
              {task.explanation}
            </div>
          )}

          <button onClick={loadTask} className="trainer-next-btn">
            Следующая задача →
          </button>
        </>
      )}
    </div>
  );
}