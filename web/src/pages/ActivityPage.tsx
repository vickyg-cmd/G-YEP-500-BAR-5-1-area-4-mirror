import { PageHeader } from '../components/PageHeader.tsx';
import { useTexts } from '../translations/use-texts.ts';

// Sample screen: the server has no statistics route yet.
const RUNS_PER_DAY = [14, 22, 19, 30, 26, 10, 7];
const MOST_RUNS = Math.max(...RUNS_PER_DAY);
const FAILURES = [6, 2];
const MOST_FAILURES = Math.max(...FAILURES);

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
      <div className="card run-summary">
        <dl className="run-summary__facts">
          {[
            [page.runs, String(RUNS_PER_DAY.reduce((total, runs) => total + runs, 0))],
            [page.failureRate, '6 %'],
            [page.averageDuration, '1.4 s'],
          ].map(([label, value]) => (
            <div key={label} className="run-summary__fact">
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <section className="card panel">
        <h2>{page.runsPerDay}</h2>
        <ul className="bars">
          {RUNS_PER_DAY.map((runs, day) => (
            <li key={page.days[day]}>
              <span className="bars__count" aria-hidden="true">
                {runs}
              </span>
              <span
                className="bars__bar"
                style={{ height: `${(runs / MOST_RUNS) * 8}rem`, animationDelay: `${day * 70}ms` }}
              />
              <span>{page.days[day]}</span>
              <span className="visually-hidden">{page.runCount(runs)}</span>
            </li>
          ))}
        </ul>
      </section>
      <section className="card panel">
        <h2>{page.mostFailing}</h2>
        <ul className="failing">
          {FAILURES.map((failed, index) => (
            <li key={page.sampleNames[index]}>
              <span>{page.sampleNames[index]}</span>
              <span className="failing__meter" aria-hidden="true">
                <span style={{ width: `${(failed / MOST_FAILURES) * 100}%` }} />
              </span>
              <span className="badge badge--danger">{page.failedCount(failed)}</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
