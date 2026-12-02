import React from 'react'
import { Link } from 'react-router-dom'

const NotFoundPage = () => {
  return (
    <main className="max-w-xl mx-auto px-6 py-20 text-center">
      <div className="bg-white border-4 border-black rounded-3xl p-10 shadow-[8px_8px_0px_#000]">
        <h1 className="text-6xl font-black mb-3">404</h1>
        <p className="text-lg font-bold text-slate-700 mb-6">
          This story branch does not exist.
        </p>
        <Link
          to="/"
          className="inline-block px-6 py-3 bg-yellow-300 border-2 border-black rounded-xl font-black shadow-[4px_4px_0px_#000] hover:bg-yellow-400 transition"
        >
          Back to Home
        </Link>
      </div>
    </main>
  )
}

export default NotFoundPage
