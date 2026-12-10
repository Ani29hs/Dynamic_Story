import React from 'react'
import { Link } from 'react-router-dom'

const HomePage = () => {
  return (
    <main className="max-w-4xl mx-auto px-6 py-16">
      <div className="bg-white border-4 border-black rounded-3xl p-8 md:p-12 shadow-[8px_8px_0px_#000]">
        <span className="inline-block bg-yellow-300 border-2 border-black rounded-full px-4 py-1 text-xs font-black uppercase tracking-wider mb-4">
          Phase 1 Scaffold
        </span>
        <h1 className="text-4xl md:text-5xl font-black text-black mb-4">
          Dynamic Story Engine — React
        </h1>
        <p className="text-slate-700 font-medium text-lg mb-8">
          React + Vite + Tailwind CSS + React Router shell is active. The existing vanilla frontend and Express backend remain untouched.
        </p>
        <div className="flex flex-wrap gap-4">
          <Link
            to="/status"
            className="px-6 py-3 bg-indigo-600 text-white font-bold border-2 border-black rounded-xl shadow-[4px_4px_0px_#000] hover:bg-indigo-700 transition"
          >
            Check Backend Connection
          </Link>
        </div>
      </div>
    </main>
  )
}

export default HomePage
