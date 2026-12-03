import { PageHeader } from '../components/PageHeader.tsx';
import { useTexts } from '../translations/use-texts.ts';

// Sample screen: the server has no statistics route yet.
const RUNS_PER_DAY = [14, 22, 19, 30, 26, 10, 7];
const MOST_RUNS = Math.max(...RUNS_PER_DAY);
const MOST_FAILING = [
  { name: 'Triage a bug assigned to me', failed: 6 },
  { name: 'Daily planning task', failed: 2 },
];

export function ActivityPage() {
  const texts = useTexts();
  const page = texts.activityPage;
  const period = (
    <div className="period">
      <label htmlFor="period">{page.period}</label>
      <select id="period" defaultValue="week">
        <option value="week">{page.lastSevenDays}</option>
      </select>
    </div>
  );
  return (
    <>
      <PageHeader title={page.title} description={page.description} actions={period} />
      <dl className="stats">
        {[
          [page.runs, String(RUNS_PER_DAY.reduce((total, runs) => total + runs, 0))],
          [page.failureRate, '6 %'],
          [page.averageDuration, '1.4 s'],
        ].map(([label, value]) => (
          <div key={label} className="card stat">
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <section className="card panel">
        <h2>{page.runsPerDay}</h2>
        <ul className="bars">
          {RUNS_PER_DAY.map((runs, day) => (
            <li key={page.days[day]}>
              <span className="bars__bar" style={{ height: `${(runs / MOST_RUNS) * 8}rem` }} />
              <span>{page.days[day]}</span>
              <span className="visually-hidden">{page.runCount(runs)}</span>
            </li>
          ))}
        </ul>
      </section>
      <section className="card panel">
        <h2>{page.mostFailing}</h2>
        <ul className="failing">
          {MOST_FAILING.map((workflow) => (
            <li key={workflow.name}>
              <span>{workflow.name}</span>
              <span className="badge badge--danger">{page.failedCount(workflow.failed)}</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
