import React, { createContext, useContext, useState } from 'react'

export const ToastContext = createContext(null)

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const showToast = (title, message, icon = '🎉', duration = 4500) => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
    setToasts((prev) => [...prev, { id, title, message, icon }])

    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, duration)
  }

  const removeToast = (id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="fixed top-6 right-6 z-50 flex flex-col gap-3 pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className="pointer-events-auto bg-white border-3 border-black rounded-2xl px-5 py-3.5 shadow-[6px_6px_0px_#000] flex items-center gap-3.5 min-w-[300px] max-w-[420px]"
          >
            <div className="text-xl bg-yellow-300 border-2 border-black rounded-full w-10 h-10 flex items-center justify-center shrink-0">
              {toast.icon}
            </div>
            <div className="flex-1">
              <div className="font-black text-xs uppercase text-black">{toast.title}</div>
              <div className="font-semibold text-sm text-slate-700 leading-snug">{toast.message}</div>
            </div>
            <button
              type="button"
              onClick={() => removeToast(toast.id)}
              className="text-xl font-black text-black hover:text-red-600 cursor-pointer px-1"
              aria-label="Close notification"
            >
              &times;
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  return useContext(ToastContext)
}
