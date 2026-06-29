import axios from 'axios';

const API_BASE = '/api';

// 基金数据
export const getFund = (code) => axios.get(`${API_BASE}/fund/${code}`);
export const getFundList = () => axios.get(`${API_BASE}/fund/list`);
export const searchFund = (keyword) => axios.get(`${API_BASE}/fund/search`, { params: { keyword } });
export const getFundHistory = (code, days = 30, startDate = '', endDate = '') => axios.get(`${API_BASE}/fund/history/${code}`, { params: { days, startDate, endDate } });
export const getFundHoldings = (code) => axios.get(`${API_BASE}/fund/holdings/${code}`);

// 自选基金
export const getWatchlist = () => axios.get(`${API_BASE}/watchlist`);
export const addWatchlist = (fund) => axios.post(`${API_BASE}/watchlist`, fund);
export const removeWatchlist = (code) => axios.delete(`${API_BASE}/watchlist/${code}`);

// 持仓
export const getPortfolio = () => axios.get(`${API_BASE}/portfolio`);
export const addPortfolio = (data) => axios.post(`${API_BASE}/portfolio`, data);
export const updatePortfolio = (code, data) => axios.put(`${API_BASE}/portfolio/${code}`, data);
export const removePortfolio = (code) => axios.delete(`${API_BASE}/portfolio/${code}`);

// 涨跌提醒
export const getAlerts = () => axios.get(`${API_BASE}/alerts`);
export const addAlert = (data) => axios.post(`${API_BASE}/alerts`, data);
export const deleteAlert = (id) => axios.delete(`${API_BASE}/alerts/${id}`);
