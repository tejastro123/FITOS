import { motion } from 'framer-motion'
import { ResponsiveContainer } from 'recharts'

export default function ChartCard({
  title,
  subtitle,
  height = 256,
  children,
  action,
  className = '',
  delay = 0,
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 100, delay }}
      className={`glass-panel rounded-2xl p-6 border border-zinc-800/40 relative overflow-hidden flex flex-col justify-between ${className}`}
    >
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="font-bold text-white flex items-center gap-2 text-sm md:text-base">
            {title}
          </h3>
          {subtitle && <p className="text-xs text-zinc-500 mt-0.5">{subtitle}</p>}
        </div>
        {action && <div className="flex-shrink-0 ml-4">{action}</div>}
      </div>
      <div style={{ height: typeof height === 'number' ? `${height}px` : height }} className="w-full flex-grow">
        <ResponsiveContainer width="100%" height="100%">
          {children}
        </ResponsiveContainer>
      </div>
    </motion.div>
  )
}
