import React, { useEffect, useState } from 'react'
import axios from 'axios'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

const StatusPage = () => {
  const [health, setHealth] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false

    const checkHealth = async () => {
      try {
        setLoading(true)
        setError('')
        const res = await axios.get(`${API_URL}/health`)
        if (!cancelled) {
          setHealth(res.data)
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Failed to reach backend API')
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    checkHealth()

    return () => {
      cancelled = true
    }
  }, [])

  return (
    <main className="max-w-2xl mx-auto px-6 py-14">
      <div className="bg-white border-4 border-black rounded-2xl p-8 shadow-[6px_6px_0px_#000]">
        <h1 className="text-2xl font-black mb-4">Backend Connectivity Check</h1>
        <p className="text-sm text-slate-600 mb-6">
          Target API: <code className="bg-slate-100 px-2 py-1 rounded border">{API_URL}/health</code>
        </p>

        {loading && (
          <div className="p-4 bg-yellow-100 border-2 border-black rounded-xl font-bold">
            Checking backend status...
          </div>
        )}

        {!loading && error && (
          <div className="p-4 bg-red-100 border-2 border-black rounded-xl font-bold text-red-800">
            Error: {error}
          </div>
        )}

        {!loading && !error && health && (
          <div className="p-4 bg-emerald-100 border-2 border-black rounded-xl space-y-2">
            <p className="font-black text-emerald-900">Status: {health.status}</p>
            <p className="text-sm font-semibold text-emerald-800">Database: {health.database}</p>
            <p className="text-xs text-emerald-700">Timestamp: {health.timestamp}</p>
          </div>
        )}
      </div>
    </main>
  )
}

export default StatusPage
