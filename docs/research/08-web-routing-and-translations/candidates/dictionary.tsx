import { createContext, useContext } from 'react';
import { createRoot } from 'react-dom/client';
import { english, type Texts } from './dictionary-texts.ts';

const TextsContext = createContext<Texts>(english);

function App() {
  const texts = useContext(TextsContext);
  return <h1>{texts.login.title}</h1>;
}

createRoot(document.getElementById('root')!).render(
  <TextsContext.Provider value={english}>
    <App />
  </TextsContext.Provider>,
);
