import React, { useState, useEffect } from 'react';
import { getPortfolio, addPortfolio, removePortfolio, getFund } from '../api';

function Portfolio() {
  const [portfolio, setPortfolio] = useState([]);
  const [fundData, setFundData] = useState({});
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ fund_code: '', fund_name: '', shares: '', cost_price: '' });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadPortfolio();
  }, []);

  const loadPortfolio = async () => {
    try {
      const res = await getPortfolio();
      if (res.data.status === 'success') {
        setPortfolio(res.data.data);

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
      console.error('加载持仓失败', e);
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = async () => {
    if (!form.fund_code || !form.shares || !form.cost_price) {
      alert('请填写完整信息');
      return;
    }
    try {
      await addPortfolio({
        fund_code: form.fund_code,
        fund_name: form.fund_name,
        shares: parseFloat(form.shares),
        cost_price: parseFloat(form.cost_price)
      });
      setShowAdd(false);
      setForm({ fund_code: '', fund_name: '', shares: '', cost_price: '' });
      loadPortfolio();
    } catch (e) {
      alert('添加失败');
    }
  };

  const handleRemove = async (code) => {
    if (!confirm('确定删除该持仓？')) return;
    try {
      await removePortfolio(code);
      loadPortfolio();
    } catch (e) {
      alert('删除失败');
    }
  };

  // 计算汇总
  const totalCost = portfolio.reduce((sum, item) => sum + item.shares * item.cost_price, 0);
  const totalValue = portfolio.reduce((sum, item) => {
    const data = fundData[item.fund_code];
    if (data && data.estimated_value) {
      return sum + item.shares * data.estimated_value;
    }
    return sum + item.shares * item.cost_price;
  }, 0);
  const totalProfit = totalValue - totalCost;
  const totalProfitRate = totalCost > 0 ? (totalProfit / totalCost * 100) : 0;

  const getGrowthClass = (val) => {
    if (val > 0) return 'up';
    if (val < 0) return 'down';
    return 'flat';
  };

  return (
    <div>
      {/* 汇总统计 */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">总投入</div>
          <div className="stat-value">¥{totalCost.toFixed(2)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">当前市值</div>
          <div className="stat-value">¥{totalValue.toFixed(2)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">总收益</div>
          <div className={`stat-value ${getGrowthClass(totalProfit)}`}>
            {totalProfit > 0 ? '+' : ''}{totalProfit.toFixed(2)}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">收益率</div>
          <div className={`stat-value ${getGrowthClass(totalProfitRate)}`}>
            {totalProfitRate > 0 ? '+' : ''}{totalProfitRate.toFixed(2)}%
          </div>
        </div>
      </div>

      {/* 持仓列表 */}
      <div className="card">
        <div className="card-header">
          <h2>我的持仓</h2>
          <button className="btn btn-primary btn-sm" onClick={() => setShowAdd(true)}>+ 添加持仓</button>
        </div>

        {loading ? (
          <div className="loading">加载中...</div>
        ) : portfolio.length === 0 ? (
          <div className="empty">
            <div className="empty-icon">💰</div>
            <p>暂无持仓</p>
          </div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>基金名称</th>
                <th>代码</th>
                <th>持有份额</th>
                <th>成本价</th>
                <th>当前估值</th>
                <th>盈亏</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {portfolio.map((item) => {
                const data = fundData[item.fund_code] || {};
                const currentValue = data.estimated_value ? item.shares * data.estimated_value : item.shares * item.cost_price;
                const costValue = item.shares * item.cost_price;
                const profit = currentValue - costValue;
                const profitRate = costValue > 0 ? (profit / costValue * 100) : 0;

                return (
                  <tr key={item.fund_code}>
                    <td><strong>{item.fund_name || data.fund_name || '--'}</strong></td>
                    <td>{item.fund_code}</td>
                    <td>{item.shares.toFixed(2)}</td>
                    <td>{item.cost_price.toFixed(4)}</td>
                    <td>{data.estimated_value?.toFixed(4) || '--'}</td>
                    <td className={getGrowthClass(profit)}>
                      <div>{profit > 0 ? '+' : ''}{profit.toFixed(2)}</div>
                      <div style={{ fontSize: 12 }}>{profitRate > 0 ? '+' : ''}{profitRate.toFixed(2)}%</div>
                    </td>
                    <td>
                      <button className="btn btn-danger btn-sm" onClick={() => handleRemove(item.fund_code)}>
                        删除
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* 添加持仓弹窗 */}
      {showAdd && (
        <div className="modal-overlay" onClick={() => setShowAdd(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>添加持仓</h3>
            <div className="form-group">
              <label>基金代码</label>
              <input
                type="text"
                placeholder="如: 110011"
                value={form.fund_code}
                onChange={(e) => setForm({ ...form, fund_code: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>基金名称（可选）</label>
              <input
                type="text"
                placeholder="如: 易方达中小盘混合"
                value={form.fund_name}
                onChange={(e) => setForm({ ...form, fund_name: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>持有份额</label>
              <input
                type="number"
                placeholder="如: 1000"
                value={form.shares}
                onChange={(e) => setForm({ ...form, shares: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>成本价（每份）</label>
              <input
                type="number"
                step="0.0001"
                placeholder="如: 3.5000"
                value={form.cost_price}
                onChange={(e) => setForm({ ...form, cost_price: e.target.value })}
              />
            </div>
            <div className="modal-actions">
              <button className="btn btn-outline" onClick={() => setShowAdd(false)}>取消</button>
              <button className="btn btn-primary" onClick={handleAdd}>确认添加</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Portfolio;
