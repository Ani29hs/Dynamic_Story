import React from 'react'
import { Link } from 'react-router-dom'

const NotFoundPage = () => {
  return (
    <main style={{ maxWidth: '580px', margin: '64px auto', padding: '0 20px', textAlign: 'center' }}>
      <div
        style={{
          background: '#ffffff',
          border: '3px solid #000000',
          borderRadius: '24px',
          padding: '44px 32px',
          boxShadow: '8px 8px 0px #000000',
        }}
      >
        <h1 style={{ fontFamily: 'var(--font-display, sans-serif)', fontSize: '56px', marginBottom: '12px' }}>404</h1>
        <p style={{ fontSize: '17px', fontWeight: 700, color: '#334155', marginBottom: '24px' }}>
          This story branch does not exist.
        </p>
        <Link
          to="/"
          style={{
            display: 'inline-block',
            padding: '12px 24px',
            background: '#ffd731',
            border: '2.5px solid #000000',
            borderRadius: '14px',
            fontWeight: 900,
            color: '#000000',
            textDecoration: 'none',
            boxShadow: '4px 4px 0px #000000',
          }}
        >
          Back to Home
        </Link>
      </div>
    </main>
  )
}

export default NotFoundPage
