import { useEffect, useState } from 'react';

type TrendPoint = {
  label: string;
  steps: number;
  heartRate: number;
  sleepHours: number;
};

type PatientSummary = {
  patient_id: string;
  patient_name: string;
  avg_heart_rate: number;
  avg_steps: number;
  avg_sleep_hours: number;
  risk_level: 'stable' | 'watch' | 'critical';
  alerts: number;
  last_check_in: string;
};

type AlertItem = {
  patientName: string;
  headline: string;
  detail: string;
  level: 'stable' | 'watch' | 'critical';
};

type AnalyticsResponse = {
  generatedAt: string;
  summary: {
    totalPatients: number;
    totalEvents: number;
    avgHeartRate: number;
    avgSleepHours: number;
    avgSteps: number;
    highRiskPatients: number;
  };
  activityTrend: TrendPoint[];
  patientSummaries: PatientSummary[];
  alerts: AlertItem[];
};

const formatNumber = (value: number) => new Intl.NumberFormat('en-US').format(value);

const chartPath = (points: TrendPoint[]) => {
  if (points.length === 0) {
    return '';
  }

  const maxSteps = Math.max(...points.map((point) => point.steps));
  const width = 760;
  const height = 220;
  const padding = 24;
  const stepWidth = points.length === 1 ? 0 : (width - padding * 2) / (points.length - 1);

  return points
    .map((point, index) => {
      const x = padding + index * stepWidth;
      const y = height - padding - (point.steps / Math.max(maxSteps, 1)) * (height - padding * 2);
      return `${index === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');
};

function App() {
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadAnalytics = async () => {
      try {
        const response = await fetch('/api/analytics');
        if (!response.ok) {
          throw new Error(`Request failed with ${response.status}`);
        }
        const json = (await response.json()) as AnalyticsResponse;
        setData(json);
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : 'Failed to load analytics');
      } finally {
        setLoading(false);
      }
    };

    loadAnalytics();
  }, []);

  if (loading) {
    return <div className="shell loading-state">Loading health analytics...</div>;
  }

  if (error || !data) {
    return <div className="shell loading-state">{error ?? 'Analytics data is unavailable.'}</div>;
  }

  const path = chartPath(data.activityTrend);
  const latestTrend = data.activityTrend[data.activityTrend.length - 1];

  return (
    <div className="shell">
      <div className="ambient ambient-left" />
      <div className="ambient ambient-right" />

      <header className="hero">
        <div className="eyebrow">Health Data Analytics Platform</div>
        <div className="hero-grid">
          <div>
            <h1>Operational visibility for patient health trends.</h1>
            <p className="lede">
              A focused analytics cockpit that ingests health events, scores risk, and surfaces the
              patients who need attention first.
            </p>
          </div>
          <div className="hero-panel">
            <div className="hero-panel-label">Pipeline status</div>
            <div className="hero-panel-value">Live sample stream processed</div>
            <div className="hero-panel-meta">Updated {new Date(data.generatedAt).toLocaleString()}</div>
          </div>
        </div>
      </header>

      <section className="metrics-grid">
        <article className="metric-card accent-cyan">
          <span>Patients tracked</span>
          <strong>{formatNumber(data.summary.totalPatients)}</strong>
          <small>Unique patient profiles in the current dataset</small>
        </article>
        <article className="metric-card accent-amber">
          <span>Events processed</span>
          <strong>{formatNumber(data.summary.totalEvents)}</strong>
          <small>Raw readings normalized by the data pipeline</small>
        </article>
        <article className="metric-card accent-coral">
          <span>High-risk patients</span>
          <strong>{formatNumber(data.summary.highRiskPatients)}</strong>
          <small>Patients with critical combined risk scores</small>
        </article>
        <article className="metric-card accent-ink">
          <span>Avg sleep</span>
          <strong>{data.summary.avgSleepHours.toFixed(1)}h</strong>
          <small>Cross-patient sleep duration average</small>
        </article>
      </section>

      <section className="content-grid">
        <article className="panel chart-panel">
          <div className="panel-header">
            <div>
              <span className="panel-kicker">Activity trend</span>
              <h2>Daily steps aggregated across the cohort</h2>
            </div>
            <div className="pill">Latest: {latestTrend ? formatNumber(latestTrend.steps) : '0'} steps</div>
          </div>

          <svg viewBox="0 0 760 220" className="trend-chart" role="img" aria-label="Daily steps chart">
            <defs>
              <linearGradient id="lineGradient" x1="0" x2="1" y1="0" y2="0">
                <stop offset="0%" stopColor="#36c2b4" />
                <stop offset="100%" stopColor="#ffb454" />
              </linearGradient>
              <linearGradient id="fillGradient" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="#36c2b4" stopOpacity="0.32" />
                <stop offset="100%" stopColor="#36c2b4" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d={`${path} L 736 196 L 24 196 Z`} fill="url(#fillGradient)" />
            <path d={path} fill="none" stroke="url(#lineGradient)" strokeWidth="4" strokeLinecap="round" />
          </svg>

          <div className="timeline">
            {data.activityTrend.map((point) => (
              <div key={point.label} className="timeline-item">
                <strong>{point.label}</strong>
                <span>{formatNumber(point.steps)} steps</span>
                <small>{point.heartRate.toFixed(1)} bpm average</small>
              </div>
            ))}
          </div>
        </article>

        <aside className="panel stack-panel">
          <div className="panel-header compact">
            <div>
              <span className="panel-kicker">Priority alerts</span>
              <h2>Patients requiring review</h2>
            </div>
          </div>

          <div className="alert-list">
            {data.alerts.map((alert, index) => (
              <article key={`${alert.patientName}-${alert.headline}-${index}`} className={`alert-item level-${alert.level}`}>
                <span>{alert.level}</span>
                <strong>{alert.headline}</strong>
                <p>{alert.detail}</p>
              </article>
            ))}
          </div>
        </aside>
      </section>

      <section className="panel table-panel">
        <div className="panel-header compact">
          <div>
            <span className="panel-kicker">Patient overview</span>
            <h2>Ranked by operational risk</h2>
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Patient</th>
                <th>Risk</th>
                <th>Avg HR</th>
                <th>Avg steps</th>
                <th>Avg sleep</th>
                <th>Alerts</th>
                <th>Last check-in</th>
              </tr>
            </thead>
            <tbody>
              {data.patientSummaries.map((patient) => (
                <tr key={patient.patient_id}>
                  <td>
                    <strong>{patient.patient_name}</strong>
                    <span>{patient.patient_id}</span>
                  </td>
                  <td>
                    <span className={`risk-badge risk-${patient.risk_level}`}>{patient.risk_level}</span>
                  </td>
                  <td>{patient.avg_heart_rate.toFixed(1)}</td>
                  <td>{formatNumber(patient.avg_steps)}</td>
                  <td>{patient.avg_sleep_hours.toFixed(1)}h</td>
                  <td>{patient.alerts}</td>
                  <td>{patient.last_check_in}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export default App;
