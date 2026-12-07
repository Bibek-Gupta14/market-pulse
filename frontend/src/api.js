import axios from 'axios'

const API_BASE_URL = 'http://localhost:8000'

export const api = axios.create({ baseURL: API_BASE_URL })

export const fetchCandles = async () => {
  const { data } = await api.get('/api/30min-data')
  return data
}

export const fetchTrades = async () => {
  const { data } = await api.get('/api/trades')
  return data
}

export const fetchPnl = async () => {
  const { data } = await api.get('/api/pnl')
  return data
}

export const fetchInsights = async () => {
  const { data } = await api.get('/api/insights')
  return data
}
