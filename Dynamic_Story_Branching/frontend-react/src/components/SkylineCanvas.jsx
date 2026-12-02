import React, { useEffect, useMemo, useRef, useState } from 'react'

const DAY_MS = 86400000
const COLOR_STEPS = [
  [235, 237, 240],
  [199, 210, 254],
  [129, 140, 248],
  [79, 70, 229],
  [49, 46, 129],
]

const clamp01 = (v) => (v > 0 ? (v < 1 ? v : 1) : 0)
const lerp = (a, b, t) => a + (b - a) * t
const easeInOutCubic = (x) => {
  const t = clamp01(x)
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
}

const toKey = (ms) => new Date(ms).toISOString().slice(0, 10)

const dayMs = (v) => {
  if (typeof v === 'number') return Math.floor(v / DAY_MS) * DAY_MS
  if (typeof v === 'string') {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(v)
    if (m) return Date.UTC(+m[1], +m[2] - 1, +m[3])
  }
  return Math.floor(Date.now() / DAY_MS) * DAY_MS
}

function buildGrid(data, endDate) {
  const counts = new Map()
  for (const d of data) {
    counts.set(toKey(dayMs(d.date)), (counts.get(toKey(dayMs(d.date))) || 0) + (d.count | 0))
  }
  const end = dayMs(endDate)
  const total = 53 * 7
  const cells = []
  let maxCount = 0

  for (let i = 0; i < total; i++) {
    const ms = end - (total - 1 - i) * DAY_MS
    const key = toKey(ms)
    const c = counts.get(key) || 0
    if (c > maxCount) maxCount = c
    const level = c === 0 ? 0 : c === 1 ? 1 : c === 2 ? 2 : c === 3 ? 3 : 4
    cells.push({
      date: key,
      count: c,
      level,
      week: Math.floor(i / 7),
      day: i % 7,
    })
  }
  return { cells, weeks: 53, maxCount }
}

function computeStats(cells, todayKey) {
  let total = 0
  let busiest = { date: todayKey, count: 0 }
  let activeStreak = 0
  let cur = 0

  for (const c of cells) {
    total += c.count
    if (c.count > busiest.count) busiest = { date: c.date, count: c.count }
    if (c.count > 0) {
      cur++
    } else {
      cur = 0
    }
  }
  activeStreak = cur
  const todayCell = cells.find((c) => c.date === todayKey) || cells[cells.length - 1]
  return {
    total,
    today: todayCell ? todayCell.count : 0,
    busiest,
    activeStreak,
  }
}

function pointInQuad(polys, o, x, y) {
  let inside = false
  for (let i = 0, j = 3; i < 4; j = i++) {
    const xi = polys[o + i * 2]
    const yi = polys[o + i * 2 + 1]
    const xj = polys[o + j * 2]
    const yj = polys[o + j * 2 + 1]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) {
      inside = !inside
    }
  }
  return inside
}

function quadPath(ctx, polys, o) {
  ctx.moveTo(polys[o], polys[o + 1])
  ctx.lineTo(polys[o + 2], polys[o + 3])
  ctx.lineTo(polys[o + 4], polys[o + 5])
  ctx.lineTo(polys[o + 6], polys[o + 7])
  ctx.closePath()
}

const SkylineCanvas = ({ data, endDate }) => {
  const stageRef = useRef(null)
  const canvasRef = useRef(null)

  const [viewMode, setViewMode] = useState(
    () => localStorage.getItem('skyline_preferred_view') || '2d'
  )
  const [tooltip, setTooltip] = useState({ visible: false, text: '', x: 0, y: 0 })

  const grid = useMemo(() => buildGrid(data || [], endDate), [data, endDate])
  const stats = useMemo(() => computeStats(grid.cells, endDate), [grid.cells, endDate])

  const viewRef = useRef(viewMode)
  useEffect(() => {
    viewRef.current = viewMode
    try {
      localStorage.setItem('skyline_preferred_view', viewMode)
    } catch {
      // Ignore
    }
  }, [viewMode])

  useEffect(() => {
    const stage = stageRef.current
    const canvas = canvasRef.current
    if (!stage || !canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const cells = grid.cells
    const n = cells.length
    const weeks = grid.weeks
    const maxCount = Math.max(1, grid.maxCount)

    const wk = new Uint8Array(n)
    const dy = new Uint8Array(n)
    const lv = new Uint8Array(n)
    const hgt = new Float32Array(n)
    const zs = new Float32Array(n)
    const hover = new Float32Array(n)
    const polys = new Float32Array(n * 24)
    const faces = new Uint8Array(n)
    const depth = new Float32Array(n)
    const order = new Uint16Array(n)

    for (let i = 0; i < n; i++) {
      wk[i] = cells[i].week
      dy[i] = cells[i].day
      lv[i] = cells[i].level
      hgt[i] = cells[i].count > 0 ? 0.3 + (cells[i].count / maxCount) * 3.8 : 0.03
      order[i] = i
    }

    let W = 600
    let Hc = 210
    let activeIdx = -1
    let rafId = null
    let lastTime = performance.now()
    let t = viewRef.current === '3d' ? 1 : 0
    let yawGoal = 0
    let elevGoal = 0
    let yaw = 0
    let elev = 0
    let isDragging = false
    let dragStart = { x: 0, y: 0, yaw: 0, elev: 0 }

    const relayout = () => {
      const rect = stage.getBoundingClientRect()
      W = Math.max(320, rect.width)
      Hc = Math.max(180, rect.height)
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      canvas.width = Math.round(W * dpr)
      canvas.height = Math.round(Hc * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      draw()
    }

    const draw = () => {
      ctx.clearRect(0, 0, W, Hc)
      const targetT = viewRef.current === '3d' ? 1 : 0
      const e = easeInOutCubic(t)
      const YAW_3D = -0.35
      const ELEV_3D = 0.56
      const yw = YAW_3D * e + yaw * e
      const el = ELEV_3D * e + elev * e
      const cs = Math.cos(yw)
      const sn = Math.sin(yw)
      const se = Math.sin(el)
      const ce = Math.cos(el)
      const spanX = weeks * cs + 7 * sn
      const spanY = (weeks * sn + 7 * cs) * se
      const s = Math.min((W * 0.88) / Math.max(1, spanX), (Hc * 0.68) / Math.max(1, spanY))
      const cx = weeks / 2
      const cy = 3.5
      const ox = W * 0.5
      const oy = Hc * (0.5 + 0.08 * e)

      const px = (x, y) => ox + ((x - cx) * cs + (y - cy) * sn) * s
      const py = (x, y, z) => oy + (-(x - cx) * sn + (y - cy) * cs) * se * s - z * ce * s

      for (let i = 0; i < n; i++) {
        zs[i] = hgt[i] * e
        depth[i] = -(wk[i] + 0.5 - cx) * sn + (dy[i] + 0.5 - cy) * cs
      }

      const arr = Array.from(order)
      arr.sort((a, b) => depth[a] - depth[b])
      for (let i = 0; i < n; i++) order[i] = arr[i]

      const w = lerp(0.76, 0.8, e)
      const off = (1 - w) / 2
      const lift = 0.7 * e

      for (let k = 0; k < n; k++) {
        const i = order[k]
        const x0 = wk[i] + off
        const y0 = dy[i] + off
        const x1 = x0 + w
        const y1 = y0 + w
        const z = zs[i] + hover[i] * lift
        const o = i * 24

        polys[o] = px(x0, y0)
        polys[o + 1] = py(x0, y0, z)
        polys[o + 2] = px(x1, y0)
        polys[o + 3] = py(x1, y0, z)
        polys[o + 4] = px(x1, y1)
        polys[o + 5] = py(x1, y1, z)
        polys[o + 6] = px(x0, y1)
        polys[o + 7] = py(x0, y1, z)

        polys[o + 8] = px(x0, y1)
        polys[o + 9] = py(x0, y1, 0)
        polys[o + 10] = px(x1, y1)
        polys[o + 11] = py(x1, y1, 0)
        polys[o + 12] = polys[o + 4]
        polys[o + 13] = polys[o + 5]
        polys[o + 14] = polys[o + 6]
        polys[o + 15] = polys[o + 7]

        polys[o + 16] = px(x1, y0)
        polys[o + 17] = py(x1, y0, 0)
        polys[o + 18] = polys[o + 10]
        polys[o + 19] = polys[o + 11]
        polys[o + 20] = polys[o + 4]
        polys[o + 21] = polys[o + 5]
        polys[o + 22] = polys[o + 2]
        polys[o + 23] = polys[o + 3]

        const tall = z * ce * s
        let f = 0
        if (tall > 0.35 && w * cs * s > 0.35) f |= 1
        if (tall > 0.35 && w * sn * s > 0.35) f |= 2
        faces[i] = f

        const col = COLOR_STEPS[lv[i]]
        const hv = hover[i]
        const r = Math.round(lerp(col[0], 255, 0.25 * hv))
        const g = Math.round(lerp(col[1], 255, 0.25 * hv))
        const b = Math.round(lerp(col[2], 255, 0.25 * hv))

        if (f & 1) {
          ctx.beginPath()
          quadPath(ctx, polys, o + 8)
          ctx.fillStyle = `rgb(${Math.round(r * 0.82)},${Math.round(g * 0.82)},${Math.round(b * 0.82)})`
          ctx.fill()
        }
        if (f & 2) {
          ctx.beginPath()
          quadPath(ctx, polys, o + 16)
          ctx.fillStyle = `rgb(${Math.round(r * 0.65)},${Math.round(g * 0.65)},${Math.round(b * 0.65)})`
          ctx.fill()
        }

        ctx.beginPath()
        quadPath(ctx, polys, o)
        ctx.fillStyle = `rgb(${r},${g},${b})`
        ctx.fill()

        if (hv > 0.02) {
          ctx.strokeStyle = '#000'
          ctx.lineWidth = 2
          ctx.stroke()
        }
      }

      if (t !== targetT) {
        // Animation handled in tick
      }
    }

    const tick = (now) => {
      rafId = null
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000))
      lastTime = now
      let moving = false

      const targetT = viewRef.current === '3d' ? 1 : 0
      if (t !== targetT) {
        const step = (dt * 1000) / 800
        t = targetT > t ? Math.min(targetT, t + step) : Math.max(targetT, t - step)
        moving = true
      }

      const ko = 1 - Math.exp(-dt * 12)
      yaw += (yawGoal - yaw) * ko
      elev += (elevGoal - elev) * ko
      if (Math.abs(yawGoal - yaw) > 1e-4 || Math.abs(elevGoal - elev) > 1e-4) moving = true

      const kh = 1 - Math.exp(-dt * 16)
      for (let i = 0; i < n; i++) {
        const hg = i === activeIdx ? 1 : 0
        if (hover[i] !== hg) {
          hover[i] = Math.abs(hg - hover[i]) < 0.003 ? hg : hover[i] + (hg - hover[i]) * kh
          moving = true
        }
      }

      draw()
      if (moving) rafId = requestAnimationFrame(tick)
    }

    const kick = () => {
      if (rafId) return
      lastTime = performance.now()
      rafId = requestAnimationFrame(tick)
    }

    const onPointerDown = (e) => {
      if (viewRef.current !== '3d') return
      isDragging = true
      dragStart = { x: e.clientX, y: e.clientY, yaw: yawGoal, elev: elevGoal }
    }

    const onPointerMove = (e) => {
      if (isDragging) {
        const dx = e.clientX - dragStart.x
        const dy = e.clientY - dragStart.y
        yawGoal = Math.min(0.85, Math.max(-0.85, dragStart.yaw + dx * 0.006))
        elevGoal = Math.min(0.65, Math.max(-0.45, dragStart.elev + dy * 0.004))
        kick()
        return
      }

      const rect = canvas.getBoundingClientRect()
      const x = e.clientX - rect.left
      const y = e.clientY - rect.top
      if (x < 0 || y < 0 || x > rect.width || y > rect.height) {
        if (activeIdx !== -1) {
          activeIdx = -1
          setTooltip((prev) => ({ ...prev, visible: false }))
          kick()
        }
        return
      }

      let found = -1
      for (let k = n - 1; k >= 0; k--) {
        const i = order[k]
        const o = i * 24
        if (
          pointInQuad(polys, o, x, y) ||
          (faces[i] & 1 && pointInQuad(polys, o + 8, x, y)) ||
          (faces[i] & 2 && pointInQuad(polys, o + 16, x, y))
        ) {
          found = i
          break
        }
      }

      if (found !== activeIdx) {
        activeIdx = found
        if (found >= 0) {
          const cell = cells[found]
          const isToday = cell.date === endDate
          const label =
            cell.count > 0
              ? `${cell.count} stor${cell.count === 1 ? 'y' : 'ies'} read on ${cell.date}${isToday ? ' (Today)' : ''}`
              : `⚪ 0 stories read on ${cell.date}${isToday ? ' (Today)' : ''}`
          setTooltip({
            visible: true,
            text: label,
            x: Math.max(8, Math.min(rect.width - 210, x - 90)),
            y: Math.max(8, y - 40),
          })
        } else {
          setTooltip((prev) => ({ ...prev, visible: false }))
        }
        kick()
      }
    }

    const onPointerUp = () => {
      isDragging = false
    }

    const onDblClick = () => {
      yawGoal = 0
      elevGoal = 0
      kick()
    }

    relayout()
    kick()

    canvas.addEventListener('pointerdown', onPointerDown)
    canvas.addEventListener('dblclick', onDblClick)
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerUp)
    window.addEventListener('resize', relayout)

    return () => {
      if (rafId) cancelAnimationFrame(rafId)
      canvas.removeEventListener('pointerdown', onPointerDown)
      canvas.removeEventListener('dblclick', onDblClick)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
      window.removeEventListener('resize', relayout)
    }
  }, [grid, endDate, viewMode])

  return (
    <div className="bg-white border-4 border-black rounded-3xl p-6 shadow-[8px_8px_0px_#000]">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <span className="text-xs font-black uppercase tracking-wider text-indigo-700">
            ⚡ DAILY STORY READING & ACTIVITY SKYLINE
          </span>
          <h2 className="text-2xl font-black text-black mt-0.5">
            <span className="text-indigo-600">{stats.total}</span> Stor{stats.total === 1 ? 'y' : 'ies'} Read
          </h2>
        </div>

        <div className="flex items-center gap-1 bg-slate-100 border-2 border-black rounded-full p-1">
          <button
            type="button"
            onClick={() => setViewMode('2d')}
            className={`px-3.5 py-1 rounded-full text-xs font-black cursor-pointer ${
              viewMode === '2d' ? 'bg-black text-white' : 'text-slate-600'
            }`}
          >
            2D Grid
          </button>
          <button
            type="button"
            onClick={() => setViewMode('3d')}
            className={`px-3.5 py-1 rounded-full text-xs font-black cursor-pointer ${
              viewMode === '3d' ? 'bg-black text-white' : 'text-slate-600'
            }`}
          >
            3D Skyline
          </button>
        </div>
      </div>

      <div className="border-3 border-black rounded-2xl overflow-hidden bg-slate-50 shadow-[3px_3px_0px_#000]">
        <div ref={stageRef} className="relative w-full h-[210px] overflow-hidden">
          <canvas
            ref={canvasRef}
            className="w-full h-full block"
            style={{ cursor: viewMode === '3d' ? 'grab' : 'default' }}
          />
          {tooltip.visible && (
            <div
              className="pointer-events-none absolute z-20 bg-black text-white border-2 border-indigo-500 rounded-lg px-3 py-1.5 text-xs font-bold whitespace-nowrap shadow-lg"
              style={{ left: `${tooltip.x}px`, top: `${tooltip.y}px` }}
            >
              {tooltip.text}
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 border-t-3 border-black bg-white">
          <div>
            <div className="text-[11px] font-black uppercase text-slate-500">Stories Read Today</div>
            <div className="text-xl font-black text-indigo-600">{stats.today} today</div>
          </div>
          <div>
            <div className="text-[11px] font-black uppercase text-slate-500">Total Stories Read</div>
            <div className="text-xl font-black text-blue-600">{stats.total} total</div>
          </div>
          <div>
            <div className="text-[11px] font-black uppercase text-slate-500">Busiest Day</div>
            <div className="text-xl font-black text-emerald-600">{stats.busiest.count} stories</div>
          </div>
          <div>
            <div className="text-[11px] font-black uppercase text-slate-500">Active Streak</div>
            <div className="text-xl font-black text-amber-600">{stats.activeStreak} days 🔥</div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default SkylineCanvas
