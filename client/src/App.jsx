import { useEffect, useMemo, useState } from 'react';
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LineElement,
  LinearScale,
  PointElement,
  RadialLinearScale,
  Tooltip,
} from 'chart.js';
import { Bar, Doughnut, Line, Radar } from 'react-chartjs-2';
import './App.css';

ChartJS.register(
  CategoryScale,
  LinearScale,
  RadialLinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Tooltip,
  Legend,
);

const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  'http://localhost:5000/api';

const EMPTY_RESULT = {
  bestAlgorithm: '',
  algorithms: {},
};

const INITIAL_TASKS = [
  {
    pid: 'P1',
    arrivalTime: 0,
    burstEstimate: 6,
    priority: 2,
    ioRatio: 0.22,
    queueLength: 8,
    cpuLoad: 0.42,
  },
  {
    pid: 'P2',
    arrivalTime: 1,
    burstEstimate: 4,
    priority: 1,
    ioRatio: 0.1,
    queueLength: 5,
    cpuLoad: 0.31,
  },
  {
    pid: 'P3',
    arrivalTime: 2,
    burstEstimate: 9,
    priority: 4,
    ioRatio: 0.36,
    queueLength: 14,
    cpuLoad: 0.57,
  },
  {
    pid: 'P4',
    arrivalTime: 3,
    burstEstimate: 5,
    priority: 3,
    ioRatio: 0.2,
    queueLength: 9,
    cpuLoad: 0.47,
  },
];

const toSafeTask = (task, index) => ({
  pid: String(task.pid ?? `P${index + 1}`),
  arrivalTime: Math.max(0, Number(task.arrivalTime) || 0),
  burstEstimate: Math.max(1, Number(task.burstEstimate) || 1),
  priority: Math.max(1, Math.min(10, Number(task.priority) || 5)),
  ioRatio: Math.max(0, Math.min(1, Number(task.ioRatio) || 0.25)),
  queueLength: Math.max(0, Number(task.queueLength) || 0),
  cpuLoad: Math.max(0, Math.min(1, Number(task.cpuLoad) || 0.5)),
});

const chartTextColor = '#d6e5ff';
const axisColor = 'rgba(164, 189, 232, 0.3)';

const baseChartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      labels: {
        color: chartTextColor,
      },
    },
  },
  scales: {
    x: {
      ticks: { color: chartTextColor },
      grid: { color: axisColor },
    },
    y: {
      ticks: { color: chartTextColor },
      grid: { color: axisColor },
    },
  },
};

function App() {
  const [tasks, setTasks] = useState(INITIAL_TASKS);
  const [result, setResult] = useState(EMPTY_RESULT);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [source, setSource] = useState('manual');

  const algorithms = useMemo(
    () =>
      Object.entries(result.algorithms || {}).map(([name, metrics]) => ({
        name,
        ...metrics,
      })),
    [result],
  );

  const bestAlgorithmName = result.bestAlgorithm || '';
  const bestAlgorithm =
    algorithms.find((algo) => algo.name === bestAlgorithmName) || null;

  const bestGantt = bestAlgorithm?.gantt || [];
  const totalGanttTime = bestGantt.reduce(
    (sum, segment) => sum + Math.max(0, segment.end - segment.start),
    0,
  );

  const avgScore =
    algorithms.length > 0
      ? (
          algorithms.reduce((sum, algo) => sum + Number(algo.score || 0), 0) /
          algorithms.length
        ).toFixed(2)
      : '0.00';

  const totalContextSwitches = algorithms.reduce(
    (sum, algo) => sum + Number(algo.contextSwitches || 0),
    0,
  );

  const runScheduler = async (mode = source) => {
    setLoading(true);
    setError('');

    try {
      const payload = {
        source: mode,
        tasks: mode === 'manual' ? tasks.map(toSafeTask) : tasks.map(toSafeTask),
      };

      const response = await fetch(`${API_BASE_URL}/scheduler/run`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Unable to run scheduler');
      }

      setResult(data.scheduler || EMPTY_RESULT);
      if (Array.isArray(data.tasks) && data.tasks.length > 0) {
        setTasks(data.tasks.map(toSafeTask));
      }
      setSource(mode);
    } catch (runError) {
      setError(runError.message || 'Scheduler request failed');
    } finally {
      setLoading(false);
    }
  };

  const loadSynthetic = async () => {
    setLoading(true);
    setError('');

    try {
      const response = await fetch(
        `${API_BASE_URL}/scheduler/synthetic?count=${Math.max(4, tasks.length)}`,
      );
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to load synthetic tasks');
      }

      const loaded = Array.isArray(data.tasks)
        ? data.tasks.map(toSafeTask)
        : INITIAL_TASKS;

      setTasks(loaded);
      setSource('manual');
    } catch (fetchError) {
      setError(fetchError.message || 'Synthetic task fetch failed');
    } finally {
      setLoading(false);
    }
  };

  const loadLive = async () => {
    setLoading(true);
    setError('');

    try {
      const response = await fetch(`${API_BASE_URL}/scheduler/live?limit=12`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to load live tasks');
      }

      const loaded = Array.isArray(data.tasks)
        ? data.tasks.map(toSafeTask)
        : INITIAL_TASKS;

      setTasks(loaded);
      setSource('live');
      await runScheduler('live');
    } catch (fetchError) {
      setError(fetchError.message || 'Live process fetch failed');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runScheduler('manual');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const barData = {
    labels: algorithms.map((algo) => algo.name),
    datasets: [
      {
        label: 'Composite Score',
        data: algorithms.map((algo) => Number(algo.score || 0).toFixed(2)),
        backgroundColor: ['#5fb2ff', '#34d3b3', '#f6a85f', '#ff7f95', '#b997ff'],
        borderRadius: 6,
      },
    ],
  };

  const radarData = {
    labels: algorithms.map((algo) => algo.name),
    datasets: [
      {
        label: 'Throughput',
        data: algorithms.map((algo) => Number(algo.throughput || 0).toFixed(2)),
        borderColor: '#63bcff',
        backgroundColor: 'rgba(99, 188, 255, 0.22)',
      },
      {
        label: 'Inverse Wait',
        data: algorithms.map((algo) =>
          (1 / (Number(algo.avgWaitingTime || 0) + 1)).toFixed(2),
        ),
        borderColor: '#39d2b2',
        backgroundColor: 'rgba(57, 210, 178, 0.18)',
      },
    ],
  };

  const doughnutData = {
    labels: algorithms.map((algo) => algo.name),
    datasets: [
      {
        label: 'Context Switches',
        data: algorithms.map((algo) => Number(algo.contextSwitches || 0)),
        backgroundColor: ['#8ab7ff', '#5ce2c4', '#ffd081', '#f8a3b3', '#ceb5ff'],
        borderColor: 'rgba(5, 8, 16, 0.9)',
        borderWidth: 2,
      },
    ],
  };

  const lineData = {
    labels: algorithms.map((algo) => algo.name),
    datasets: [
      {
        label: 'Avg Waiting',
        data: algorithms.map((algo) => Number(algo.avgWaitingTime || 0)),
        borderColor: '#6ebdff',
        backgroundColor: 'rgba(110, 189, 255, 0.2)',
        tension: 0.35,
      },
      {
        label: 'Avg Turnaround',
        data: algorithms.map((algo) => Number(algo.avgTurnaroundTime || 0)),
        borderColor: '#44d8b9',
        backgroundColor: 'rgba(68, 216, 185, 0.2)',
        tension: 0.35,
      },
    ],
  };

  return (
    <main className="site-shell">
      <div className="ambient-orb orb-a" />
      <div className="ambient-orb orb-b" />

      <section className="panel-surface hero-surface">
        <div>
          <p className="eyebrow">Adaptive CPU Scheduling Lab</p>
          <h1>SVCE Scheduler Command Center</h1>
          <p className="subtitle">
            Restore of your original dashboard style with Chart.js analytics intact.
            Use manual, synthetic, or live workloads and compare FCFS, SJF, SRTF,
            RR, and Priority in real time.
          </p>
          <div className="meta-pills">
            <span>API: {API_BASE_URL}</span>
            <span>Algorithms: {algorithms.length || 0}</span>
            <span>Mode: {source}</span>
          </div>
        </div>

        <div className="hero-actions">
          <button
            className="btn btn-primary"
            type="button"
            onClick={() => runScheduler(source)}
            disabled={loading}
          >
            {loading ? 'Running simulation...' : 'Run Scheduler'}
          </button>
          <button
            className="btn btn-muted"
            type="button"
            onClick={loadSynthetic}
            disabled={loading}
          >
            Load Synthetic Tasks
          </button>
          <button
            className="btn btn-muted"
            type="button"
            onClick={loadLive}
            disabled={loading}
          >
            Auto-Load Live Processes
          </button>
        </div>
      </section>

      {error ? <p className="error-banner">{error}</p> : null}

      <section className="kpi-grid">
        <article className="panel-surface kpi-card">
          <p className="kpi-label">Best Strategy</p>
          <p className="kpi-value">{bestAlgorithmName || 'N/A'}</p>
          <p className="kpi-foot">Top ranked by weighted score model</p>
        </article>

        <article className="panel-surface kpi-card">
          <p className="kpi-label">Avg Score</p>
          <p className="kpi-value">{avgScore}</p>
          <p className="kpi-foot">Cross-algorithm composite benchmark</p>
        </article>

        <article className="panel-surface kpi-card">
          <p className="kpi-label">Best Waiting Time</p>
          <p className="kpi-value">
            {bestAlgorithm
              ? Number(bestAlgorithm.avgWaitingTime || 0).toFixed(2)
              : '0.00'}
          </p>
          <p className="kpi-foot">Lower is better</p>
        </article>

        <article className="panel-surface kpi-card">
          <p className="kpi-label">Context Switches</p>
          <p className="kpi-value">{totalContextSwitches}</p>
          <p className="kpi-foot">Across all strategies</p>
        </article>
      </section>

      <section className="workspace-grid">
        <article className="panel-surface input-panel">
          <div className="section-head">
            <h2>Input Workload</h2>
            <span className="section-note">Edit and rerun instantly</span>
          </div>

          <div className="micro-actions">
            <button
              className="btn btn-subtle"
              type="button"
              onClick={() =>
                setTasks((prev) => [
                  ...prev,
                  {
                    pid: `P${prev.length + 1}`,
                    arrivalTime: prev.length,
                    burstEstimate: 5,
                    priority: 5,
                    ioRatio: 0.25,
                    queueLength: 8,
                    cpuLoad: 0.5,
                  },
                ])
              }
            >
              Add Row
            </button>
            <button
              className="btn btn-subtle"
              type="button"
              onClick={() => setTasks(INITIAL_TASKS)}
            >
              Reset
            </button>
          </div>

          <div className="table-shell">
            <table>
              <thead>
                <tr>
                  <th>PID</th>
                  <th>Arrival</th>
                  <th>Burst</th>
                  <th>Priority</th>
                  <th>IO Ratio</th>
                  <th>Queue</th>
                  <th>CPU</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {tasks.map((task, index) => (
                  <tr key={`${task.pid}-${index}`}>
                    <td>
                      <input
                        value={task.pid}
                        onChange={(event) => {
                          const value = event.target.value;
                          setTasks((prev) =>
                            prev.map((row, i) =>
                              i === index ? { ...row, pid: value } : row,
                            ),
                          );
                        }}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        value={task.arrivalTime}
                        onChange={(event) => {
                          const value = Number(event.target.value);
                          setTasks((prev) =>
                            prev.map((row, i) =>
                              i === index
                                ? { ...row, arrivalTime: Number.isNaN(value) ? 0 : value }
                                : row,
                            ),
                          );
                        }}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        value={task.burstEstimate}
                        onChange={(event) => {
                          const value = Number(event.target.value);
                          setTasks((prev) =>
                            prev.map((row, i) =>
                              i === index
                                ? {
                                    ...row,
                                    burstEstimate: Number.isNaN(value) ? 1 : value,
                                  }
                                : row,
                            ),
                          );
                        }}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        value={task.priority}
                        min={1}
                        max={10}
                        onChange={(event) => {
                          const value = Number(event.target.value);
                          setTasks((prev) =>
                            prev.map((row, i) =>
                              i === index
                                ? { ...row, priority: Number.isNaN(value) ? 5 : value }
                                : row,
                            ),
                          );
                        }}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        step="0.01"
                        min={0}
                        max={1}
                        value={task.ioRatio}
                        onChange={(event) => {
                          const value = Number(event.target.value);
                          setTasks((prev) =>
                            prev.map((row, i) =>
                              i === index
                                ? { ...row, ioRatio: Number.isNaN(value) ? 0 : value }
                                : row,
                            ),
                          );
                        }}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        value={task.queueLength}
                        onChange={(event) => {
                          const value = Number(event.target.value);
                          setTasks((prev) =>
                            prev.map((row, i) =>
                              i === index
                                ? {
                                    ...row,
                                    queueLength: Number.isNaN(value) ? 0 : value,
                                  }
                                : row,
                            ),
                          );
                        }}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        step="0.01"
                        min={0}
                        max={1}
                        value={task.cpuLoad}
                        onChange={(event) => {
                          const value = Number(event.target.value);
                          setTasks((prev) =>
                            prev.map((row, i) =>
                              i === index
                                ? { ...row, cpuLoad: Number.isNaN(value) ? 0 : value }
                                : row,
                            ),
                          );
                        }}
                      />
                    </td>
                    <td>
                      <button
                        className="delete-btn"
                        type="button"
                        onClick={() =>
                          setTasks((prev) =>
                            prev.length <= 1
                              ? prev
                              : prev.filter((_, rowIndex) => rowIndex !== index),
                          )
                        }
                        aria-label="Delete task"
                      >
                        x
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>

        <article className="panel-surface summary-panel">
          <div className="section-head">
            <h2>Strategy Snapshot</h2>
            <span className="section-note">Scored after each run</span>
          </div>

          {bestAlgorithm ? (
            <div className="best-spotlight">
              <p className="spotlight-label">Best Match</p>
              <h3>{bestAlgorithm.name}</h3>
              <p className="spotlight-meta">
                Avg waiting {Number(bestAlgorithm.avgWaitingTime || 0).toFixed(2)} | 
                Avg turnaround {Number(bestAlgorithm.avgTurnaroundTime || 0).toFixed(2)}
              </p>
              <p className="warning-text">
                Throughput {Number(bestAlgorithm.throughput || 0).toFixed(3)} | 
                Score {Number(bestAlgorithm.score || 0).toFixed(2)}
              </p>
            </div>
          ) : (
            <p className="empty-state">Run the scheduler to see strategy ranking.</p>
          )}

          <div className="algo-list">
            {algorithms.map((algo) => (
              <article
                className={`algo-card ${algo.name === bestAlgorithmName ? 'is-best' : ''}`}
                key={algo.name}
              >
                <h4>{algo.name}</h4>
                <p>Wait: {Number(algo.avgWaitingTime || 0).toFixed(2)}</p>
                <p>Turnaround: {Number(algo.avgTurnaroundTime || 0).toFixed(2)}</p>
                <p>Throughput: {Number(algo.throughput || 0).toFixed(3)}</p>
                <p>Switches: {Number(algo.contextSwitches || 0)}</p>
                <p>Score: {Number(algo.score || 0).toFixed(2)}</p>
              </article>
            ))}
          </div>
        </article>
      </section>

      <section className="analytics-grid">
        <article className="panel-surface chart-panel">
          <div className="section-head">
            <h2>Composite Score</h2>
            <span className="section-note">Lower score ranks better</span>
          </div>
          <div className="chart-frame">
            {algorithms.length > 0 ? (
              <Bar
                data={barData}
                options={{
                  ...baseChartOptions,
                  plugins: {
                    ...baseChartOptions.plugins,
                    legend: { display: false },
                  },
                }}
              />
            ) : (
              <div className="chart-empty">
                <p className="empty-state">No chart data yet.</p>
              </div>
            )}
          </div>
        </article>

        <article className="panel-surface chart-panel">
          <div className="section-head">
            <h2>Throughput Radar</h2>
            <span className="section-note">Throughput vs inverse waiting</span>
          </div>
          <div className="chart-frame">
            {algorithms.length > 0 ? (
              <Radar
                data={radarData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: {
                    legend: {
                      labels: { color: chartTextColor },
                    },
                  },
                  scales: {
                    r: {
                      angleLines: { color: axisColor },
                      grid: { color: axisColor },
                      pointLabels: { color: chartTextColor },
                      ticks: {
                        color: chartTextColor,
                        backdropColor: 'transparent',
                      },
                    },
                  },
                }}
              />
            ) : (
              <div className="chart-empty">
                <p className="empty-state">No chart data yet.</p>
              </div>
            )}
          </div>
        </article>

        <article className="panel-surface chart-panel">
          <div className="section-head">
            <h2>Context Switches</h2>
            <span className="section-note">Distribution by algorithm</span>
          </div>
          <div className="chart-frame compact">
            {algorithms.length > 0 ? (
              <Doughnut
                data={doughnutData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: {
                    legend: {
                      labels: { color: chartTextColor },
                    },
                  },
                }}
              />
            ) : (
              <div className="chart-empty">
                <p className="empty-state">No chart data yet.</p>
              </div>
            )}
          </div>
        </article>

        <article className="panel-surface chart-panel">
          <div className="section-head">
            <h2>Waiting vs Turnaround</h2>
            <span className="section-note">Latency trend across strategies</span>
          </div>
          <div className="chart-frame compact">
            {algorithms.length > 0 ? (
              <Line data={lineData} options={baseChartOptions} />
            ) : (
              <div className="chart-empty">
                <p className="empty-state">No chart data yet.</p>
              </div>
            )}
          </div>
        </article>
      </section>

      <section className="panel-surface gantt-panel">
        <div className="section-head">
          <h2>Best Algorithm Timeline</h2>
          <span className="section-note">Gantt view of selected strategy</span>
        </div>

        {bestGantt.length > 0 ? (
          <>
            <div className="gantt-track">
              {bestGantt.map((segment, index) => {
                const duration = Math.max(0, segment.end - segment.start);
                const widthPct =
                  totalGanttTime > 0 ? (duration / totalGanttTime) * 100 : 0;
                const hue = (index * 53) % 360;

                return (
                  <div
                    className="gantt-segment"
                    key={`${segment.pid}-${segment.start}-${segment.end}-${index}`}
                    style={{
                      width: `${Math.max(widthPct, 4)}%`,
                      backgroundColor: `hsl(${hue} 70% 58%)`,
                    }}
                    title={`${segment.pid}: ${segment.start} -> ${segment.end}`}
                  >
                    <span>{segment.pid}</span>
                  </div>
                );
              })}
            </div>

            <div className="gantt-meta">
              <span>Total time: {totalGanttTime}</span>
              <span>Segments: {bestGantt.length}</span>
              <span>
                Best throughput:{' '}
                {bestAlgorithm
                  ? Number(bestAlgorithm.throughput || 0).toFixed(3)
                  : '0.000'}
              </span>
              <span>
                Best context switches:{' '}
                {bestAlgorithm ? Number(bestAlgorithm.contextSwitches || 0) : 0}
              </span>
            </div>
          </>
        ) : (
          <p className="empty-state">No Gantt timeline available yet.</p>
        )}
      </section>
    </main>
  );
}

export default App;
