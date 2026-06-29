import React, { useState } from 'react';
import Home from './components/Home';
import Watchlist from './components/Watchlist';
import Portfolio from './components/Portfolio';
import Alerts from './components/Alerts';

function App() {
  const [page, setPage] = useState('home');

  const renderPage = () => {
    switch (page) {
      case 'watchlist': return <Watchlist />;
      case 'portfolio': return <Portfolio />;
      case 'alerts': return <Alerts />;
      default: return <Home />;
    }
  };

  return (
    <div className="app">
      <nav className="navbar">
        <h1>📈 我不是鸡肾</h1>
        <div className="nav-links">
          <a href="#" className={page === 'home' ? 'active' : ''} onClick={() => setPage('home')}>首页</a>
          <a href="#" className={page === 'watchlist' ? 'active' : ''} onClick={() => setPage('watchlist')}>自选</a>
          <a href="#" className={page === 'portfolio' ? 'active' : ''} onClick={() => setPage('portfolio')}>持仓</a>
          <a href="#" className={page === 'alerts' ? 'active' : ''} onClick={() => setPage('alerts')}>提醒</a>
        </div>
      </nav>
      {renderPage()}
    </div>
  );
}

export default App;
