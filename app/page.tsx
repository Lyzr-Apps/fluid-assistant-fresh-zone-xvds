'use client'

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import {
  Send,
  X,
  Check,
  Cloud,
  Sun,
  CloudRain,
  Wind,
  Droplets,
  Newspaper,
  BarChart3,
  ListChecks,
  Clock,
  Code2,
  Quote,
  LayoutGrid,
  FileText,
  Image,
  ChevronDown,
  ChevronUp,
  Loader2,
  Sparkles,
  Globe,
  Bot,
  User,
  AlertCircle,
  Minus,
} from 'lucide-react'

// ---------------------------------------------------------------------------
// ErrorBoundary
// ---------------------------------------------------------------------------
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------
const MANAGER_AGENT_ID = '69a0cfef7b33d6da9e7b4aad'

const AGENTS = [
  { id: '69a0cfef7b33d6da9e7b4aad', name: 'Nebula Core Orchestrator', role: 'Primary manager' },
  { id: '69a0cfc7c60d82b8927ff136', name: 'Intent & Conversation', role: 'Understands intent' },
  { id: '69a0cfdbd11bf64d49c05412', name: 'UI Blueprint', role: 'Generates UI panels' },
  { id: '69a0cfc772b5c63767f119e1', name: 'Web Research', role: 'Web search & data' },
]

const SAMPLE_MESSAGES: ChatMessage[] = [
  { id: 's1', role: 'user', content: 'What is the weather like in San Francisco?' },
  {
    id: 's2',
    role: 'nebula',
    content:
      'The atmospheric currents whisper their secrets to me across the digital ether. I have gazed upon the meteorological patterns of your realm and gathered them for you, traveler.',
  },
  { id: 's3', role: 'user', content: 'Show me the latest tech news' },
  {
    id: 's4',
    role: 'nebula',
    content:
      'I have scanned the streams of human knowledge and curated the most significant technological developments for your contemplation.',
  },
]

const SAMPLE_PANELS: PanelData[] = [
  {
    id: 'sample-weather',
    blueprint: {
      component_type: 'weather_card',
      title: 'Current Weather -- San Francisco',
      data: JSON.stringify({
        temperature: '65F',
        conditions: 'Partly Cloudy',
        humidity: '62%',
        wind: '12 mph W',
        forecast: [
          { day: 'Tomorrow', high: '68F', low: '55F', icon: 'cloud_sun' },
          { day: 'Wednesday', high: '70F', low: '56F', icon: 'sun' },
        ],
      }),
      layout: 'compact',
      animation: 'scale_fade',
    },
    position: { x: 25, y: 30 },
    visible: true,
    dismissing: false,
  },
  {
    id: 'sample-stats',
    blueprint: {
      component_type: 'stats_grid',
      title: 'System Metrics',
      data: JSON.stringify({
        stats: [
          { label: 'Uptime', value: '99.97%', trend: 'up' },
          { label: 'Latency', value: '42ms', trend: 'down' },
          { label: 'Requests', value: '1.2M', trend: 'up' },
          { label: 'Errors', value: '0.03%', trend: 'down' },
        ],
      }),
      layout: 'compact',
      animation: 'slide_up',
    },
    position: { x: 25, y: 68 },
    visible: true,
    dismissing: false,
  },
]

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
interface ChatMessage {
  id: string
  role: 'user' | 'nebula'
  content: string
}

interface Blueprint {
  component_type: string
  title: string
  data: string
  layout: string
  animation: string
}

interface PanelData {
  id: string
  blueprint: Blueprint
  position: { x: number; y: number }
  visible: boolean
  dismissing: boolean
}

// ---------------------------------------------------------------------------
// Markdown renderer
// ---------------------------------------------------------------------------
function formatInline(text: string): React.ReactNode {
  const boldParts = text.split(/\*\*(.*?)\*\*/g)
  if (boldParts.length === 1) {
    const codeParts = text.split(/`([^`]+)`/g)
    if (codeParts.length === 1) return text
    return codeParts.map((part, i) =>
      i % 2 === 1 ? (
        <code key={i} className="px-1.5 py-0.5 rounded text-xs font-mono" style={{ background: 'rgba(0,255,255,0.1)', color: 'hsl(180,100%,70%)' }}>
          {part}
        </code>
      ) : (
        <React.Fragment key={i}>{part}</React.Fragment>
      )
    )
  }
  return boldParts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold" style={{ color: 'hsl(180,100%,80%)' }}>
        {part}
      </strong>
    ) : (
      <React.Fragment key={i}>{part}</React.Fragment>
    )
  )
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-1.5">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return (
            <h4 key={i} className="font-semibold text-sm mt-2 mb-1" style={{ color: 'hsl(180,100%,80%)' }}>
              {line.slice(4)}
            </h4>
          )
        if (line.startsWith('## '))
          return (
            <h3 key={i} className="font-semibold text-base mt-2 mb-1" style={{ color: 'hsl(180,100%,80%)' }}>
              {line.slice(3)}
            </h3>
          )
        if (line.startsWith('# '))
          return (
            <h2 key={i} className="font-bold text-lg mt-3 mb-2" style={{ color: 'hsl(180,100%,85%)' }}>
              {line.slice(2)}
            </h2>
          )
        if (line.startsWith('- ') || line.startsWith('* '))
          return (
            <li key={i} className="ml-4 list-disc text-sm opacity-90">
              {formatInline(line.slice(2))}
            </li>
          )
        if (/^\d+\.\s/.test(line))
          return (
            <li key={i} className="ml-4 list-decimal text-sm opacity-90">
              {formatInline(line.replace(/^\d+\.\s/, ''))}
            </li>
          )
        if (!line.trim()) return <div key={i} className="h-1" />
        return (
          <p key={i} className="text-sm opacity-90 leading-relaxed">
            {formatInline(line)}
          </p>
        )
      })}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Safe JSON parse helper
// ---------------------------------------------------------------------------
function safeParse(data: string): any {
  if (!data) return {}
  try {
    return JSON.parse(data)
  } catch {
    return { raw: data }
  }
}

// ---------------------------------------------------------------------------
// Particle Background
// ---------------------------------------------------------------------------
function ParticleField() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const animRef = useRef<number>(0)
  const particlesRef = useRef<Array<{ x: number; y: number; vx: number; vy: number; size: number; alpha: number; hue: number }>>([])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const resize = () => {
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight
    }
    resize()
    window.addEventListener('resize', resize)

    const count = 55
    particlesRef.current = Array.from({ length: count }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 0.3,
      vy: (Math.random() - 0.5) * 0.3,
      size: Math.random() * 2 + 0.5,
      alpha: Math.random() * 0.35 + 0.08,
      hue: Math.random() > 0.5 ? 180 : 300,
    }))

    const animate = () => {
      if (!ctx || !canvas) return
      ctx.clearRect(0, 0, canvas.width, canvas.height)

      for (const p of particlesRef.current) {
        p.x += p.vx
        p.y += p.vy
        if (p.x < 0) p.x = canvas.width
        if (p.x > canvas.width) p.x = 0
        if (p.y < 0) p.y = canvas.height
        if (p.y > canvas.height) p.y = 0

        ctx.beginPath()
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2)
        ctx.fillStyle = `hsla(${p.hue}, 100%, 70%, ${p.alpha})`
        ctx.fill()
      }

      for (let i = 0; i < particlesRef.current.length; i++) {
        for (let j = i + 1; j < particlesRef.current.length; j++) {
          const a = particlesRef.current[i]
          const b = particlesRef.current[j]
          const dx = a.x - b.x
          const dy = a.y - b.y
          const dist = Math.sqrt(dx * dx + dy * dy)
          if (dist < 110) {
            ctx.beginPath()
            ctx.moveTo(a.x, a.y)
            ctx.lineTo(b.x, b.y)
            ctx.strokeStyle = `hsla(180, 100%, 60%, ${0.05 * (1 - dist / 110)})`
            ctx.lineWidth = 0.5
            ctx.stroke()
          }
        }
      }

      animRef.current = requestAnimationFrame(animate)
    }
    animate()

    return () => {
      window.removeEventListener('resize', resize)
      cancelAnimationFrame(animRef.current)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none"
      style={{ zIndex: 1 }}
    />
  )
}

// ---------------------------------------------------------------------------
// Luminous Orb
// ---------------------------------------------------------------------------
function LuminousOrb({ onClick, isLoading }: { onClick: () => void; isLoading: boolean }) {
  const orbRef = useRef<HTMLDivElement>(null)
  const posRef = useRef({ x: 0, y: 0 })
  const velRef = useRef({ vx: 0.4, vy: 0.3 })
  const animRef = useRef<number>(0)
  const [hovered, setHovered] = useState(false)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    posRef.current = {
      x: window.innerWidth / 2 - 35,
      y: window.innerHeight / 2 - 35,
    }

    const drift = () => {
      const pos = posRef.current
      const vel = velRef.current
      pos.x += vel.vx
      pos.y += vel.vy

      if (pos.x < 40 || pos.x > window.innerWidth - 110) vel.vx *= -1
      if (pos.y < 40 || pos.y > window.innerHeight - 110) vel.vy *= -1

      vel.vx += (Math.random() - 0.5) * 0.02
      vel.vy += (Math.random() - 0.5) * 0.02
      vel.vx = Math.max(-0.8, Math.min(0.8, vel.vx))
      vel.vy = Math.max(-0.8, Math.min(0.8, vel.vy))

      if (orbRef.current) {
        orbRef.current.style.transform = `translate(${pos.x}px, ${pos.y}px)`
      }

      animRef.current = requestAnimationFrame(drift)
    }
    drift()

    return () => cancelAnimationFrame(animRef.current)
  }, [])

  if (!mounted) return null

  return (
    <div
      ref={orbRef}
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="fixed cursor-pointer"
      style={{
        zIndex: 10,
        width: 70,
        height: 70,
        willChange: 'transform',
      }}
    >
      <div
        className="absolute inset-0 rounded-full"
        style={{
          background: isLoading
            ? 'radial-gradient(circle, hsla(300,100%,60%,0.3) 0%, transparent 70%)'
            : 'radial-gradient(circle, hsla(180,100%,60%,0.25) 0%, transparent 70%)',
          transform: hovered ? 'scale(2.5)' : 'scale(1.8)',
          transition: 'transform 0.6s ease-out, background 0.4s ease',
          animation: 'nebula-pulse-glow 3s ease-in-out infinite',
        }}
      />
      <div
        className="absolute inset-0 rounded-full"
        style={{
          background: isLoading
            ? 'radial-gradient(circle, hsla(300,80%,65%,0.5) 0%, hsla(180,100%,50%,0.1) 60%, transparent 80%)'
            : 'radial-gradient(circle, hsla(180,100%,70%,0.5) 0%, hsla(300,80%,60%,0.15) 60%, transparent 80%)',
          transform: hovered ? 'scale(1.6)' : 'scale(1.3)',
          transition: 'transform 0.4s ease-out',
        }}
      />
      <div
        className="absolute rounded-full"
        style={{
          top: 10,
          left: 10,
          width: 50,
          height: 50,
          background: isLoading
            ? 'radial-gradient(circle at 35% 35%, hsl(300,100%,80%), hsl(180,100%,50%), hsl(260,80%,40%))'
            : 'radial-gradient(circle at 35% 35%, hsl(180,100%,85%), hsl(180,100%,55%), hsl(260,60%,45%))',
          boxShadow: hovered
            ? '0 0 40px hsla(180,100%,60%,0.6), 0 0 80px hsla(300,80%,50%,0.3), inset 0 0 15px hsla(180,100%,90%,0.4)'
            : '0 0 20px hsla(180,100%,60%,0.4), 0 0 40px hsla(300,80%,50%,0.15), inset 0 0 10px hsla(180,100%,90%,0.3)',
          transition: 'box-shadow 0.4s ease-out, transform 0.3s ease-out, background 0.4s ease',
          transform: hovered ? 'scale(1.15)' : 'scale(1)',
          animation: isLoading ? 'nebula-spin-slow 2s linear infinite' : undefined,
        }}
      />
      {hovered && (
        <div
          className="absolute rounded-full"
          style={{
            top: -10,
            left: -10,
            width: 90,
            height: 90,
            border: '1px solid hsla(180,100%,60%,0.3)',
            animation: 'nebula-ripple-expand 1.2s ease-out infinite',
          }}
        />
      )}
      {isLoading && (
        <div
          className="absolute rounded-full"
          style={{
            top: 2,
            left: 2,
            width: 66,
            height: 66,
            border: '2px solid transparent',
            borderTopColor: 'hsl(180,100%,60%)',
            borderRightColor: 'hsl(300,80%,60%)',
            animation: 'nebula-spin-slow 1s linear infinite',
          }}
        />
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Dynamic Panel Renderers
// ---------------------------------------------------------------------------
function InfoCardPanel({ data }: { data: any }) {
  return (
    <div className="space-y-3">
      {data?.icon && (
        <div className="flex items-center gap-2 text-sm" style={{ color: 'hsl(180,100%,60%)' }}>
          <FileText className="w-4 h-4" />
          <span>{String(data.icon)}</span>
        </div>
      )}
      {data?.value && (
        <div className="text-2xl font-bold" style={{ color: 'hsl(180,100%,80%)' }}>{String(data.value)}</div>
      )}
      {data?.subtitle && (
        <p className="text-sm opacity-70">{String(data.subtitle)}</p>
      )}
      {data?.description && (
        <div className="text-sm opacity-80">{renderMarkdown(String(data.description))}</div>
      )}
      {data?.content && !data?.description && (
        <div className="text-sm opacity-80">{renderMarkdown(String(data.content))}</div>
      )}
      {data?.raw && !data?.description && !data?.content && (
        <div className="text-sm opacity-80">{renderMarkdown(String(data.raw))}</div>
      )}
    </div>
  )
}

function WeatherCardPanel({ data }: { data: any }) {
  const iconMap: Record<string, React.ReactNode> = {
    sun: <Sun className="w-5 h-5" />,
    cloud: <Cloud className="w-5 h-5" />,
    cloud_sun: <Cloud className="w-5 h-5" />,
    rain: <CloudRain className="w-5 h-5" />,
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-3xl font-bold" style={{ color: 'hsl(180,100%,80%)' }}>
            {data?.temperature ?? '--'}
          </div>
          <div className="text-sm opacity-70">{data?.conditions ?? 'Unknown'}</div>
        </div>
        <Sun className="w-10 h-10" style={{ color: 'hsl(60,100%,60%)' }} />
      </div>
      <div className="flex gap-4 text-xs">
        {data?.humidity && (
          <div className="flex items-center gap-1 opacity-70">
            <Droplets className="w-3 h-3" /> {String(data.humidity)}
          </div>
        )}
        {data?.wind && (
          <div className="flex items-center gap-1 opacity-70">
            <Wind className="w-3 h-3" /> {String(data.wind)}
          </div>
        )}
      </div>
      {Array.isArray(data?.forecast) && (
        <div className="flex gap-3 pt-2" style={{ borderTop: '1px solid hsla(180,100%,50%,0.1)' }}>
          {data.forecast.map((item: any, i: number) => (
            <div key={i} className="flex-1 text-center space-y-1">
              <div className="text-xs opacity-60">{item?.day ?? ''}</div>
              <div className="flex justify-center" style={{ color: 'hsl(180,100%,60%)' }}>
                {iconMap[item?.icon ?? ''] ?? <Cloud className="w-4 h-4" />}
              </div>
              <div className="text-xs">
                <span style={{ color: 'hsl(180,100%,75%)' }}>{item?.high ?? ''}</span>
                <span className="opacity-40 mx-1">/</span>
                <span className="opacity-50">{item?.low ?? ''}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function NewsFeedPanel({ data }: { data: any }) {
  const items = Array.isArray(data?.items) ? data.items : Array.isArray(data?.articles) ? data.articles : Array.isArray(data) ? data : []
  return (
    <div className="space-y-3">
      {items.length === 0 && <p className="text-sm opacity-50">No news items</p>}
      {items.map((item: any, i: number) => (
        <div key={i} className="space-y-1 pb-3" style={{ borderBottom: i < items.length - 1 ? '1px solid hsla(180,100%,50%,0.08)' : 'none' }}>
          <div className="flex items-start gap-2">
            <Newspaper className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" style={{ color: 'hsl(180,100%,60%)' }} />
            <div className="text-sm font-medium" style={{ color: 'hsl(180,100%,80%)' }}>
              {item?.title ?? item?.headline ?? 'Untitled'}
            </div>
          </div>
          {(item?.summary || item?.description) && (
            <p className="text-xs opacity-60 ml-5">{String(item?.summary ?? item?.description ?? '')}</p>
          )}
          {item?.url && (
            <a href={String(item.url)} target="_blank" rel="noopener noreferrer" className="text-xs ml-5 underline" style={{ color: 'hsl(180,100%,50%)' }}>
              Read more
            </a>
          )}
        </div>
      ))}
    </div>
  )
}

function DataTablePanel({ data }: { data: any }) {
  const headers = Array.isArray(data?.headers) ? data.headers : Array.isArray(data?.columns) ? data.columns : []
  const rows = Array.isArray(data?.rows) ? data.rows : []
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        {headers.length > 0 && (
          <thead>
            <tr>
              {headers.map((h: any, i: number) => (
                <th key={i} className="text-left text-xs font-semibold px-3 py-2" style={{ color: 'hsl(180,100%,60%)', borderBottom: '1px solid hsla(180,100%,50%,0.15)' }}>
                  {String(h)}
                </th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {rows.map((row: any, ri: number) => (
            <tr key={ri}>
              {Array.isArray(row)
                ? row.map((cell: any, ci: number) => (
                    <td key={ci} className="px-3 py-2 text-xs opacity-80" style={{ borderBottom: '1px solid hsla(180,100%,50%,0.06)' }}>
                      {String(cell ?? '')}
                    </td>
                  ))
                : headers.map((h: any, ci: number) => (
                    <td key={ci} className="px-3 py-2 text-xs opacity-80" style={{ borderBottom: '1px solid hsla(180,100%,50%,0.06)' }}>
                      {String(row?.[h] ?? row?.[String(h).toLowerCase()] ?? '')}
                    </td>
                  ))}
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length === 0 && <p className="text-xs opacity-50 p-3 text-center">No data</p>}
    </div>
  )
}

function ChartPanel({ data }: { data: any }) {
  const items = Array.isArray(data?.items) ? data.items : Array.isArray(data?.bars) ? data.bars : Array.isArray(data?.series) ? data.series : Array.isArray(data) ? data : []
  const maxVal = items.reduce((max: number, item: any) => {
    const v = typeof item?.value === 'number' ? item.value : parseFloat(String(item?.value ?? '0'))
    return isNaN(v) ? max : Math.max(max, v)
  }, 1)

  const colors = ['hsl(180,100%,50%)', 'hsl(300,80%,50%)', 'hsl(60,100%,50%)', 'hsl(120,100%,50%)', 'hsl(30,100%,50%)']

  return (
    <div className="space-y-2">
      {items.map((item: any, i: number) => {
        const v = typeof item?.value === 'number' ? item.value : parseFloat(String(item?.value ?? '0'))
        const pct = isNaN(v) ? 0 : (v / maxVal) * 100
        return (
          <div key={i} className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="opacity-70">{item?.label ?? item?.name ?? `Item ${i + 1}`}</span>
              <span style={{ color: colors[i % colors.length] }}>{item?.value ?? '0'}</span>
            </div>
            <div className="h-2 rounded-full" style={{ background: 'hsla(260,20%,20%,0.8)' }}>
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{
                  width: `${Math.max(pct, 2)}%`,
                  background: `linear-gradient(90deg, ${colors[i % colors.length]}, ${colors[(i + 1) % colors.length]})`,
                  boxShadow: `0 0 8px ${colors[i % colors.length]}40`,
                }}
              />
            </div>
          </div>
        )
      })}
      {items.length === 0 && <p className="text-xs opacity-50 text-center">No chart data</p>}
    </div>
  )
}

function TaskListPanel({ data }: { data: any }) {
  const tasks = Array.isArray(data?.tasks) ? data.tasks : Array.isArray(data?.items) ? data.items : Array.isArray(data) ? data : []
  const [checked, setChecked] = useState<Record<number, boolean>>({})

  return (
    <div className="space-y-2">
      {tasks.map((task: any, i: number) => {
        const isChecked = checked[i] ?? (task?.completed === true || task?.done === true)
        return (
          <div
            key={i}
            className="flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer transition-all duration-200"
            style={{
              background: isChecked ? 'hsla(180,100%,50%,0.06)' : 'hsla(260,20%,15%,0.4)',
              border: '1px solid hsla(180,100%,50%,0.08)',
            }}
            onClick={() => setChecked((prev) => ({ ...prev, [i]: !isChecked }))}
          >
            <div
              className="w-5 h-5 rounded flex items-center justify-center flex-shrink-0 transition-all duration-200"
              style={{
                background: isChecked ? 'hsl(180,100%,50%)' : 'transparent',
                border: isChecked ? 'none' : '2px solid hsla(180,100%,50%,0.3)',
              }}
            >
              {isChecked && <Check className="w-3 h-3" style={{ color: 'hsl(260,30%,6%)' }} />}
            </div>
            <span className={`text-sm ${isChecked ? 'opacity-50 line-through' : 'opacity-90'}`}>
              {task?.title ?? task?.text ?? task?.name ?? String(task ?? '')}
            </span>
          </div>
        )
      })}
      {tasks.length === 0 && <p className="text-xs opacity-50 text-center">No tasks</p>}
    </div>
  )
}

function FormPanel({ data }: { data: any }) {
  const fields = Array.isArray(data?.fields) ? data.fields : []
  return (
    <div className="space-y-3">
      {fields.map((field: any, i: number) => (
        <div key={i} className="space-y-1">
          <label className="text-xs font-medium" style={{ color: 'hsl(180,100%,60%)' }}>
            {field?.label ?? field?.name ?? `Field ${i + 1}`}
          </label>
          {field?.type === 'textarea' ? (
            <textarea
              placeholder={field?.placeholder ?? ''}
              className="w-full rounded-lg px-3 py-2 text-sm outline-none resize-none"
              rows={3}
              style={{
                background: 'hsla(260,25%,12%,0.8)',
                border: '1px solid hsla(180,100%,50%,0.15)',
                color: 'hsl(180,100%,70%)',
              }}
            />
          ) : field?.type === 'select' ? (
            <select
              className="w-full rounded-lg px-3 py-2 text-sm outline-none"
              style={{
                background: 'hsla(260,25%,12%,0.8)',
                border: '1px solid hsla(180,100%,50%,0.15)',
                color: 'hsl(180,100%,70%)',
              }}
            >
              {Array.isArray(field?.options) && field.options.map((opt: any, oi: number) => (
                <option key={oi} value={String(opt?.value ?? opt ?? '')}>{String(opt?.label ?? opt ?? '')}</option>
              ))}
            </select>
          ) : field?.type === 'toggle' || field?.type === 'switch' ? (
            <div className="pt-1">
              <Switch />
            </div>
          ) : (
            <input
              type={field?.type ?? 'text'}
              placeholder={field?.placeholder ?? ''}
              className="w-full rounded-lg px-3 py-2 text-sm outline-none"
              style={{
                background: 'hsla(260,25%,12%,0.8)',
                border: '1px solid hsla(180,100%,50%,0.15)',
                color: 'hsl(180,100%,70%)',
              }}
            />
          )}
        </div>
      ))}
      {fields.length === 0 && data?.raw && (
        <div className="text-sm opacity-80">{renderMarkdown(String(data.raw))}</div>
      )}
    </div>
  )
}

function StatsGridPanel({ data }: { data: any }) {
  const stats = Array.isArray(data?.stats) ? data.stats : Array.isArray(data?.items) ? data.items : Array.isArray(data) ? data : []
  const trendColors: Record<string, string> = { up: 'hsl(120,100%,50%)', down: 'hsl(0,100%,55%)', neutral: 'hsl(180,100%,50%)' }

  return (
    <div className="grid grid-cols-2 gap-3">
      {stats.map((stat: any, i: number) => (
        <div
          key={i}
          className="rounded-xl p-3 text-center space-y-1"
          style={{
            background: 'hsla(260,20%,12%,0.6)',
            border: '1px solid hsla(180,100%,50%,0.08)',
          }}
        >
          <div className="text-xl font-bold" style={{ color: trendColors[stat?.trend ?? 'neutral'] ?? 'hsl(180,100%,70%)' }}>
            {stat?.value ?? '--'}
          </div>
          <div className="text-xs opacity-50">{stat?.label ?? stat?.name ?? ''}</div>
        </div>
      ))}
      {stats.length === 0 && <p className="text-xs opacity-50 col-span-2 text-center">No stats</p>}
    </div>
  )
}

function TimelinePanel({ data }: { data: any }) {
  const items = Array.isArray(data?.items) ? data.items : Array.isArray(data?.events) ? data.events : Array.isArray(data) ? data : []
  return (
    <div className="space-y-0">
      {items.map((item: any, i: number) => (
        <div key={i} className="flex gap-3">
          <div className="flex flex-col items-center">
            <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ background: 'hsl(180,100%,50%)', boxShadow: '0 0 8px hsla(180,100%,50%,0.4)' }} />
            {i < items.length - 1 && <div className="w-0.5 flex-1 min-h-[20px]" style={{ background: 'hsla(180,100%,50%,0.15)' }} />}
          </div>
          <div className="pb-4">
            <div className="text-sm font-medium" style={{ color: 'hsl(180,100%,75%)' }}>
              {item?.title ?? item?.event ?? String(item ?? '')}
            </div>
            {(item?.time || item?.date) && (
              <div className="text-xs opacity-40 mt-0.5">{String(item?.time ?? item?.date ?? '')}</div>
            )}
            {item?.description && (
              <p className="text-xs opacity-60 mt-1">{String(item.description)}</p>
            )}
          </div>
        </div>
      ))}
      {items.length === 0 && <p className="text-xs opacity-50 text-center">No timeline data</p>}
    </div>
  )
}

function CodeBlockPanel({ data }: { data: any }) {
  const code = data?.code ?? data?.content ?? data?.raw ?? ''
  const language = data?.language ?? data?.lang ?? ''
  return (
    <div className="space-y-2">
      {language && (
        <Badge variant="outline" className="text-xs" style={{ borderColor: 'hsla(180,100%,50%,0.3)', color: 'hsl(180,100%,60%)' }}>
          {String(language)}
        </Badge>
      )}
      <pre
        className="rounded-lg p-3 text-xs font-mono overflow-x-auto whitespace-pre-wrap"
        style={{
          background: 'hsla(260,30%,6%,0.9)',
          border: '1px solid hsla(180,100%,50%,0.1)',
          color: 'hsl(180,100%,75%)',
        }}
      >
        {String(code)}
      </pre>
    </div>
  )
}

function QuoteCardPanel({ data }: { data: any }) {
  return (
    <div className="space-y-3">
      <Quote className="w-6 h-6" style={{ color: 'hsl(300,80%,50%)', opacity: 0.5 }} />
      <blockquote className="text-base italic leading-relaxed" style={{ color: 'hsl(180,100%,80%)' }}>
        &ldquo;{data?.text ?? data?.quote ?? data?.content ?? data?.raw ?? ''}&rdquo;
      </blockquote>
      {(data?.author || data?.attribution || data?.source) && (
        <div className="text-sm opacity-50">
          -- {String(data?.author ?? data?.attribution ?? data?.source ?? '')}
        </div>
      )}
    </div>
  )
}

function MediaPanelContent({ data }: { data: any }) {
  return (
    <div className="space-y-3">
      {data?.image_url && (
        <div className="rounded-lg overflow-hidden" style={{ border: '1px solid hsla(180,100%,50%,0.1)' }}>
          <img src={String(data.image_url)} alt={data?.title ?? 'Media'} className="w-full h-auto" />
        </div>
      )}
      {data?.title && (
        <h4 className="text-sm font-semibold" style={{ color: 'hsl(180,100%,80%)' }}>{String(data.title)}</h4>
      )}
      {data?.description && (
        <p className="text-xs opacity-70">{String(data.description)}</p>
      )}
      {data?.url && (
        <a href={String(data.url)} target="_blank" rel="noopener noreferrer" className="text-xs underline" style={{ color: 'hsl(180,100%,50%)' }}>
          Open link
        </a>
      )}
      {!data?.image_url && !data?.title && data?.raw && (
        <div className="text-sm opacity-80">{renderMarkdown(String(data.raw))}</div>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Dynamic Panel container
// ---------------------------------------------------------------------------
function DynamicPanel({
  panel,
  onDismiss,
}: {
  panel: PanelData
  onDismiss: (id: string) => void
}) {
  const parsed = useMemo(() => safeParse(panel.blueprint.data), [panel.blueprint.data])
  const [animIn, setAnimIn] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setAnimIn(true), 50)
    return () => clearTimeout(t)
  }, [])

  const handleDismiss = () => {
    onDismiss(panel.id)
  }

  const componentTypeIcon: Record<string, React.ReactNode> = {
    weather_card: <Cloud className="w-4 h-4" />,
    news_feed: <Newspaper className="w-4 h-4" />,
    data_table: <BarChart3 className="w-4 h-4" />,
    chart: <BarChart3 className="w-4 h-4" />,
    task_list: <ListChecks className="w-4 h-4" />,
    timeline: <Clock className="w-4 h-4" />,
    code_block: <Code2 className="w-4 h-4" />,
    quote_card: <Quote className="w-4 h-4" />,
    stats_grid: <LayoutGrid className="w-4 h-4" />,
    form: <FileText className="w-4 h-4" />,
    info_card: <FileText className="w-4 h-4" />,
    media_panel: <Image className="w-4 h-4" />,
  }

  const renderContent = () => {
    switch (panel.blueprint.component_type) {
      case 'weather_card':
        return <WeatherCardPanel data={parsed} />
      case 'news_feed':
        return <NewsFeedPanel data={parsed} />
      case 'data_table':
        return <DataTablePanel data={parsed} />
      case 'chart':
        return <ChartPanel data={parsed} />
      case 'task_list':
        return <TaskListPanel data={parsed} />
      case 'form':
        return <FormPanel data={parsed} />
      case 'stats_grid':
        return <StatsGridPanel data={parsed} />
      case 'timeline':
        return <TimelinePanel data={parsed} />
      case 'code_block':
        return <CodeBlockPanel data={parsed} />
      case 'quote_card':
        return <QuoteCardPanel data={parsed} />
      case 'media_panel':
        return <MediaPanelContent data={parsed} />
      case 'info_card':
      default:
        return <InfoCardPanel data={parsed} />
    }
  }

  const layoutWidth = panel.blueprint.layout === 'wide' ? 420 : panel.blueprint.layout === 'full' ? 520 : 340

  return (
    <div
      className="fixed"
      style={{
        left: `${panel.position.x}%`,
        top: `${panel.position.y}%`,
        transform: `translate(-50%, -50%) ${animIn && !panel.dismissing ? 'scale(1)' : 'scale(0.85)'}`,
        opacity: animIn && !panel.dismissing ? 1 : 0,
        transition: 'all 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
        zIndex: 20,
        width: layoutWidth,
        maxWidth: '90vw',
        maxHeight: '70vh',
      }}
    >
      <div
        className="rounded-2xl overflow-hidden"
        style={{
          background: 'rgba(20, 10, 40, 0.75)',
          backdropFilter: 'blur(24px)',
          WebkitBackdropFilter: 'blur(24px)',
          border: '1px solid rgba(0, 255, 255, 0.12)',
          boxShadow: '0 0 30px rgba(0, 255, 255, 0.05), 0 8px 32px rgba(0, 0, 0, 0.35)',
        }}
      >
        <div className="flex items-center justify-between px-4 py-3" style={{ borderBottom: '1px solid hsla(180,100%,50%,0.08)' }}>
          <div className="flex items-center gap-2">
            <span style={{ color: 'hsl(180,100%,60%)' }}>
              {componentTypeIcon[panel.blueprint.component_type] ?? <Sparkles className="w-4 h-4" />}
            </span>
            <h3 className="text-sm font-semibold" style={{ color: 'hsl(180,100%,75%)' }}>
              {panel.blueprint.title}
            </h3>
          </div>
          <button
            onClick={handleDismiss}
            className="w-6 h-6 rounded-full flex items-center justify-center transition-all duration-200"
            style={{ color: 'hsl(180,100%,60%)', background: 'hsla(180,100%,50%,0.1)' }}
            onMouseEnter={(e) => { e.currentTarget.style.background = 'hsla(0,100%,55%,0.2)'; e.currentTarget.style.color = 'hsl(0,100%,70%)' }}
            onMouseLeave={(e) => { e.currentTarget.style.background = 'hsla(180,100%,50%,0.1)'; e.currentTarget.style.color = 'hsl(180,100%,60%)' }}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
        <ScrollArea className="max-h-[50vh]">
          <div className="p-4">{renderContent()}</div>
        </ScrollArea>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Chat Bubble
// ---------------------------------------------------------------------------
function ChatBubble({
  messages,
  input,
  isLoading,
  error,
  onSend,
  onInputChange,
  onClose,
}: {
  messages: ChatMessage[]
  input: string
  isLoading: boolean
  error: string | null
  onSend: () => void
  onInputChange: (val: string) => void
  onClose: () => void
}) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const [animIn, setAnimIn] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setAnimIn(true), 30)
    return () => clearTimeout(t)
  }, [])

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages, isLoading])

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      onSend()
    }
  }

  return (
    <div
      className="fixed"
      style={{
        bottom: 40,
        right: 40,
        width: 390,
        maxWidth: 'calc(100vw - 32px)',
        height: 540,
        maxHeight: 'calc(100vh - 80px)',
        zIndex: 30,
        transform: animIn ? 'scale(1) translateY(0)' : 'scale(0.8) translateY(20px)',
        opacity: animIn ? 1 : 0,
        transition: 'all 0.35s cubic-bezier(0.16, 1, 0.3, 1)',
        transformOrigin: 'bottom right',
      }}
    >
      <div
        className="flex flex-col h-full rounded-2xl overflow-hidden"
        style={{
          background: 'rgba(15, 8, 35, 0.8)',
          backdropFilter: 'blur(24px)',
          WebkitBackdropFilter: 'blur(24px)',
          border: '1px solid rgba(0, 255, 255, 0.12)',
          boxShadow: '0 0 60px rgba(0, 255, 255, 0.06), 0 0 120px rgba(200, 0, 255, 0.04), 0 16px 48px rgba(0, 0, 0, 0.4)',
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 flex-shrink-0" style={{ borderBottom: '1px solid hsla(180,100%,50%,0.1)' }}>
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: 'radial-gradient(circle, hsl(180,100%,65%), hsl(260,60%,45%))', boxShadow: '0 0 12px hsla(180,100%,50%,0.4)' }}>
              <Sparkles className="w-4 h-4" style={{ color: 'hsl(260,30%,6%)' }} />
            </div>
            <div>
              <div className="text-sm font-semibold" style={{ color: 'hsl(180,100%,80%)' }}>Nebula</div>
              <div className="text-xs opacity-40">Sentient AI Companion</div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-full flex items-center justify-center transition-all duration-200"
            style={{ color: 'hsl(180,100%,60%)', background: 'hsla(180,100%,50%,0.08)' }}
            onMouseEnter={(e) => { e.currentTarget.style.background = 'hsla(180,100%,50%,0.2)' }}
            onMouseLeave={(e) => { e.currentTarget.style.background = 'hsla(180,100%,50%,0.08)' }}
          >
            <Minus className="w-4 h-4" />
          </button>
        </div>

        {/* Messages */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-3 space-y-3" style={{ scrollbarWidth: 'thin', scrollbarColor: 'hsla(180,100%,50%,0.15) transparent' }}>
          {messages.length === 0 && !isLoading && (
            <div className="flex flex-col items-center justify-center h-full text-center space-y-3 opacity-50">
              <Sparkles className="w-8 h-8" style={{ color: 'hsl(180,100%,50%)' }} />
              <div className="text-sm">Ask me anything...</div>
              <div className="text-xs opacity-60">I can search the web, generate UI panels, and converse on any topic.</div>
            </div>
          )}
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              style={{ animation: 'nebula-message-appear 0.25s ease-out forwards' }}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 ${msg.role === 'user' ? 'rounded-br-sm' : 'rounded-bl-sm'}`}
                style={
                  msg.role === 'user'
                    ? {
                        background: 'linear-gradient(135deg, hsla(180,100%,50%,0.2), hsla(300,80%,50%,0.15))',
                        border: '1px solid hsla(180,100%,50%,0.15)',
                      }
                    : {
                        background: 'hsla(260,25%,12%,0.6)',
                        border: '1px solid hsla(180,100%,50%,0.06)',
                      }
                }
              >
                {msg.role === 'nebula' ? (
                  renderMarkdown(msg.content)
                ) : (
                  <p className="text-sm" style={{ color: 'hsl(180,100%,85%)' }}>{msg.content}</p>
                )}
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex justify-start">
              <div
                className="rounded-2xl rounded-bl-sm px-4 py-3 flex items-center gap-2"
                style={{
                  background: 'hsla(260,25%,12%,0.6)',
                  border: '1px solid hsla(180,100%,50%,0.06)',
                }}
              >
                <div className="flex gap-1">
                  <div className="w-2 h-2 rounded-full" style={{ background: 'hsl(180,100%,50%)', animation: 'nebula-bounce-dot 1.2s ease-in-out infinite' }} />
                  <div className="w-2 h-2 rounded-full" style={{ background: 'hsl(300,80%,50%)', animation: 'nebula-bounce-dot 1.2s ease-in-out 0.2s infinite' }} />
                  <div className="w-2 h-2 rounded-full" style={{ background: 'hsl(180,100%,50%)', animation: 'nebula-bounce-dot 1.2s ease-in-out 0.4s infinite' }} />
                </div>
                <span className="text-xs opacity-40 ml-1">Nebula is thinking...</span>
              </div>
            </div>
          )}
          {error && (
            <div className="flex justify-center">
              <div className="flex items-center gap-2 text-xs px-3 py-2 rounded-lg" style={{ background: 'hsla(0,100%,50%,0.1)', border: '1px solid hsla(0,100%,50%,0.2)', color: 'hsl(0,100%,70%)' }}>
                <AlertCircle className="w-3.5 h-3.5" />
                {error}
              </div>
            </div>
          )}
        </div>

        {/* Input */}
        <div className="px-3 pb-3 pt-1 flex-shrink-0">
          <div
            className="flex items-center gap-2 rounded-xl px-3 py-2"
            style={{
              background: 'hsla(260,25%,10%,0.8)',
              border: '1px solid hsla(180,100%,50%,0.1)',
              boxShadow: 'inset 0 2px 6px rgba(0,0,0,0.3)',
            }}
          >
            <input
              type="text"
              value={input}
              onChange={(e) => onInputChange(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask me anything..."
              disabled={isLoading}
              className="flex-1 bg-transparent outline-none text-sm"
              style={{ color: 'hsl(180,100%,80%)' }}
            />
            <button
              onClick={onSend}
              disabled={isLoading || !input.trim()}
              className="w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-200 flex-shrink-0"
              style={{
                background: input.trim() && !isLoading ? 'hsl(180,100%,50%)' : 'hsla(180,100%,50%,0.15)',
                color: input.trim() && !isLoading ? 'hsl(260,30%,6%)' : 'hsla(180,100%,50%,0.4)',
                cursor: input.trim() && !isLoading ? 'pointer' : 'not-allowed',
                boxShadow: input.trim() && !isLoading ? '0 0 12px hsla(180,100%,50%,0.3)' : 'none',
              }}
            >
              {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Agent Status Footer
// ---------------------------------------------------------------------------
function AgentStatus({ activeAgentId, expanded, onToggle }: { activeAgentId: string | null; expanded: boolean; onToggle: () => void }) {
  return (
    <div
      className="fixed bottom-4 left-4"
      style={{
        zIndex: 40,
        width: expanded ? 280 : 'auto',
        transition: 'width 0.3s ease',
      }}
    >
      <div
        className="rounded-xl overflow-hidden"
        style={{
          background: 'rgba(15, 8, 35, 0.85)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          border: '1px solid hsla(180,100%,50%,0.1)',
          boxShadow: '0 4px 20px rgba(0,0,0,0.3)',
        }}
      >
        <div className="flex items-center justify-between px-3 py-2 cursor-pointer" onClick={onToggle}>
          <div className="flex items-center gap-2">
            <Bot className="w-4 h-4" style={{ color: 'hsl(180,100%,50%)' }} />
            <span className="text-xs font-medium" style={{ color: 'hsl(180,100%,70%)' }}>Agents</span>
            {activeAgentId && (
              <span className="w-2 h-2 rounded-full animate-pulse" style={{ background: 'hsl(120,100%,50%)' }} />
            )}
          </div>
          {expanded ? (
            <ChevronDown className="w-3.5 h-3.5 opacity-50" />
          ) : (
            <ChevronUp className="w-3.5 h-3.5 opacity-50" />
          )}
        </div>
        {expanded && (
          <div className="px-3 pb-3 space-y-1.5">
            {AGENTS.map((agent) => (
              <div key={agent.id} className="flex items-center gap-2 py-1">
                <div
                  className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                  style={{
                    background: activeAgentId === agent.id ? 'hsl(120,100%,50%)' : 'hsl(180,100%,40%)',
                    boxShadow: activeAgentId === agent.id ? '0 0 6px hsl(120,100%,50%)' : 'none',
                  }}
                />
                <div className="flex-1 min-w-0">
                  <div className="text-xs truncate" style={{ color: activeAgentId === agent.id ? 'hsl(180,100%,80%)' : 'hsl(180,50%,45%)' }}>
                    {agent.name}
                  </div>
                  <div className="text-xs opacity-30 truncate">{agent.role}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Inline Keyframes string (injected via useEffect)
// ---------------------------------------------------------------------------
const KEYFRAMES = `
@keyframes nebula-pulse-glow {
  0%, 100% { opacity: 0.7; transform: scale(1); }
  50% { opacity: 1; transform: scale(1.05); }
}
@keyframes nebula-ripple-expand {
  0% { transform: scale(1); opacity: 0.4; }
  100% { transform: scale(1.8); opacity: 0; }
}
@keyframes nebula-spin-slow {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}
@keyframes nebula-message-appear {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: translateY(0); }
}
@keyframes nebula-bounce-dot {
  0%, 80%, 100% { transform: translateY(0); }
  40% { transform: translateY(-6px); }
}
@keyframes nebula-gradient-shift {
  0% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
  100% { background-position: 0% 50%; }
}
`

// ---------------------------------------------------------------------------
// Main Page Export
// ---------------------------------------------------------------------------
export default function Page() {
  const [chatOpen, setChatOpen] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [panels, setPanels] = useState<PanelData[]>([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [agentExpanded, setAgentExpanded] = useState(false)
  const [sampleData, setSampleData] = useState(false)
  const [sessionId] = useState(() => {
    if (typeof window !== 'undefined' && typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID()
    }
    return 'session-' + Math.floor(Math.random() * 1e12).toString(36)
  })

  // Inject keyframes via useEffect
  useEffect(() => {
    const id = 'nebula-keyframes-style'
    if (document.getElementById(id)) return
    const style = document.createElement('style')
    style.id = id
    style.textContent = KEYFRAMES
    document.head.appendChild(style)
    return () => {
      const el = document.getElementById(id)
      if (el) el.remove()
    }
  }, [])

  // Sample data display
  const displayMessages = sampleData && messages.length === 0 ? SAMPLE_MESSAGES : messages
  const displayPanels = sampleData && panels.length === 0 ? SAMPLE_PANELS : panels

  const panelCountRef = useRef(0)

  const handleOrbClick = useCallback(() => {
    setChatOpen(true)
  }, [])

  const handleChatClose = useCallback(() => {
    setChatOpen(false)
  }, [])

  const handleDismissPanel = useCallback((id: string) => {
    setPanels((prev) => prev.map((p) => (p.id === id ? { ...p, dismissing: true } : p)))
    setTimeout(() => {
      setPanels((prev) => prev.filter((p) => p.id !== id))
    }, 350)
  }, [])

  const getNextPanelPosition = useCallback(() => {
    panelCountRef.current += 1
    const idx = panelCountRef.current
    const positions = [
      { x: 25, y: 30 },
      { x: 25, y: 65 },
      { x: 70, y: 25 },
      { x: 70, y: 60 },
      { x: 50, y: 45 },
      { x: 30, y: 50 },
    ]
    return positions[(idx - 1) % positions.length]
  }, [])

  const handleSend = useCallback(async () => {
    const trimmed = input.trim()
    if (!trimmed || isLoading) return

    setError(null)
    setInput('')

    const userMsg: ChatMessage = {
      id: 'u-' + Date.now().toString(),
      role: 'user',
      content: trimmed,
    }
    setMessages((prev) => [...prev, userMsg])
    setIsLoading(true)
    setActiveAgentId(MANAGER_AGENT_ID)

    try {
      const result = await callAIAgent(trimmed, MANAGER_AGENT_ID, { session_id: sessionId })

      if (result.success) {
        let agentResult = result?.response?.result
        let conversationReply = ''
        let hasUi = false
        let blueprint: Blueprint | null = null

        // Try raw_response if structured result is missing conversation_reply
        if (!agentResult?.conversation_reply && result?.raw_response) {
          try {
            const rawParsed = JSON.parse(result.raw_response)
            if (rawParsed?.conversation_reply) {
              agentResult = rawParsed
            } else if (rawParsed?.result?.conversation_reply) {
              agentResult = rawParsed.result
            }
          } catch {
            // raw_response not JSON
          }
        }

        conversationReply = agentResult?.conversation_reply ?? result?.response?.message ?? ''
        hasUi = agentResult?.has_ui === true

        if (agentResult?.blueprint && typeof agentResult.blueprint === 'object') {
          blueprint = {
            component_type: agentResult.blueprint.component_type ?? 'info_card',
            title: agentResult.blueprint.title ?? 'Result',
            data: typeof agentResult.blueprint.data === 'string'
              ? agentResult.blueprint.data
              : JSON.stringify(agentResult.blueprint.data ?? {}),
            layout: agentResult.blueprint.layout ?? 'compact',
            animation: agentResult.blueprint.animation ?? 'scale_fade',
          }
        }

        // Fallback text extraction
        if (!conversationReply) {
          if (typeof agentResult === 'string') {
            conversationReply = agentResult
          } else if (agentResult?.text) {
            conversationReply = String(agentResult.text)
          } else if (agentResult?.message) {
            conversationReply = String(agentResult.message)
          } else if (typeof result?.response?.result === 'string') {
            conversationReply = result.response.result
          } else {
            conversationReply = 'I received your message but could not format a response.'
          }
        }

        const nebulaMsg: ChatMessage = {
          id: 'n-' + Date.now().toString(),
          role: 'nebula',
          content: conversationReply,
        }
        setMessages((prev) => [...prev, nebulaMsg])

        // Add panel if blueprint present
        if (hasUi && blueprint && blueprint.component_type !== 'none') {
          const pos = getNextPanelPosition()
          const newPanel: PanelData = {
            id: 'panel-' + Date.now(),
            blueprint,
            position: pos,
            visible: true,
            dismissing: false,
          }
          setPanels((prev) => [...prev, newPanel])
        }
      } else {
        setError(result?.error ?? 'Failed to get a response from Nebula.')
      }
    } catch {
      setError('Network error. Please try again.')
    } finally {
      setIsLoading(false)
      setActiveAgentId(null)
    }
  }, [input, isLoading, sessionId, getNextPanelPosition])

  return (
    <ErrorBoundary>
      <div
        className="min-h-screen relative overflow-hidden"
        style={{
          background: 'linear-gradient(135deg, hsl(260,30%,5%) 0%, hsl(260,35%,8%) 30%, hsl(270,25%,6%) 60%, hsl(250,30%,4%) 100%)',
          backgroundSize: '400% 400%',
          animation: 'nebula-gradient-shift 20s ease infinite',
        }}
      >
        {/* Particle Field */}
        <ParticleField />

        {/* Ambient gradient blobs */}
        <div className="fixed pointer-events-none" style={{ zIndex: 0, top: '10%', left: '15%', width: 400, height: 400, borderRadius: '50%', background: 'radial-gradient(circle, hsla(180,100%,50%,0.03) 0%, transparent 70%)', filter: 'blur(60px)' }} />
        <div className="fixed pointer-events-none" style={{ zIndex: 0, bottom: '15%', right: '20%', width: 350, height: 350, borderRadius: '50%', background: 'radial-gradient(circle, hsla(300,80%,50%,0.03) 0%, transparent 70%)', filter: 'blur(50px)' }} />

        {/* Sample Data Toggle */}
        <div
          className="fixed top-4 right-4 flex items-center gap-2 rounded-xl px-3 py-2"
          style={{
            zIndex: 50,
            background: 'rgba(15,8,35,0.8)',
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
            border: '1px solid hsla(180,100%,50%,0.1)',
          }}
        >
          <span className="text-xs" style={{ color: 'hsl(180,50%,45%)' }}>Sample Data</span>
          <Switch checked={sampleData} onCheckedChange={setSampleData} />
        </div>

        {/* Title overlay when chat is closed */}
        {!chatOpen && (
          <div className="fixed inset-0 flex flex-col items-center justify-center pointer-events-none" style={{ zIndex: 5 }}>
            <h1 className="text-4xl font-bold tracking-widest mb-2" style={{ color: 'hsl(180,100%,75%)', textShadow: '0 0 40px hsla(180,100%,50%,0.3), 0 0 80px hsla(300,80%,50%,0.15)' }}>
              NEBULA
            </h1>
            <p className="text-sm tracking-wider" style={{ color: 'hsl(180,50%,45%)' }}>
              The Sentient AI Companion
            </p>
            <p className="text-xs mt-6 opacity-30 animate-pulse">Click the orb to begin</p>
          </div>
        )}

        {/* Orb */}
        {!chatOpen && (
          <LuminousOrb onClick={handleOrbClick} isLoading={isLoading} />
        )}

        {/* Chat Bubble */}
        {chatOpen && (
          <ChatBubble
            messages={displayMessages}
            input={input}
            isLoading={isLoading}
            error={error}
            onSend={handleSend}
            onInputChange={setInput}
            onClose={handleChatClose}
          />
        )}

        {/* Dynamic Panels */}
        {displayPanels.map((panel) => (
          <DynamicPanel key={panel.id} panel={panel} onDismiss={handleDismissPanel} />
        ))}

        {/* Agent Status */}
        <AgentStatus
          activeAgentId={activeAgentId}
          expanded={agentExpanded}
          onToggle={() => setAgentExpanded((prev) => !prev)}
        />
      </div>
    </ErrorBoundary>
  )
}
