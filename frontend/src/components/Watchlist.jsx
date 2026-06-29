import React, { useState, useEffect } from 'react';
import { getWatchlist, removeWatchlist, getFund } from '../api';
import FundDetail from './FundDetail';
import { getFundHistory } from '../api';

function Watchlist() {
  const [watchlist, setWatchlist] = useState([]);
  const [fundData, setFundData] = useState({});
  const [selectedFund, setSelectedFund] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadWatchlist();
    const timer = setInterval(loadWatchlist, 60000);
    return () => clearInterval(timer);
  }, []);

  const loadWatchlist = async () => {
    try {
      const res = await getWatchlist();
      if (res.data.status === 'success') {
        setWatchlist(res.data.data);

        // 加载每只基金的实时数据
        const dataMap = {};
        for (const item of res.data.data) {
          try {
            const fundRes = await getFund(item.fund_code);
            if (fundRes.data.status === 'success') {
              dataMap[item.fund_code] = fundRes.data;
            }
          } catch (e) {}
        }
        setFundData(dataMap);
      }
    } catch (e) {
      console.error('加载自选失败', e);
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = async (code, e) => {
    e.stopPropagation();
    if (!confirm('确定移除该基金？')) return;
    try {
      await removeWatchlist(code);
      loadWatchlist();
    } catch (e) {
      alert('移除失败');
    }
  };

  const handleSelectFund = async (fund) => {
    setSelectedFund(fund);
    try {
      const res = await getFundHistory(fund.fund_code, 30);
      if (res.data.status === 'success') {
        setHistory(res.data.data);
      }
    } catch (e) {}
  };

  const getGrowthClass = (val) => {
    if (val > 0) return 'up';
    if (val < 0) return 'down';
    return 'flat';
  };

  return (
    <div>
      {selectedFund && (
        <FundDetail
          fund={fundData[selectedFund.fund_code] || selectedFund}
          history={history}
          onClose={() => setSelectedFund(null)}
        />
      )}

      <div className="card">
        <div className="card-header">
          <h2>自选基金</h2>
          <button className="btn btn-outline btn-sm" onClick={loadWatchlist}>刷新</button>
        </div>

        {loading ? (
          <div className="loading">加载中...</div>
        ) : watchlist.length === 0 ? (
          <div className="empty">
            <div className="empty-icon">⭐</div>
            <p>暂无自选基金</p>
            <p style={{ fontSize: 13, marginTop: 8 }}>在首页搜索并添加感兴趣的基金</p>
          </div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>基金名称</th>
                <th>代码</th>
                <th>估值</th>
                <th>涨跌幅</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {watchlist.map((item) => {
                const data = fundData[item.fund_code] || {};
                return (
                  <tr key={item.fund_code} onClick={() => handleSelectFund(item)} style={{ cursor: 'pointer' }}>
                    <td><strong>{item.fund_name || data.fund_name || '--'}</strong></td>
                    <td>{item.fund_code}</td>
                    <td>{data.estimated_value?.toFixed(4) || '--'}</td>
                    <td className={getGrowthClass(data.estimated_growth)}>
                      {data.estimated_growth != null ? `${data.estimated_growth > 0 ? '+' : ''}${data.estimated_growth.toFixed(2)}%` : '--'}
                    </td>
                    <td>
                      <button className="btn btn-danger btn-sm" onClick={(e) => handleRemove(item.fund_code, e)}>
                        移除
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export default Watchlist;
