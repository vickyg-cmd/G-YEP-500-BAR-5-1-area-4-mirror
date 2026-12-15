import { PageHeader } from '../components/PageHeader.tsx';
import { useTexts } from '../translations/use-texts.ts';

// Sample screen: the server cannot export or delete an account yet (issue #133).
export function MyDataPage() {
  const page = useTexts().myDataPage;
  return (
    <>
      <PageHeader title={page.title} description={page.description} />
      <section className="card panel">
        <h2>{page.stored}</h2>
        <dl className="stored">
          {page.items.map((item) => (
            <div key={item.what}>
              <dt>{item.what}</dt>
              <dd>{item.why}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="card panel sample-row">
        <div>
          <h2>{page.exportTitle}</h2>
          <p>{page.exportText}</p>
        </div>
        <button type="button" className="button button--secondary" aria-disabled="true">
          {page.download}
        </button>
      </section>
      <section className="card panel sample-row sample-row--danger">
        <div>
          <h2>{page.deleteTitle}</h2>
          <p>{page.deleteText}</p>
        </div>
        <button type="button" className="button button--danger" aria-disabled="true">
          {page.deleteButton}
        </button>
      </section>
    </>
  );
}
