import { useTexts } from '../translations/use-texts.ts';

export function PageTitle({ title }: { title: string }) {
  const texts = useTexts();
  return (
    <>
      <title>{`${title} · ${texts.application.name}`}</title>
      <h1>{title}</h1>
    </>
  );
}
