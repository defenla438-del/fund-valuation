import React, { useState, useEffect, useCallback } from 'react';
import { getFundList, searchFund, getFundHistory, addWatchlist } from '../api';
import FundDetail from './FundDetail';

function Home() {
  const [funds, setFunds] = useState([]);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [selectedFund, setSelectedFund] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadFunds = useCallback(async () => {
    try {
      const res = await getFundList();
      if (res.data.status === 'success') {
        setFunds(res.data.data);
      }
    } catch (e) {
      console.error('加载基金列表失败', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFunds();
    // 每60秒自动刷新
    const timer = setInterval(loadFunds, 60000);
    return () => clearInterval(timer);
  }, [loadFunds]);

  const handleSearch = async () => {
    if (!searchKeyword.trim()) {
      setSearchResults([]);
      return;
    }
    try {
      const res = await searchFund(searchKeyword);
      if (res.data.status === 'success') {
        setSearchResults(res.data.data);
      }
    } catch (e) {
      console.error('搜索失败', e);
    }
  };

  const handleSelectFund = async (fund) => {
    setSelectedFund(fund);
    setHistory([]);
    try {
      const code = fund.fund_code || fund.CODE;
      const res = await getFundHistory(code, 30);
      if (res.data.status === 'success') {
        setHistory(res.data.data);
      }
    } catch (e) {
      console.error('加载历史数据失败', e);
    }
  };

  const handleAddWatchlist = async (fund, e) => {
    e.stopPropagation();
    try {
      await addWatchlist({
        fund_code: fund.fund_code || fund.CODE,
        fund_name: fund.fund_name || fund.NAME
      });
      alert('已添加到自选');
    } catch (e) {
      alert('添加失败');
    }
  };

  const getGrowthClass = (val) => {
    if (val > 0) return 'up';
    if (val < 0) return 'down';
    return 'flat';
  };

  return (
    <div>
      {/* 搜索框 */}
      <div className="search-box">
        <input
          type="text"
          placeholder="搜索基金代码或名称..."
          value={searchKeyword}
          onChange={(e) => setSearchKeyword(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
        />
        <button className="btn btn-primary" onClick={handleSearch}>搜索</button>
      </div>

      {/* 搜索结果 */}
      {searchResults.length > 0 && (
        <div className="card">
          <div className="card-header">
            <h2>搜索结果</h2>
            <button className="btn btn-outline btn-sm" onClick={() => setSearchResults([])}>关闭</button>
          </div>
          <div className="search-results">
            {searchResults.map((fund, i) => (
              <div className="search-result-item" key={i} onClick={() => handleSelectFund(fund)}>
                <div>
                  <strong>{fund.fund_name || fund.NAME}</strong>
                  <span style={{ marginLeft: 8, color: '#6B7280' }}>{fund.fund_code || fund.CODE}</span>
                </div>
                <button className="btn btn-outline btn-sm" onClick={(e) => handleAddWatchlist(fund, e)}>+ 自选</button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 选中基金详情 */}
      {selectedFund && (
        <FundDetail
          fund={selectedFund}
          history={history}
          onClose={() => setSelectedFund(null)}
          onAddWatchlist={() => handleAddWatchlist(selectedFund, { stopPropagation: () => {} })}
        />
      )}

      {/* 热门基金列表 */}
      <div className="card">
        <div className="card-header">
          <h2>热门基金</h2>
          <button className="btn btn-outline btn-sm" onClick={loadFunds}>刷新</button>
        </div>

        {loading ? (
          <div className="loading">加载中...</div>
        ) : funds.length === 0 ? (
          <div className="empty">
            <div className="empty-icon">📊</div>
            <p>暂无数据</p>
          </div>
        ) : (
          <div className="fund-grid">
            {funds.map((fund) => (
              <div
                className="fund-card"
                key={fund.fund_code}
                onClick={() => handleSelectFund(fund)}
              >
                <div className="fund-name">{fund.fund_name}</div>
                <div className="fund-code">{fund.fund_code}</div>
                <div className={`fund-value ${getGrowthClass(fund.estimated_growth)}`}>
                  {fund.estimated_value?.toFixed(4)}
                </div>
                <div className={`fund-growth ${getGrowthClass(fund.estimated_growth)}`}>
                  {fund.estimated_growth > 0 ? '+' : ''}{fund.estimated_growth?.toFixed(2)}%
                </div>
                <div className="fund-time">估值时间: {fund.valuation_time}</div>
                <button
                  className="btn btn-outline btn-sm"
                  style={{ marginTop: 8 }}
                  onClick={(e) => handleAddWatchlist(fund, e)}
                >
                  + 自选
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default Home;
