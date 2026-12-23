import React from 'react';
import Home from './pages/Home.jsx';

function App() {
  return (
    <div className="app">
      <header className="app-header">
        <h1>Performance Test Dashboard</h1>
      </header>
      <main className="container">
        <Home />
      </main>
    </div>
  );
}

export default App;
