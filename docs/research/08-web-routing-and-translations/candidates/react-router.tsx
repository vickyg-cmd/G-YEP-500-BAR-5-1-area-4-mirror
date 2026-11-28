import { createRoot } from 'react-dom/client';
import { BrowserRouter, Link, Route, Routes } from 'react-router';

function App() {
  return (
    <BrowserRouter>
      <nav>
        <Link to="/login">Log in</Link>
        <Link to="/register">Register</Link>
        <Link to="/workflows">Workflows</Link>
      </nav>
      <Routes>
        <Route path="/login" element={<h1>Log in</h1>} />
        <Route path="/register" element={<h1>Register</h1>} />
        <Route path="/workflows" element={<h1>Workflows</h1>} />
      </Routes>
    </BrowserRouter>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
