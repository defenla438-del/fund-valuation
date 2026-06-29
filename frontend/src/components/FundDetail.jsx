import React, { useState, useEffect, useRef, useCallback } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { getFundHoldings, getFundHistory, getFund } from '../api';

function FundDetail({ fund, history, onClose, onAddWatchlist }) {
  const [holdingsData, setHoldingsData] = useState({ holdings: [], sectors: [] });
  const [loadingHoldings, setLoadingHoldings] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  // 分时走势
  const [intradayData, setIntradayData] = useState([]);
  const [intradayNav, setIntradayNav] = useState(null);
  const timerRef = useRef(null);

  // 历史走势
  const [historyRange, setHistoryRange] = useState(1);
  const [historyData, setHistoryData] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  // 锁定 body 滚动，防止弹窗打开时背景页面滚动
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, []);

  // 加载持仓
  useEffect(() => {
    const loadHoldings = async () => {
      try {
        const res = await getFundHoldings(fund.fund_code);
        if (res.data.status === 'success') {
          setHoldingsData(res.data.data);
        }
      } catch (e) {
        console.error('加载持仓失败', e);
      } finally {
        setLoadingHoldings(false);
      }
    };
    loadHoldings();
  }, [fund.fund_code]);

  // 加载历史走势
  const loadHistory = useCallback(async (months) => {
    setLoadingHistory(true);
    try {
      const { startDate, endDate } = getDateRange(months);
      const res = await getFundHistory(fund.fund_code, 3650, startDate, endDate);
      if (res.data.status === 'success') {
        setHistoryData(res.data.data);
      }
    } catch (e) {
      console.error('加载历史数据失败', e);
    } finally {
      setLoadingHistory(false);
    }
  }, [fund.fund_code]);

  useEffect(() => {
    loadHistory(historyRange);
  }, [historyRange, loadHistory]);

  // 当日分时走势
  const isInTradingHours = () => {
    const now = new Date();
    const day = now.getDay();
    if (day === 0 || day === 6) return false;
    const h = now.getHours();
    const m = now.getMinutes();
    const t = h * 100 + m;
    return (t >= 930 && t <= 1130) || (t >= 1300 && t <= 1500);
  };

  const fetchIntraday = useCallback(async () => {
    try {
      const res = await getFund(fund.fund_code);
      if (res.data.status === 'success') {
        const now = new Date();
        const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
        const point = { time: timeStr, value: res.data.estimated_value, ts: now.getTime() };

        setIntradayData(prev => {
          const last = prev[prev.length - 1];
          if (last && last.time === timeStr) {
            return [...prev.slice(0, -1), point];
          }
          return [...prev, point];
        });

        if (!intradayNav) {
          setIntradayNav(res.data.net_value);
        }
      }
    } catch (e) {
      console.error('获取估值失败', e);
    }
  }, [fund.fund_code, intradayNav]);

  useEffect(() => {
    fetchIntraday();
    timerRef.current = setInterval(() => {
      if (isInTradingHours()) fetchIntraday();
    }, 30000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [fetchIntraday]);

  const getGrowthClass = (val) => {
    if (val > 0) return 'up';
    if (val < 0) return 'down';
    return 'flat';
  };

  const { holdings, sectors } = holdingsData;

  const histChartData = historyData.map(item => ({ date: item.date, value: item.net_value })).reverse();
  // 将时间映射到压缩后的时间轴（去掉11:30-13:00休盘时段）
  const timeToChartX = (timeStr) => {
    const [h, m] = timeStr.split(':').map(Number);
    const totalMinutes = h * 60 + m;
    // 9:30=570, 11:30=690, 13:00=780, 15:00=900
    if (totalMinutes <= 690) {
      // 9:30-11:30: 映射到 0-120
      return totalMinutes - 570;
    } else {
      // 13:00-15:00: 映射到 120-240
      return totalMinutes - 780 + 120;
    }
  };

  const intraChartData = intradayData.map(d => ({
    time: timeToChartX(d.time),
    timeLabel: d.time,
    value: d.value
  }));

  // 计算日期范围（日历月）
  const getDateRange = (months) => {
    const now = new Date();
    const end = now.toISOString().split('T')[0]; // YYYY-MM-DD
    const start = new Date(now);
    start.setMonth(start.getMonth() - months);
    // 如果目标日期不存在（如2月30日），会自动调整到月末
    return { startDate: start.toISOString().split('T')[0], endDate: end };
  };

  const RANGES = [
    { label: '1月', months: 1 },
    { label: '3月', months: 3 },
    { label: '6月', months: 6 },
    { label: '1年', months: 12 },
  ];

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal fund-detail-modal" onClick={(e) => e.stopPropagation()}>
        {/* 头部 */}
        <div className="fd-header">
          <div className="fd-title">
            <h3>{fund.fund_name}</h3>
            <span className="fd-code">{fund.fund_code}</span>
          </div>
          <button className="btn-close" onClick={onClose}>✕</button>
        </div>

        {/* 估值 */}
        <div className="fd-valuation">
          <div className={`fd-growth ${getGrowthClass(fund.estimated_growth)}`}>
            {fund.estimated_growth > 0 ? '+' : ''}{fund.estimated_growth?.toFixed(2)}%
          </div>
          <div className="fd-meta">
            <span>估值 {fund.estimated_value?.toFixed(4)}</span>
            <span>净值 {fund.net_value?.toFixed(4)}</span>
            <span>{fund.valuation_time}</span>
          </div>
        </div>

        {/* Tab 栏 */}
        <div className="fd-tabs">
          <button className={`fd-tab ${activeTab === 'overview' ? 'active' : ''}`} onClick={() => setActiveTab('overview')}>
            分时走势
          </button>
          <button className={`fd-tab ${activeTab === 'history' ? 'active' : ''}`} onClick={() => setActiveTab('history')}>
            业绩走势
          </button>
        </div>

        {/* ====== 分时走势 + 持仓 ====== */}
        {activeTab === 'overview' && (
          <div className="fd-panel">
            <div className="fd-panel-header">
              <span>当日估值走势</span>
              {isInTradingHours() && <span className="fd-live-dot">● 实时</span>}
            </div>
            {intraChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={240}>
                <LineChart data={intraChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#21262d" />
                  <XAxis
                    dataKey="time"
                    type="number"
                    domain={[0, 240]} // 9:30=0, 15:00=240（去掉休盘时段）
                    tick={{ fontSize: 10, fill: '#8b949e' }}
                    ticks={[0, 30, 60, 90, 120, 150, 180, 210, 240]}
                    tickFormatter={v => {
                      const map = {0:'09:30',30:'10:00',60:'10:30',90:'11:00',120:'11:30-13:00',150:'13:30',180:'14:00',210:'14:30',240:'15:00'};
                      return map[v] || '';
                    }}
                    interval={0}
                    allowDataOverflow={true}
                  />
                  <YAxis domain={['auto', 'auto']} tick={{ fontSize: 10, fill: '#8b949e' }} tickFormatter={v => v.toFixed(3)} />
                  {intradayNav && (
                    <ReferenceLine y={intradayNav} stroke="#8b949e" strokeDasharray="4 4"
                      label={{ value: '昨收', fill: '#8b949e', fontSize: 10, position: 'right' }} />
                  )}
                  <Tooltip
                    contentStyle={{ background: '#161b22', border: '1px solid #30363d', borderRadius: 8, color: '#e6edf3', fontSize: 12 }}
                    labelStyle={{ color: '#e6edf3' }}
                    labelFormatter={label => {
                      const item = intraChartData.find(d => d.time === label);
                      return item ? item.timeLabel : '';
                    }}
                    formatter={val => [val?.toFixed(4), '估值']}
                  />
                  <Line type="monotone" dataKey="value" stroke="#4F46E5" dot={false} strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="fd-chart-empty">
                {isInTradingHours() ? '正在获取分时数据...' : '当前非交易时段，分时数据将在开盘后更新'}
              </div>
            )}

            {/* 上季度持仓 */}
            <div className="fd-panel-section" style={{ borderTop: '1px solid #21262d', marginTop: 8, paddingTop: 16 }}>
              <div className="fd-panel-subtitle">上季度重仓股</div>
              {loadingHoldings ? (
                <div className="loading">加载中...</div>
              ) : holdings.length === 0 ? (
                <div className="empty" style={{ padding: 30 }}>暂无持仓数据</div>
              ) : (
                <div className="fd-holdings-table">
                  <div className="fd-holdings-header">
                    <span className="col-name">股票名称</span>
                    <span className="col-change">涨幅</span>
                    <span className="col-pct">持仓占比</span>
                  </div>
                  {holdings.map((item, i) => (
                    <div className="fd-holdings-row" key={i}>
                      <div className="col-name">
                        <div className="stock-name">{item.stock_name}</div>
                        <div className="stock-code">{item.stock_code}</div>
                      </div>
                      <span className={`col-change ${getGrowthClass(item.change)}`}>
                        {item.change != null ? `${item.change > 0 ? '+' : ''}${item.change.toFixed(2)}%` : '--'}
                      </span>
                      <span className="col-pct">{item.percent}%</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 行业分布 */}
            <div className="fd-panel-section" style={{ borderTop: '1px solid #21262d', marginTop: 8, paddingTop: 16 }}>
              <div className="fd-panel-subtitle">行业分布</div>
              {loadingHoldings ? (
                <div className="loading">加载中...</div>
              ) : sectors.length === 0 ? (
                <div className="empty" style={{ padding: 30 }}>暂无行业数据</div>
              ) : (
                <div className="fd-sectors-list">
                  {sectors.map((item, i) => (
                    <div className="fd-sector-row" key={i}>
                      <div className="sector-info">
                        <span className="sector-name">{item.name}</span>
                        <span className="sector-pct">{item.percent}%</span>
                      </div>
                      <div className="sector-bar-bg">
                        <div className="sector-bar" style={{ width: `${(item.percent / sectors[0].percent) * 100}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ====== 历史净值走势 ====== */}
        {activeTab === 'history' && (
          <div className="fd-panel">
            <div className="fd-panel-header">
              <span>历史净值走势</span>
              <div className="fd-range-btns">
                {RANGES.map(r => (
                  <button key={r.months} className={`fd-range-btn ${historyRange === r.months ? 'active' : ''}`}
                    onClick={() => setHistoryRange(r.months)}>
                    {r.label}
                  </button>
                ))}
              </div>
            </div>
            {loadingHistory ? (
              <div className="loading">加载中...</div>
            ) : histChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={260}>
                <LineChart data={histChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#21262d" />
                  <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#8b949e' }}
                    tickFormatter={val => val.slice(5)} interval="preserveStartEnd" />
                  <YAxis domain={['auto', 'auto']} tick={{ fontSize: 10, fill: '#8b949e' }} />
                  <Tooltip
                    contentStyle={{ background: '#161b22', border: '1px solid #30363d', borderRadius: 8, color: '#e6edf3', fontSize: 12 }}
                    labelStyle={{ color: '#e6edf3' }}
                    formatter={val => [val?.toFixed(4), '净值']}
                  />
                  <Line type="monotone" dataKey="value" stroke="#818CF8" dot={false} strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="empty" style={{ padding: 40 }}>暂无走势数据</div>
            )}

            {/* 近一个月净值列表 */}
            {!loadingHistory && historyData.length > 0 && (
              <div className="fd-nav-list">
                <div className="fd-nav-header">每日净值</div>
                <div className="fd-nav-table">
                  <div className="fd-nav-row fd-nav-title">
                    <span>日期</span>
                    <span>历史净值</span>
                    <span>日增长率</span>
                  </div>
                  {historyData.slice(0, 22).map((item, idx) => (
                    <div key={idx} className="fd-nav-row">
                      <span>{item.date?.slice(5)}</span>
                      <span>{item.net_value?.toFixed(4)}</span>
                      <span className={parseFloat(item.growth_rate) >= 0 ? 'up' : 'down'}>
                        {item.growth_rate ? `${item.growth_rate}%` : '-'}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="fd-nav-more">
                  <a href={`https://fundf10.eastmoney.com/jjjz_${fund.fund_code}.html`}
                     target="_blank" rel="noopener noreferrer">
                    查看该基金历史净值 →
                  </a>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 底部按钮 */}
        <div className="fd-actions">
          <button className="btn btn-primary" onClick={onAddWatchlist}>+ 添加自选</button>
        </div>
      </div>
    </div>
  );
}

export default FundDetail;
