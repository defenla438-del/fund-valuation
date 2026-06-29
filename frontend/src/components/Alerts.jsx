import React, { useState, useEffect } from 'react';
import { getAlerts, addAlert, deleteAlert } from '../api';

function Alerts() {
  const [alerts, setAlerts] = useState([]);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ fund_code: '', fund_name: '', alert_type: 'up', threshold: 2 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAlerts();
  }, []);

  const loadAlerts = async () => {
    try {
      const res = await getAlerts();
      if (res.data.status === 'success') {
        setAlerts(res.data.data);
      }
    } catch (e) {
      console.error('加载提醒失败', e);
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = async () => {
    if (!form.fund_code || !form.threshold) {
      alert('请填写完整信息');
      return;
    }
    try {
      await addAlert(form);
      setShowAdd(false);
      setForm({ fund_code: '', fund_name: '', alert_type: 'up', threshold: 2 });
      loadAlerts();
    } catch (e) {
      alert('添加失败');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('确定删除该提醒？')) return;
    try {
      await deleteAlert(id);
      loadAlerts();
    } catch (e) {
      alert('删除失败');
    }
  };

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <h2>涨跌提醒</h2>
          <button className="btn btn-primary btn-sm" onClick={() => setShowAdd(true)}>+ 添加提醒</button>
        </div>

        {loading ? (
          <div className="loading">加载中...</div>
        ) : alerts.length === 0 ? (
          <div className="empty">
            <div className="empty-icon">🔔</div>
            <p>暂无涨跌提醒</p>
            <p style={{ fontSize: 13, marginTop: 8 }}>添加提醒，当基金涨跌超过阈值时通知你</p>
          </div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>基金名称</th>
                <th>代码</th>
                <th>提醒类型</th>
                <th>阈值</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {alerts.map((item) => (
                <tr key={item.id}>
                  <td><strong>{item.fund_name || '--'}</strong></td>
                  <td>{item.fund_code}</td>
                  <td>
                    <span style={{
                      padding: '4px 10px',
                      borderRadius: 4,
                      background: item.alert_type === 'up' ? '#FEE2E2' : '#D1FAE5',
                      color: item.alert_type === 'up' ? '#EF4444' : '#10B981',
                      fontSize: 13,
                      fontWeight: 500
                    }}>
                      {item.alert_type === 'up' ? '📈 涨幅提醒' : '📉 跌幅提醒'}
                    </span>
                  </td>
                  <td>{item.threshold}%</td>
                  <td>
                    <button className="btn btn-danger btn-sm" onClick={() => handleDelete(item.id)}>
                      删除
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* 添加提醒弹窗 */}
      {showAdd && (
        <div className="modal-overlay" onClick={() => setShowAdd(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>添加涨跌提醒</h3>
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
              <label>提醒类型</label>
              <select value={form.alert_type} onChange={(e) => setForm({ ...form, alert_type: e.target.value })}>
                <option value="up">📈 涨幅超过</option>
                <option value="down">📉 跌幅超过</option>
              </select>
            </div>
            <div className="form-group">
              <label>阈值 (%)</label>
              <input
                type="number"
                step="0.1"
                placeholder="如: 2"
                value={form.threshold}
                onChange={(e) => setForm({ ...form, threshold: parseFloat(e.target.value) || 0 })}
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

export default Alerts;
