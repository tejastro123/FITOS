// FitOS Skeleton Loading System
// Shimmer animation injected once via style tag

const SHIMMER_CSS = `
@keyframes fitos-shimmer {
  0%   { background-position: -400px 0 }
  100% { background-position:  400px 0 }
}
.sk {
  background: linear-gradient(90deg,
    rgba(39,39,42,0.8) 25%,
    rgba(63,63,70,0.55) 50%,
    rgba(39,39,42,0.8) 75%);
  background-size: 400px 100%;
  animation: fitos-shimmer 1.4s ease-in-out infinite;
  border-radius: 8px;
}
`

let _injected = false
function injectCSS() {
  if (_injected) return
  _injected = true
  const s = document.createElement('style')
  s.textContent = SHIMMER_CSS
  document.head.appendChild(s)
}

// ── primitives ────────────────────────────────────────────────────────────────
function Sk({ w = '100%', h = 16, r = 8, style = {} }) {
  injectCSS()
  return (
    <div className="sk" style={{ width: w, height: h, borderRadius: r, flexShrink: 0, ...style }} />
  )
}

function SkCard({ children, style = {} }) {
  return (
    <div
      style={{
        background: 'rgba(24,24,27,0.65)',
        border: '1px solid rgba(255,255,255,0.06)',
        borderRadius: 16,
        padding: 20,
        ...style,
      }}
    >
      {children}
    </div>
  )
}

function SkStatCards({ n = 4 }) {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${n > 2 ? 'auto-fill,minmax(160px,1fr)' : '1fr,1fr'}`,
        gap: 16,
      }}
    >
      {Array.from({ length: n }).map((_, i) => (
        <SkCard key={i} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <Sk w={32} h={28} r={8} />
          <Sk w="55%" h={10} />
          <Sk w="75%" h={22} />
          <Sk w="50%" h={9} />
        </SkCard>
      ))}
    </div>
  )
}

function SkChart({ h = 200 }) {
  return (
    <SkCard>
      <Sk w="40%" h={14} style={{ marginBottom: 16 }} />
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: h }}>
        {Array.from({ length: 12 }).map((_, i) => (
          <Sk key={i} w="100%" h={`${25 + ((i * 37) % 65)}%`} r={4} />
        ))}
      </div>
    </SkCard>
  )
}

function SkList({ n = 5, gap = 8 }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap }}>
      {Array.from({ length: n }).map((_, i) => (
        <div
          key={i}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '12px 14px',
            borderRadius: 12,
            background: 'rgba(24,24,27,0.6)',
            border: '1px solid rgba(63,63,70,0.4)',
          }}
        >
          <Sk w={36} h={36} r={10} style={{ flexShrink: 0 }} />
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <Sk w={`${50 + ((i * 13) % 35)}%`} h={12} />
            <Sk w={`${30 + ((i * 17) % 30)}%`} h={9} />
          </div>
          <Sk w={40} h={20} r={6} />
        </div>
      ))}
    </div>
  )
}

function SkTabs({ n = 5 }) {
  return (
    <div
      style={{
        display: 'flex',
        gap: 4,
        borderBottom: '1px solid rgba(63,63,70,0.4)',
        paddingBottom: 0,
      }}
    >
      {Array.from({ length: n }).map((_, i) => (
        <Sk key={i} w={80 + i * 10} h={36} r={6} style={{ flexShrink: 0 }} />
      ))}
    </div>
  )
}

function SkRing({ size = 88 }) {
  return <Sk w={size} h={size} r={size} />
}

function SkWrap({ children }) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 24,
        width: '100%',
        animation: 'fadeIn 0.15s ease',
      }}
    >
      {children}
    </div>
  )
}

// ── page skeletons ────────────────────────────────────────────────────────────

export function DashboardSkeleton() {
  return (
    <SkWrap>
      {/* Welcome banner */}
      <SkCard
        style={{
          background: 'linear-gradient(135deg,rgba(249,115,22,0.08),rgba(236,72,153,0.05))',
          border: '1px solid rgba(249,115,22,0.12)',
        }}
      >
        <Sk w="30%" h={10} style={{ marginBottom: 8 }} />
        <Sk w="50%" h={28} style={{ marginBottom: 12 }} />
        <Sk w="70%" h={10} style={{ marginBottom: 16 }} />
        <div style={{ display: 'flex', gap: 8 }}>
          {[80, 90, 100, 88].map((w, i) => (
            <Sk key={i} w={w} h={26} r={12} />
          ))}
        </div>
      </SkCard>
      {/* Stat cards */}
      <SkStatCards n={4} />
      {/* Charts row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <SkChart h={160} />
        <SkCard style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <Sk w="40%" h={14} />
          <div style={{ display: 'flex', justifyContent: 'center', padding: '16px 0' }}>
            <SkRing size={120} />
          </div>
          <Sk w="60%" h={10} style={{ margin: '0 auto' }} />
        </SkCard>
      </div>
      {/* Habits + schedule */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 16 }}>
        <SkCard>
          <Sk w="40%" h={14} style={{ marginBottom: 12 }} />
          <SkList n={5} />
        </SkCard>
        <SkCard>
          <Sk w="50%" h={14} style={{ marginBottom: 16 }} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {[1, 2, 3, 4].map((i) => (
              <Sk key={i} w="100%" h={36} r={10} />
            ))}
          </div>
        </SkCard>
      </div>
    </SkWrap>
  )
}

export function NutritionSkeleton() {
  return (
    <SkWrap>
      <SkStatCards n={4} />
      <SkTabs n={7} />
      {/* food log area */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 16 }}>
        <SkCard>
          <Sk w="35%" h={14} style={{ marginBottom: 12 }} />
          <SkList n={4} />
        </SkCard>
        <SkCard style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <Sk w="50%" h={14} />
          <SkRing size={120} style={{ margin: '12px auto' }} />
          {[1, 2, 3].map((i) => (
            <div key={i} style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <Sk w="45%" h={10} />
              <Sk w="30%" h={10} />
            </div>
          ))}
        </SkCard>
      </div>
      <SkChart h={180} />
    </SkWrap>
  )
}

export function WorkoutSkeleton() {
  return (
    <SkWrap>
      {/* Day selector */}
      <div style={{ display: 'flex', gap: 6 }}>
        {Array.from({ length: 7 }).map((_, i) => (
          <Sk key={i} w={60} h={38} r={12} style={{ flexShrink: 0 }} />
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 16 }}>
        <SkCard style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <Sk w="100%" h={120} r={16} />
          <Sk w="40%" h={14} />
          <SkList n={6} />
        </SkCard>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <SkCard>
            <Sk w="50%" h={14} style={{ marginBottom: 12 }} />
            <SkRing size={120} style={{ margin: '0 auto 12px' }} />
            <Sk w="100%" h={36} r={10} />
          </SkCard>
          <SkCard>
            <Sk w="60%" h={14} style={{ marginBottom: 12 }} />
            {[1, 2, 3].map((i) => (
              <Sk key={i} w="100%" h={32} r={8} style={{ marginBottom: 6 }} />
            ))}
          </SkCard>
        </div>
      </div>
    </SkWrap>
  )
}

export function AnalyticsSkeleton() {
  return (
    <SkWrap>
      {/* scorecard */}
      <SkCard
        style={{
          background: 'linear-gradient(135deg,rgba(249,115,22,0.08),rgba(139,92,246,0.05))',
          border: '1px solid rgba(249,115,22,0.12)',
        }}
      >
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 20 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <Sk w="60%" h={10} />
            <Sk w="50%" h={40} />
            <Sk w="70%" h={24} r={12} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i}>
                <Sk w="80%" h={9} style={{ marginBottom: 4 }} />
                <Sk w="100%" h={6} r={3} />
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {[1, 2, 3].map((i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between' }}>
                <Sk w="50%" h={10} />
                <Sk w="25%" h={10} />
              </div>
            ))}
          </div>
        </div>
      </SkCard>
      <SkTabs n={5} />
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 16 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <SkChart h={220} />
          <SkStatCards n={3} />
        </div>
        <SkCard style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <Sk w="60%" h={14} />
          <SkRing size={160} style={{ margin: '8px auto' }} />
          {[1, 2, 3, 4].map((i) => (
            <div key={i} style={{ display: 'flex', justifyContent: 'space-between' }}>
              <Sk w="50%" h={10} />
              <Sk w="25%" h={10} />
            </div>
          ))}
        </SkCard>
      </div>
    </SkWrap>
  )
}

export function HabitsSkeleton() {
  return (
    <SkWrap>
      <SkStatCards n={4} />
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 16 }}>
        <SkCard>
          <Sk w="40%" h={14} style={{ marginBottom: 12 }} />
          <SkList n={8} />
        </SkCard>
        <SkCard style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <Sk w="55%" h={14} />
          <Sk w="70%" h={10} />
          <SkRing size={180} style={{ margin: '8px auto' }} />
          <Sk w="80%" h={10} style={{ margin: '0 auto' }} />
        </SkCard>
      </div>
    </SkWrap>
  )
}

export function WaterSkeleton() {
  return (
    <SkWrap>
      <SkCard style={{ border: '1px solid rgba(14,165,233,0.12)' }}>
        <div style={{ display: 'flex', gap: 24, alignItems: 'center' }}>
          <Sk w={60} h={120} r={16} style={{ flexShrink: 0 }} />
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <Sk w="30%" h={10} />
            <Sk w="50%" h={44} />
            <Sk w="40%" h={10} />
            <Sk w="100%" h={12} r={6} />
          </div>
        </div>
      </SkCard>
      <SkCard>
        <Sk w="25%" h={14} style={{ marginBottom: 16 }} />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6,1fr)', gap: 10 }}>
          {Array.from({ length: 6 }).map((_, i) => (
            <Sk key={i} w="100%" h={52} r={12} />
          ))}
        </div>
      </SkCard>
      <SkChart h={140} />
    </SkWrap>
  )
}

export function SleepSkeleton() {
  return (
    <SkWrap>
      <SkStatCards n={4} />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <SkCard style={{ border: '1px solid rgba(139,92,246,0.12)' }}>
          <Sk w="50%" h={14} style={{ marginBottom: 16 }} />
          <div
            style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 12 }}
          >
            <Sk w="100%" h={44} r={10} />
            <Sk w="100%" h={44} r={10} />
          </div>
          <Sk w="100%" h={64} r={12} style={{ marginBottom: 12 }} />
          <div style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
            {Array.from({ length: 5 }).map((_, i) => (
              <Sk key={i} w="100%" h={38} r={10} />
            ))}
          </div>
          <Sk w="100%" h={40} r={12} />
        </SkCard>
        <SkCard>
          <Sk w="45%" h={14} style={{ marginBottom: 16 }} />
          <Sk w="100%" h={180} r={12} style={{ marginBottom: 12 }} />
          <SkList n={4} gap={6} />
        </SkCard>
      </div>
    </SkWrap>
  )
}

export function StepsSkeleton() {
  return (
    <SkWrap>
      <SkStatCards n={4} />
      <SkChart h={200} />
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 16 }}>
        <SkChart h={150} />
        <SkCard style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {[1, 2, 3, 4].map((i) => (
            <div key={i} style={{ display: 'flex', justifyContent: 'space-between' }}>
              <Sk w="50%" h={10} />
              <Sk w="25%" h={10} />
            </div>
          ))}
        </SkCard>
      </div>
    </SkWrap>
  )
}

export function ProgressSkeleton() {
  return (
    <SkWrap>
      <SkStatCards n={4} />
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 16 }}>
        <SkChart h={220} />
        <SkCard style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <Sk w="50%" h={14} />
          {[1, 2, 3, 4, 5].map((i) => (
            <Sk key={i} w="100%" h={36} r={10} />
          ))}
        </SkCard>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <SkChart h={140} />
        <SkChart h={140} />
      </div>
    </SkWrap>
  )
}

export function JournalSkeleton() {
  return (
    <SkWrap>
      <SkCard>
        <Sk w="30%" h={14} style={{ marginBottom: 16 }} />
        <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
          {Array.from({ length: 5 }).map((_, i) => (
            <Sk key={i} w={48} h={48} r={12} />
          ))}
        </div>
        <Sk w="100%" h={100} r={12} style={{ marginBottom: 12 }} />
        <Sk w="100%" h={40} r={10} />
      </SkCard>
      <SkList n={6} />
    </SkWrap>
  )
}

export function CalendarSkeleton() {
  return (
    <SkWrap>
      <SkCard>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
          <Sk w={32} h={32} r={8} />
          <Sk w="30%" h={20} />
          <Sk w={32} h={32} r={8} />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 4 }}>
          {Array.from({ length: 35 }).map((_, i) => (
            <Sk key={i} w="100%" h={52} r={8} />
          ))}
        </div>
      </SkCard>
      <SkList n={4} />
    </SkWrap>
  )
}

export function AchievementsSkeleton() {
  return (
    <SkWrap>
      <SkStatCards n={4} />
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill,minmax(200px,1fr))',
          gap: 16,
        }}
      >
        {Array.from({ length: 9 }).map((_, i) => (
          <SkCard
            key={i}
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}
          >
            <Sk w={56} h={56} r={28} />
            <Sk w="70%" h={12} />
            <Sk w="85%" h={9} />
            <Sk w="100%" h={8} r={4} />
          </SkCard>
        ))}
      </div>
    </SkWrap>
  )
}

export function SettingsSkeleton() {
  return (
    <SkWrap>
      {/* Profile card */}
      <SkCard style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <Sk w={72} h={72} r={36} style={{ flexShrink: 0 }} />
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <Sk w="40%" h={18} />
          <Sk w="60%" h={10} />
          <Sk w="50%" h={10} />
        </div>
      </SkCard>
      {/* Setting sections */}
      {[1, 2, 3].map((sec) => (
        <SkCard key={sec}>
          <Sk w="35%" h={14} style={{ marginBottom: 12 }} />
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '10px 0',
                borderBottom: i < 3 ? '1px solid rgba(63,63,70,0.3)' : 'none',
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                <Sk w={120} h={11} />
                <Sk w={180} h={9} />
              </div>
              <Sk w={44} h={24} r={12} />
            </div>
          ))}
        </SkCard>
      ))}
    </SkWrap>
  )
}

export function WidgetsSkeleton() {
  return (
    <SkWrap>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill,minmax(220px,1fr))',
          gap: 16,
        }}
      >
        {Array.from({ length: 8 }).map((_, i) => (
          <SkCard key={i} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <Sk w={32} h={32} r={8} />
            <Sk w="55%" h={14} />
            <Sk w="80%" h={10} />
            <Sk w="100%" h={80} r={12} />
            <Sk w="100%" h={32} r={8} />
          </SkCard>
        ))}
      </div>
    </SkWrap>
  )
}

export function WeeklyReportSkeleton() {
  return (
    <SkWrap>
      <SkCard
        style={{
          background: 'linear-gradient(135deg,rgba(249,115,22,0.08),rgba(139,92,246,0.05))',
        }}
      >
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 20 }}>
          {[1, 2, 3].map((i) => (
            <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <Sk w="50%" h={10} />
              <Sk w="70%" h={32} />
              <Sk w="60%" h={10} />
            </div>
          ))}
        </div>
      </SkCard>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <SkChart h={180} />
        <SkChart h={180} />
      </div>
      <SkStatCards n={4} />
      <SkList n={5} />
    </SkWrap>
  )
}

export function GenericSkeleton() {
  return (
    <SkWrap>
      <SkStatCards n={4} />
      <SkChart h={200} />
      <SkList n={5} />
    </SkWrap>
  )
}
