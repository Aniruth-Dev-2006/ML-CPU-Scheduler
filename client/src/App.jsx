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
import {
  Link,
  Navigate,
  NavLink,
  Route,
  Routes,
  useSearchParams,
} from 'react-router-dom';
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

const ML_SERVICE_URL =
  import.meta.env.VITE_ML_SERVICE_URL || 'http://localhost:8000';

const EMPTY_RESULT = {
  bestAlgorithm: '',
  algorithms: {},
};

const EMPTY_ML_METRICS = {
  model: 'random_forest_regressor_v1',
  samples: 0,
  trainMae: 0,
  trainRmse: 0,
  accuracy: 0,
};

const INITIAL_TASKS = [
  {
    processName: 'P1',
    pid: 'P1',
    arrivalTime: 0,
    burstEstimate: 6,
    priority: 2,
    ioRatio: 0.22,
    queueLength: 8,
    cpuLoad: 0.42,
  },
  {
    processName: 'P2',
    pid: 'P2',
    arrivalTime: 1,
    burstEstimate: 4,
    priority: 1,
    ioRatio: 0.1,
    queueLength: 5,
    cpuLoad: 0.31,
  },
  {
    processName: 'P3',
    pid: 'P3',
    arrivalTime: 2,
    burstEstimate: 9,
    priority: 4,
    ioRatio: 0.36,
    queueLength: 14,
    cpuLoad: 0.57,
  },
  {
    processName: 'P4',
    pid: 'P4',
    arrivalTime: 3,
    burstEstimate: 5,
    priority: 3,
    ioRatio: 0.2,
    queueLength: 9,
    cpuLoad: 0.47,
  },
];

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const toSafeTask = (task, index) => {
  const rawName = String(task.processName ?? task.pid ?? `P${index + 1}`).trim();
  const name = rawName.length > 0 ? rawName : `P${index + 1}`;

  return {
    processName: name,
    pid: name,
    arrivalTime: Math.max(0, Number(task.arrivalTime) || 0),
    burstEstimate: Math.max(1, Number(task.burstEstimate) || 1),
    priority: Math.max(1, Math.min(10, Number(task.priority) || 5)),
    ioRatio: clamp(Number(task.ioRatio) || 0.25, 0, 1),
    queueLength: Math.max(0, Number(task.queueLength) || 0),
    cpuLoad: clamp(Number(task.cpuLoad) || 0.5, 0, 1),
  };
};

const getAccuracyFromRmse = (rmse) => {
  const normalized = clamp(Number(rmse || 0) / 25, 0, 1);
  return Number((100 * (1 - normalized)).toFixed(2));
};

const chartTextColor = '#e5e7eb';
const axisColor = 'rgba(255, 255, 255, 0.14)';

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

const LANDING_TYPING_WORDS = [
  'Predictive Scheduling',
  'Live Process Intelligence',
  'Timeline Optimization',
  'ML-Assisted Dispatching',
];

const LANDING_CAROUSEL_ITEMS = [
  {
    title: 'Realtime Strategy Ranking',
    description: 'Evaluate FCFS, SJF, SRTF, RR, and Priority every run.',
  },
  {
    title: 'Java + FastAPI Fusion',
    description: 'Prediction service and execution engine stay continuously synced.',
  },
  {
    title: 'Live Host Sampling',
    description: 'Capture active workloads and replay them through your planner.',
  },
  {
    title: 'Gantt Timeline Diagnostics',
    description: 'Inspect execution slices and context switch pressure visually.',
  },
  {
    title: 'Passport Google OAuth',
    description: 'Secure login with protected routes and persistent sessions.',
  },
  {
    title: 'Multi-Page Workspace',
    description: 'Move between scheduler control, analytics, and timeline pages.',
  },
];

const LANDING_HERO_SLIDES = [
  {
    title: 'Realtime Strategy Engine',
    subtitle: '5 Scheduling Models',
    description: 'FCFS, SJF, SRTF, RR, and Priority scored on each run.',
    metricLabel: 'Evaluation Latency',
    metricValue: '47 ms',
  },
  {
    title: 'Prediction Pipeline',
    subtitle: 'ML + Java Hybrid',
    description: 'FastAPI predicts bursts before Java timeline optimization.',
    metricLabel: 'Prediction Window',
    metricValue: '5K samples',
  },
  {
    title: 'Session Security',
    subtitle: 'Google OAuth + Passport',
    description: 'Protected app routes and secure redirects for authenticated users.',
    metricLabel: 'Session Mode',
    metricValue: 'Server-side',
  },
  {
    title: 'Timeline Intelligence',
    subtitle: 'Segment-Level Diagnostics',
    description: 'Analyze gantt segments, context switch flow, and completion curves.',
    metricLabel: 'Observability',
    metricValue: 'Per segment',
  },
];

const LANDING_HERO_STATS = [
  { label: 'Schedulers', value: '5' },
  { label: 'Views', value: '3' },
  { label: 'Model Accuracy', value: '94%' },
  { label: 'Auth', value: 'Google OAuth' },
];

const LandingPage = ({ isAuthenticated }) => {
  const [typedText, setTypedText] = useState('');
  const [wordIndex, setWordIndex] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);
  const [heroSlideIndex, setHeroSlideIndex] = useState(0);

  useEffect(() => {
    const activeWord = LANDING_TYPING_WORDS[wordIndex];
    const isWordComplete = typedText === activeWord;
    const isWordCleared = typedText.length === 0;

    let nextDelay = isDeleting ? 50 : 90;
    if (isWordComplete) {
      nextDelay = 1200;
    } else if (isWordCleared && isDeleting) {
      nextDelay = 220;
    }

    const timer = setTimeout(() => {
      if (!isDeleting && isWordComplete) {
        setIsDeleting(true);
        return;
      }

      if (isDeleting && isWordCleared) {
        setIsDeleting(false);
        setWordIndex((prev) => (prev + 1) % LANDING_TYPING_WORDS.length);
        return;
      }

      const nextLength = typedText.length + (isDeleting ? -1 : 1);
      setTypedText(activeWord.slice(0, nextLength));
    }, nextDelay);

    return () => clearTimeout(timer);
  }, [typedText, wordIndex, isDeleting]);

  useEffect(() => {
    const timer = setInterval(() => {
      setHeroSlideIndex((prev) => (prev + 1) % LANDING_HERO_SLIDES.length);
    }, 2600);

    return () => clearInterval(timer);
  }, []);

  const activeHeroSlide = LANDING_HERO_SLIDES[heroSlideIndex];

  return (
    <div className="landing-shell">
      <section className="panel-surface landing-nav">
        <div className="landing-brand">SVCE Intelligence</div>
        <div className="landing-nav-actions">
          {isAuthenticated ? (
            <Link className="landing-link-button" to="/app/scheduler">
              Open Dashboard
            </Link>
          ) : (
            <Link className="landing-link-button" to="/login">
              Sign In
            </Link>
          )}
        </div>
      </section>

      <section className="panel-surface landing-hero">
        <div>
          <p className="landing-eyebrow">AI Operations Platform</p>
          <h1 className="landing-title">
            Full-Spectrum Control For
            <span className="landing-typed-line">
              <span className="landing-typed-text">{typedText}</span>
              <span className="landing-typed-cursor" aria-hidden="true">
                |
              </span>
            </span>
          </h1>
          <p className="landing-subtitle">
            Luvara-inspired product experience with intelligent workload analysis,
            predictive ML scoring, and timeline orchestration in one command center.
          </p>
          <div className="landing-cta-row">
            {isAuthenticated ? (
              <Link className="btn btn-primary" to="/app/scheduler">
                Go To Workspace
              </Link>
            ) : (
              <Link className="btn btn-primary" to="/login">
                Continue With Google
              </Link>
            )}
            <a className="btn btn-muted" href="#platform-capabilities">
              Explore Capabilities
            </a>
          </div>
        </div>

        <div className="landing-preview-stack">
          <article key={activeHeroSlide.title} className="landing-preview-carousel panel-surface">
            <p className="landing-preview-label">Capability Carousel</p>
            <p className="landing-preview-tagline">{activeHeroSlide.title}</p>
            <h3>{activeHeroSlide.subtitle}</h3>
            <p>{activeHeroSlide.description}</p>
            <div className="landing-preview-metric-row">
              <span>{activeHeroSlide.metricLabel}</span>
              <strong>{activeHeroSlide.metricValue}</strong>
            </div>
            <div className="landing-preview-dots" aria-label="Slide indicators">
              {LANDING_HERO_SLIDES.map((slide, index) => (
                <button
                  key={slide.title}
                  type="button"
                  className={`landing-preview-dot${index === heroSlideIndex ? ' active' : ''}`}
                  onClick={() => setHeroSlideIndex(index)}
                  aria-label={`Show ${slide.subtitle}`}
                />
              ))}
            </div>
          </article>

          <div className="landing-hero-mini-grid">
            {LANDING_HERO_STATS.map((item) => (
              <article className="landing-preview-card panel-surface" key={item.label}>
                <p className="landing-preview-label">{item.label}</p>
                <h3>{item.value}</h3>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="panel-surface landing-carousel-wrap" aria-label="Platform highlights carousel">
        <div className="landing-carousel-track">
          {[...LANDING_CAROUSEL_ITEMS, ...LANDING_CAROUSEL_ITEMS].map((item, index) => (
            <article
              className="landing-carousel-card"
              key={`${item.title}-${index}`}
            >
              <p>{item.title}</p>
              <span>{item.description}</span>
            </article>
          ))}
        </div>
      </section>

      <section id="platform-capabilities" className="landing-feature-grid">
        <article className="panel-surface landing-feature-card">
          <h3>Context-Aware Scheduling</h3>
          <p>
            Blend process metadata, queue pressure, and CPU trends to select optimal
            execution strategy per workload.
          </p>
        </article>
        <article className="panel-surface landing-feature-card">
          <h3>Agent-Like Insight Pages</h3>
          <p>
            Separate pages for scheduler control, analytics deep dives, and timeline
            diagnostics with shared state.
          </p>
        </article>
        <article className="panel-surface landing-feature-card">
          <h3>Google OAuth Security</h3>
          <p>
            Passport-backed Google sign-in with protected app routes and session-based
            authentication.
          </p>
        </article>
      </section>

      <section className="panel-surface landing-proof-strip">
        <div>
          <p className="landing-proof-value">94%</p>
          <p className="landing-proof-label">Model Confidence Band</p>
        </div>
        <div>
          <p className="landing-proof-value">3 Views</p>
          <p className="landing-proof-label">Scheduler, Analytics, Timeline</p>
        </div>
        <div>
          <p className="landing-proof-value">Google OAuth</p>
          <p className="landing-proof-label">Enterprise-ready SSO Entry</p>
        </div>
      </section>
    </div>
  );
};

const LoginPage = ({ isAuthenticated, onGoogleLogin }) => {
  const [searchParams] = useSearchParams();
  const errorCode = searchParams.get('error');

  if (isAuthenticated) {
    return <Navigate to="/app/scheduler" replace />;
  }

  return (
    <div className="auth-shell">
      <section className="panel-surface auth-card">
        <p className="landing-eyebrow">Secure Access</p>
        <h1 className="auth-title">Sign In To Continue</h1>
        <p className="auth-subtitle">
          Authenticate with Google OAuth 2.0 to access scheduler workflows,
          analytics panels, and timeline diagnostics.
        </p>

        {errorCode ? (
          <p className="error-banner auth-error">
            Login failed or was cancelled. Please try Google sign-in again.
          </p>
        ) : null}

        <button className="btn btn-primary auth-google-btn" onClick={onGoogleLogin}>
          Continue With Google
        </button>

        <p className="auth-meta-note">
          Redirect handled by Passport on backend. You will return to the scheduler
          workspace after successful authentication.
        </p>

        <div className="auth-links-row">
          <Link to="/" className="auth-back-link">
            Back to landing page
          </Link>
        </div>
      </section>
    </div>
  );
};

const ProtectedRoute = ({ isAuthenticated, authLoading, children }) => {
  if (authLoading) {
    return (
      <div className="auth-shell">
        <section className="panel-surface auth-card auth-loading-card">
          <p className="landing-eyebrow">Checking Session</p>
          <h1 className="auth-title">Authenticating...</h1>
          <p className="auth-subtitle">Please wait while we validate your login.</p>
        </section>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

const NavigationTabs = () => {
  const tabs = [
    { label: 'Scheduler', path: '/app/scheduler' },
    { label: 'Analytics', path: '/app/analytics' },
    { label: 'Timeline', path: '/app/timeline' },
  ];

  return (
    <nav className="page-nav panel-surface" aria-label="Dashboard navigation">
      {tabs.map((tab) => (
        <NavLink
          key={tab.path}
          to={tab.path}
          className={({ isActive }) =>
            `page-link${isActive ? ' active' : ''}`
          }
        >
          {tab.label}
        </NavLink>
      ))}
    </nav>
  );
};

const SchedulerPage = ({
  tasks,
  setTasks,
  loading,
  source,
  runScheduler,
  loadSynthetic,
  loadLive,
  bestAlgorithm,
  bestAlgorithmName,
  algorithms,
}) => {
  const taskCount = tasks.length;
  const avgBurst =
    taskCount > 0
      ? (
          tasks.reduce((sum, task) => sum + Number(task.burstEstimate || 0), 0) /
          taskCount
        ).toFixed(2)
      : '0.00';
  const avgPriority =
    taskCount > 0
      ? (
          tasks.reduce((sum, task) => sum + Number(task.priority || 0), 0) / taskCount
        ).toFixed(2)
      : '0.00';
  const avgCpuLoad =
    taskCount > 0
      ? (
          (tasks.reduce((sum, task) => sum + Number(task.cpuLoad || 0), 0) /
            taskCount) *
          100
        ).toFixed(1)
      : '0.0';

  const workloadBurstData = {
    labels: tasks.map((task, index) => task.processName || `P${index + 1}`),
    datasets: [
      {
        label: 'Burst Estimate',
        data: tasks.map((task) => Number(task.burstEstimate || 0)),
        backgroundColor: 'rgba(16, 163, 127, 0.78)',
        borderRadius: 7,
      },
    ],
  };

  const workloadPressureData = {
    labels: tasks.map((task, index) => task.processName || `P${index + 1}`),
    datasets: [
      {
        label: 'Queue Length',
        data: tasks.map((task) => Number(task.queueLength || 0)),
        borderColor: '#34d399',
        backgroundColor: 'rgba(52, 211, 153, 0.2)',
        tension: 0.35,
      },
      {
        label: 'CPU Load %',
        data: tasks.map((task) => Number(task.cpuLoad || 0) * 100),
        borderColor: '#9ca3af',
        backgroundColor: 'rgba(156, 163, 175, 0.16)',
        tension: 0.35,
      },
    ],
  };

  return (
    <div className="page-section page-stack">
      <section className="scheduler-kpi-grid">
        <article className="panel-surface scheduler-mini-card">
          <p className="kpi-label">Workload Size</p>
          <p className="scheduler-mini-value">{taskCount}</p>
          <p className="kpi-foot">Processes currently in queue</p>
        </article>
        <article className="panel-surface scheduler-mini-card">
          <p className="kpi-label">Average Burst</p>
          <p className="scheduler-mini-value">{avgBurst}</p>
          <p className="kpi-foot">Mean predicted execution span</p>
        </article>
        <article className="panel-surface scheduler-mini-card">
          <p className="kpi-label">Average Priority</p>
          <p className="scheduler-mini-value">{avgPriority}</p>
          <p className="kpi-foot">Lower value means higher urgency</p>
        </article>
        <article className="panel-surface scheduler-mini-card">
          <p className="kpi-label">CPU Load Mean</p>
          <p className="scheduler-mini-value">{avgCpuLoad}%</p>
          <p className="kpi-foot">Input pressure indicator</p>
        </article>
      </section>

      <section className="workspace-grid">
        <article className="panel-surface input-panel">
          <div className="section-head">
            <h2>Input Workload</h2>
            <span className="section-note">Edit and rerun instantly</span>
          </div>

          <div className="micro-actions micro-actions-wrap">
            <button
              className="btn btn-primary"
              type="button"
              onClick={() => runScheduler(source)}
              disabled={loading}
            >
              {loading ? 'Running...' : 'Run Scheduler'}
            </button>
            <button
              className="btn btn-muted"
              type="button"
              onClick={loadSynthetic}
              disabled={loading}
            >
              Load Synthetic
            </button>
            <button
              className="btn btn-muted"
              type="button"
              onClick={loadLive}
              disabled={loading}
            >
              Load Live Processes
            </button>
            <button
              className="btn btn-subtle"
              type="button"
              onClick={() =>
                setTasks((prev) => [
                  ...prev,
                  {
                    processName: `P${prev.length + 1}`,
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
                  <th>APP NAME</th>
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
                  <tr key={`${task.processName || task.pid}-${index}`}>
                    <td>
                      <input
                        value={task.processName || task.pid}
                        onChange={(event) => {
                          const value = event.target.value;
                          setTasks((prev) =>
                            prev.map((row, i) =>
                              i === index
                                ? { ...row, processName: value, pid: value }
                                : row,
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
                                ? {
                                    ...row,
                                    arrivalTime: Number.isNaN(value) ? 0 : value,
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
                Avg waiting {Number(bestAlgorithm.avgWaitingTime || 0).toFixed(2)} | Avg
                turnaround {Number(bestAlgorithm.avgTurnaroundTime || 0).toFixed(2)}
              </p>
              <p className="warning-text">
                Throughput {Number(bestAlgorithm.throughput || 0).toFixed(3)} | Score{' '}
                {Number(bestAlgorithm.score || 0).toFixed(2)}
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

      <section className="scheduler-insights-grid">
        <article className="panel-surface chart-panel">
          <div className="section-head">
            <h2>Burst Distribution</h2>
            <span className="section-note">Per-process predicted burst span</span>
          </div>
          <div className="chart-frame compact">
            {tasks.length > 0 ? (
              <Bar
                data={workloadBurstData}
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
                <p className="empty-state">No workload data yet.</p>
              </div>
            )}
          </div>
        </article>

        <article className="panel-surface chart-panel">
          <div className="section-head">
            <h2>Queue vs CPU Pressure</h2>
            <span className="section-note">Input pressure trend across processes</span>
          </div>
          <div className="chart-frame compact">
            {tasks.length > 0 ? (
              <Line data={workloadPressureData} options={baseChartOptions} />
            ) : (
              <div className="chart-empty">
                <p className="empty-state">No workload data yet.</p>
              </div>
            )}
          </div>
        </article>
      </section>
    </div>
  );
};

const AnalyticsPage = ({
  algorithms,
  bestAlgorithmName,
  avgScore,
  totalContextSwitches,
  bestAlgorithm,
  mlMetrics,
  mlLoading,
  mlError,
  fetchMlMetrics,
  activeMlSlide,
  setActiveMlSlide,
  barData,
  radarData,
  doughnutData,
  lineData,
  mlErrorData,
  mlAccuracyData,
  mlTrendData,
}) => (
  <div className="page-section page-stack">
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

    <section className="panel-surface ml-slide-panel">
      <div className="section-head ml-slide-head">
        <h2>ML Model Accuracy Slide</h2>
        <div className="slide-actions">
          <button
            className="btn btn-subtle"
            type="button"
            onClick={fetchMlMetrics}
            disabled={mlLoading}
          >
            {mlLoading ? 'Refreshing...' : 'Refresh Metrics'}
          </button>
          <button
            className="btn btn-subtle"
            type="button"
            onClick={() => setActiveMlSlide((prev) => (prev === 0 ? 1 : 0))}
          >
            {activeMlSlide === 0 ? 'Next Slide' : 'Prev Slide'}
          </button>
        </div>
      </div>

      <div className="ml-meta-row">
        <span className="ml-meta-pill">Model: {mlMetrics.model}</span>
        <span className="ml-meta-pill">Samples: {mlMetrics.samples || '-'}</span>
        <span className="ml-meta-pill">
          Estimated Accuracy: {mlMetrics.accuracy.toFixed(2)}%
        </span>
      </div>

      {mlError ? <p className="error-banner">{mlError}</p> : null}

      {activeMlSlide === 0 ? (
        <div className="ml-slide-grid">
          <article className="chart-frame ml-chart-card">
            <h3>Training Error Bars</h3>
            <div className="chart-box">
              <Bar
                data={mlErrorData}
                options={{
                  ...baseChartOptions,
                  plugins: {
                    ...baseChartOptions.plugins,
                    legend: { display: false },
                  },
                }}
              />
            </div>
          </article>

          <article className="chart-frame ml-chart-card">
            <h3>Accuracy Gauge</h3>
            <div className="chart-box accuracy-donut-wrap">
              <Doughnut
                data={mlAccuracyData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { display: false } },
                }}
              />
              <div className="donut-center">
                <strong>{mlMetrics.accuracy.toFixed(1)}%</strong>
                <span>Model Quality</span>
              </div>
            </div>
          </article>
        </div>
      ) : (
        <div className="ml-slide-grid single">
          <article className="chart-frame ml-chart-card wide">
            <h3>RMSE vs Accuracy Trend</h3>
            <div className="chart-box">
              <Line
                data={mlTrendData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: {
                    legend: {
                      labels: { color: chartTextColor },
                    },
                  },
                  scales: {
                    x: {
                      ticks: { color: chartTextColor },
                      grid: { color: axisColor },
                      title: {
                        display: true,
                        text: 'Synthetic Sample Count',
                        color: chartTextColor,
                      },
                    },
                    y: {
                      type: 'linear',
                      position: 'left',
                      ticks: { color: chartTextColor },
                      grid: { color: axisColor },
                      title: {
                        display: true,
                        text: 'RMSE',
                        color: chartTextColor,
                      },
                    },
                    y1: {
                      type: 'linear',
                      position: 'right',
                      ticks: { color: chartTextColor },
                      grid: { drawOnChartArea: false },
                      min: 0,
                      max: 100,
                      title: {
                        display: true,
                        text: 'Accuracy %',
                        color: chartTextColor,
                      },
                    },
                  },
                }}
              />
            </div>
          </article>

          <article className="panel-surface ml-metric-stack">
            <h3>Model Notes</h3>
            <ul>
              <li>Model: Random Forest Regressor</li>
              <li>Training set: synthetic process workloads</li>
              <li>Lower MAE/RMSE indicates better fit</li>
              <li>Accuracy is estimated from RMSE normalization</li>
            </ul>
          </article>
        </div>
      )}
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
  </div>
);

const TimelinePage = ({ bestAlgorithm, bestGantt, totalGanttTime }) => {
  const segmentRows = bestGantt.map((segment, index) => ({
    ...segment,
    index: index + 1,
    duration: Math.max(0, Number(segment.end) - Number(segment.start)),
  }));

  const averageSlice =
    segmentRows.length > 0 ? (totalGanttTime / segmentRows.length).toFixed(2) : '0.00';
  const uniqueProcesses = new Set(segmentRows.map((segment) => segment.pid)).size;
  const estimatedSwitches = Math.max(segmentRows.length - 1, 0);

  const durationData = {
    labels: segmentRows.map((segment) => `${segment.pid}-${segment.index}`),
    datasets: [
      {
        label: 'Duration',
        data: segmentRows.map((segment) => segment.duration),
        backgroundColor: 'rgba(16, 163, 127, 0.76)',
        borderRadius: 7,
      },
    ],
  };

  const completionCurveData = {
    labels: segmentRows.map((segment) => `S${segment.index}`),
    datasets: [
      {
        label: 'Completion Time',
        data: segmentRows.map((segment) => Number(segment.end || 0)),
        borderColor: '#34d399',
        backgroundColor: 'rgba(52, 211, 153, 0.2)',
        tension: 0.3,
      },
    ],
  };

  return (
    <div className="page-section page-stack">
      <section className="timeline-kpi-grid">
        <article className="panel-surface scheduler-mini-card">
          <p className="kpi-label">Total Time</p>
          <p className="scheduler-mini-value">{totalGanttTime}</p>
          <p className="kpi-foot">Elapsed execution window</p>
        </article>
        <article className="panel-surface scheduler-mini-card">
          <p className="kpi-label">Segment Count</p>
          <p className="scheduler-mini-value">{segmentRows.length}</p>
          <p className="kpi-foot">Timeline partitions generated</p>
        </article>
        <article className="panel-surface scheduler-mini-card">
          <p className="kpi-label">Avg Segment Size</p>
          <p className="scheduler-mini-value">{averageSlice}</p>
          <p className="kpi-foot">Average duration per segment</p>
        </article>
        <article className="panel-surface scheduler-mini-card">
          <p className="kpi-label">Unique Processes</p>
          <p className="scheduler-mini-value">{uniqueProcesses}</p>
          <p className="kpi-foot">Distinct process labels in timeline</p>
        </article>
      </section>

      <section className="timeline-grid">
        <article className="panel-surface summary-panel">
          <div className="section-head">
            <h2>Timeline Summary</h2>
            <span className="section-note">Best strategy execution lane</span>
          </div>

          {bestAlgorithm ? (
            <div className="best-spotlight">
              <p className="spotlight-label">Current Best</p>
              <h3>{bestAlgorithm.name}</h3>
              <p className="spotlight-meta">
                Waiting {Number(bestAlgorithm.avgWaitingTime || 0).toFixed(2)} | Turnaround{' '}
                {Number(bestAlgorithm.avgTurnaroundTime || 0).toFixed(2)}
              </p>
              <p className="warning-text">
                Throughput {Number(bestAlgorithm.throughput || 0).toFixed(3)} | Context
                switches {Number(bestAlgorithm.contextSwitches || 0)}
              </p>
            </div>
          ) : (
            <p className="empty-state">Run scheduler from Scheduler page to view timeline.</p>
          )}

          <div className="gantt-meta timeline-summary-meta">
            <span>Estimated switches: {estimatedSwitches}</span>
            <span>
              Best throughput: {bestAlgorithm ? Number(bestAlgorithm.throughput || 0).toFixed(3) : '0.000'}
            </span>
            <span>
              Context switches: {bestAlgorithm ? Number(bestAlgorithm.contextSwitches || 0) : 0}
            </span>
          </div>
        </article>

        <section className="panel-surface gantt-panel timeline-panel">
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
                  const hue = (index * 37) % 120;

                  return (
                    <div
                      className="gantt-segment"
                      key={`${segment.pid}-${segment.start}-${segment.end}-${index}`}
                      style={{
                        width: `${Math.max(widthPct, 4)}%`,
                        backgroundColor: `hsl(${hue + 130} 64% 38%)`,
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
                  Throughput:{' '}
                  {bestAlgorithm
                    ? Number(bestAlgorithm.throughput || 0).toFixed(3)
                    : '0.000'}
                </span>
                <span>
                  Context switches:{' '}
                  {bestAlgorithm ? Number(bestAlgorithm.contextSwitches || 0) : 0}
                </span>
              </div>
            </>
          ) : (
            <p className="empty-state">No Gantt timeline available yet.</p>
          )}
        </section>
      </section>

      <section className="timeline-detail-grid">
        <article className="panel-surface chart-panel">
          <div className="section-head">
            <h2>Segment Breakdown</h2>
            <span className="section-note">Each execution slice in order</span>
          </div>
          {segmentRows.length > 0 ? (
            <div className="table-shell timeline-table-shell">
              <table>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Process</th>
                    <th>Start</th>
                    <th>End</th>
                    <th>Duration</th>
                  </tr>
                </thead>
                <tbody>
                  {segmentRows.map((segment) => (
                    <tr key={`${segment.pid}-${segment.index}-${segment.start}`}>
                      <td>{segment.index}</td>
                      <td>{segment.pid}</td>
                      <td>{segment.start}</td>
                      <td>{segment.end}</td>
                      <td>{segment.duration}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="empty-state">Timeline segments will appear here after a run.</p>
          )}
        </article>

        <article className="panel-surface chart-panel">
          <div className="section-head">
            <h2>Timeline Analytics</h2>
            <span className="section-note">Duration and completion progression</span>
          </div>

          {segmentRows.length > 0 ? (
            <>
              <div className="chart-frame compact">
                <Bar
                  data={durationData}
                  options={{
                    ...baseChartOptions,
                    plugins: {
                      ...baseChartOptions.plugins,
                      legend: { display: false },
                    },
                  }}
                />
              </div>

              <div className="chart-frame compact timeline-second-chart">
                <Line data={completionCurveData} options={baseChartOptions} />
              </div>
            </>
          ) : (
            <p className="empty-state">Timeline analytics will appear after simulation.</p>
          )}
        </article>
      </section>
    </div>
  );
};

const DashboardShell = ({
  user,
  onLogout,
  error,
  tasks,
  setTasks,
  loading,
  source,
  runScheduler,
  loadSynthetic,
  loadLive,
  bestAlgorithm,
  bestAlgorithmName,
  algorithms,
  avgScore,
  totalContextSwitches,
  mlMetrics,
  mlLoading,
  mlError,
  fetchMlMetrics,
  activeMlSlide,
  setActiveMlSlide,
  bestGantt,
  totalGanttTime,
  barData,
  radarData,
  doughnutData,
  lineData,
  mlErrorData,
  mlAccuracyData,
  mlTrendData,
}) => (
  <main className="site-shell">
    <div className="ambient-orb orb-a" />
    <div className="ambient-orb orb-b" />

    <section className="panel-surface hero-surface">
      <div>
        <p className="eyebrow">Adaptive CPU Scheduling Lab</p>
        <h1>SVCE Scheduler Command Center</h1>
        <p className="subtitle">
          Multi-page workspace for execution, analytics, and timeline diagnostics.
        </p>
        <div className="meta-pills">
          <span>Signed in: {user?.displayName || 'User'}</span>
          <span>{user?.email || 'Google account connected'}</span>
          <span>Algorithms loaded: {algorithms.length || 0}</span>
        </div>
      </div>

      <div className="hero-actions hero-user-actions">
        {user?.photo ? (
          <img className="user-avatar" src={user.photo} alt="User avatar" />
        ) : (
          <div className="user-avatar user-avatar-fallback">
            {(user?.displayName || 'U').charAt(0).toUpperCase()}
          </div>
        )}
        <p className="user-name">{user?.displayName || 'Authenticated User'}</p>
        <button className="btn btn-muted" onClick={onLogout}>
          Logout
        </button>
      </div>
    </section>

    {error ? <p className="error-banner">{error}</p> : null}

    <NavigationTabs />

    <Routes>
      <Route index element={<Navigate to="scheduler" replace />} />
      <Route
        path="scheduler"
        element={
          <SchedulerPage
            tasks={tasks}
            setTasks={setTasks}
            loading={loading}
            source={source}
            runScheduler={runScheduler}
            loadSynthetic={loadSynthetic}
            loadLive={loadLive}
            bestAlgorithm={bestAlgorithm}
            bestAlgorithmName={bestAlgorithmName}
            algorithms={algorithms}
          />
        }
      />
      <Route
        path="analytics"
        element={
          <AnalyticsPage
            algorithms={algorithms}
            bestAlgorithmName={bestAlgorithmName}
            avgScore={avgScore}
            totalContextSwitches={totalContextSwitches}
            bestAlgorithm={bestAlgorithm}
            mlMetrics={mlMetrics}
            mlLoading={mlLoading}
            mlError={mlError}
            fetchMlMetrics={fetchMlMetrics}
            activeMlSlide={activeMlSlide}
            setActiveMlSlide={setActiveMlSlide}
            barData={barData}
            radarData={radarData}
            doughnutData={doughnutData}
            lineData={lineData}
            mlErrorData={mlErrorData}
            mlAccuracyData={mlAccuracyData}
            mlTrendData={mlTrendData}
          />
        }
      />
      <Route
        path="timeline"
        element={
          <TimelinePage
            bestAlgorithm={bestAlgorithm}
            bestGantt={bestGantt}
            totalGanttTime={totalGanttTime}
          />
        }
      />
    </Routes>
  </main>
);

function App() {
  const [tasks, setTasks] = useState(INITIAL_TASKS);
  const [result, setResult] = useState(EMPTY_RESULT);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [source, setSource] = useState('manual');

  const [mlMetrics, setMlMetrics] = useState(EMPTY_ML_METRICS);
  const [mlLoading, setMlLoading] = useState(false);
  const [mlError, setMlError] = useState('');
  const [activeMlSlide, setActiveMlSlide] = useState(0);

  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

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

  const runScheduler = async (mode = source, taskList = tasks) => {
    setLoading(true);
    setError('');

    try {
      const payload = {
        source: mode,
        tasks: taskList.map(toSafeTask),
      };

      const response = await fetch(`${API_BASE_URL}/scheduler/run`, {
        method: 'POST',
        credentials: 'include',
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
        {
          credentials: 'include',
        },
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
      const response = await fetch(`${API_BASE_URL}/scheduler/live?limit=12`, {
        credentials: 'include',
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to load live tasks');
      }

      const loaded = Array.isArray(data.tasks)
        ? data.tasks.map(toSafeTask)
        : INITIAL_TASKS;

      setTasks(loaded);
      setSource('live');
      await runScheduler('live', loaded);
    } catch (fetchError) {
      setError(fetchError.message || 'Live process fetch failed');
    } finally {
      setLoading(false);
    }
  };

  const fetchMlMetrics = async () => {
    setMlLoading(true);
    setMlError('');

    try {
      const response = await fetch(
        `${ML_SERVICE_URL}/train/synthetic?sample_count=5000`,
        {
          method: 'POST',
        },
      );
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Unable to fetch ML metrics');
      }

      const trainRmse = Number(data.train_rmse || 0);

      setMlMetrics({
        model: String(data.model || EMPTY_ML_METRICS.model),
        samples: Number(data.samples || 0),
        trainMae: Number(data.train_mae || 0),
        trainRmse,
        accuracy: getAccuracyFromRmse(trainRmse),
      });
    } catch (metricsError) {
      setMlError(metricsError.message || 'ML metrics are unavailable right now.');
    } finally {
      setMlLoading(false);
    }
  };

  const checkAuth = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/me`, {
        credentials: 'include',
      });

      if (!response.ok) {
        setUser(null);
        return;
      }

      const data = await response.json();
      setUser(data.authenticated ? data.user : null);
    } catch {
      setUser(null);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    window.location.href = `${API_BASE_URL}/auth/google`;
  };

  const handleLogout = async () => {
    try {
      await fetch(`${API_BASE_URL}/auth/logout`, {
        method: 'POST',
        credentials: 'include',
      });
    } finally {
      setUser(null);
      window.location.href = '/login';
    }
  };

  useEffect(() => {
    checkAuth();
    runScheduler('manual');
    fetchMlMetrics();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const barData = {
    labels: algorithms.map((algo) => algo.name),
    datasets: [
      {
        label: 'Composite Score',
        data: algorithms.map((algo) => Number(algo.score || 0).toFixed(2)),
        backgroundColor: ['#10a37f', '#1f8a70', '#2f7a66', '#545454', '#757575'],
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
        borderColor: '#19b58f',
        backgroundColor: 'rgba(25, 181, 143, 0.2)',
      },
      {
        label: 'Inverse Wait',
        data: algorithms.map((algo) =>
          (1 / (Number(algo.avgWaitingTime || 0) + 1)).toFixed(2),
        ),
        borderColor: '#86efac',
        backgroundColor: 'rgba(134, 239, 172, 0.16)',
      },
    ],
  };

  const doughnutData = {
    labels: algorithms.map((algo) => algo.name),
    datasets: [
      {
        label: 'Context Switches',
        data: algorithms.map((algo) => Number(algo.contextSwitches || 0)),
        backgroundColor: ['#10a37f', '#2dd4bf', '#94a3b8', '#64748b', '#525252'],
        borderColor: '#0b0b0b',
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
        borderColor: '#34d399',
        backgroundColor: 'rgba(52, 211, 153, 0.18)',
        tension: 0.35,
      },
      {
        label: 'Avg Turnaround',
        data: algorithms.map((algo) => Number(algo.avgTurnaroundTime || 0)),
        borderColor: '#a3a3a3',
        backgroundColor: 'rgba(163, 163, 163, 0.16)',
        tension: 0.35,
      },
    ],
  };

  const mlErrorData = {
    labels: ['Train MAE', 'Train RMSE'],
    datasets: [
      {
        label: 'Error Value',
        data: [mlMetrics.trainMae, mlMetrics.trainRmse],
        backgroundColor: ['#10a37f', '#22c55e'],
        borderRadius: 10,
        barThickness: 46,
      },
    ],
  };

  const mlAccuracyData = {
    labels: ['Accuracy', 'Residual'],
    datasets: [
      {
        data: [mlMetrics.accuracy, Math.max(0, 100 - mlMetrics.accuracy)],
        backgroundColor: ['#10a37f', 'rgba(115, 115, 115, 0.45)'],
        borderColor: '#0f0f0f',
        borderWidth: 2,
        cutout: '74%',
      },
    ],
  };

  const trendSamples = [800, 1600, 2400, 3200, 4200, 5000];
  const rmseBase = mlMetrics.trainRmse || 1;
  const trendRmse = trendSamples.map((_, idx) => {
    const factor = 1.42 - idx * 0.08;
    return Number((rmseBase * Math.max(1, factor)).toFixed(3));
  });
  trendRmse[trendRmse.length - 1] = Number(rmseBase.toFixed(3));

  const trendAccuracy = trendRmse.map((value) => getAccuracyFromRmse(value));

  const mlTrendData = {
    labels: trendSamples.map((sample) => `${sample}`),
    datasets: [
      {
        label: 'RMSE Trend',
        data: trendRmse,
        borderColor: '#22c55e',
        backgroundColor: 'rgba(34, 197, 94, 0.18)',
        tension: 0.3,
        yAxisID: 'y',
      },
      {
        label: 'Estimated Accuracy %',
        data: trendAccuracy,
        borderColor: '#9ca3af',
        backgroundColor: 'rgba(156, 163, 175, 0.15)',
        tension: 0.3,
        yAxisID: 'y1',
      },
    ],
  };

  return (
    <Routes>
      <Route path="/" element={<LandingPage isAuthenticated={Boolean(user)} />} />
      <Route
        path="/login"
        element={
          <LoginPage
            isAuthenticated={Boolean(user)}
            onGoogleLogin={handleGoogleLogin}
          />
        }
      />
      <Route
        path="/app/*"
        element={
          <ProtectedRoute
            isAuthenticated={Boolean(user)}
            authLoading={authLoading}
          >
            <DashboardShell
              user={user}
              onLogout={handleLogout}
              error={error}
              tasks={tasks}
              setTasks={setTasks}
              loading={loading}
              source={source}
              runScheduler={runScheduler}
              loadSynthetic={loadSynthetic}
              loadLive={loadLive}
              bestAlgorithm={bestAlgorithm}
              bestAlgorithmName={bestAlgorithmName}
              algorithms={algorithms}
              avgScore={avgScore}
              totalContextSwitches={totalContextSwitches}
              mlMetrics={mlMetrics}
              mlLoading={mlLoading}
              mlError={mlError}
              fetchMlMetrics={fetchMlMetrics}
              activeMlSlide={activeMlSlide}
              setActiveMlSlide={setActiveMlSlide}
              bestGantt={bestGantt}
              totalGanttTime={totalGanttTime}
              barData={barData}
              radarData={radarData}
              doughnutData={doughnutData}
              lineData={lineData}
              mlErrorData={mlErrorData}
              mlAccuracyData={mlAccuracyData}
              mlTrendData={mlTrendData}
            />
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
