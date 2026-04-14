import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Activity, Cpu, Wifi, Database, type LucideIcon } from 'lucide-react';

interface Metric {
  label: string;
  value: number;
  unit: string;
  icon: LucideIcon;
  color: string;
}

function useAnimatedMetrics() {
  const [metrics, setMetrics] = useState<Metric[]>([
    { label: 'Neural Load', value: 42, unit: '%', icon: Cpu, color: '#00ffff' },
    { label: 'Signal', value: 98, unit: '%', icon: Wifi, color: '#00ffaa' },
    { label: 'Memory', value: 67, unit: '%', icon: Database, color: '#0088ff' },
    { label: 'Activity', value: 55, unit: '%', icon: Activity, color: '#ffaa00' },
  ]);

  useEffect(() => {
    const interval = setInterval(() => {
      setMetrics(prev => prev.map(m => ({
        ...m,
        value: Math.max(20, Math.min(99, m.value + (Math.random() - 0.5) * 10)),
      })));
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  return metrics;
}

function MetricBar({ metric }: { metric: Metric }) {
  const Icon = metric.icon;
  return (
    <div className="flex items-center gap-3">
      <Icon className="w-3 h-3 flex-shrink-0" style={{ color: metric.color }} />
      <div className="flex-1 min-w-0">
        <div className="flex justify-between items-center mb-1">
          <span className="text-xs text-cyan-500/60 uppercase tracking-wider truncate">{metric.label}</span>
          <span className="text-xs font-mono ml-2 flex-shrink-0" style={{ color: metric.color }}>
            {Math.round(metric.value)}{metric.unit}
          </span>
        </div>
        <div className="h-0.5 bg-cyan-900/50 rounded-full overflow-hidden">
          <motion.div
            className="h-full rounded-full"
            style={{ backgroundColor: metric.color }}
            animate={{ width: `${metric.value}%` }}
            transition={{ duration: 1, ease: 'easeInOut' }}
          />
        </div>
      </div>
    </div>
  );
}

function WaveformDisplay() {
  const bars = Array.from({ length: 20 }, (_, i) => i);

  return (
    <div className="flex items-center justify-center gap-0.5 h-8">
      {bars.map(i => (
        <motion.div
          key={i}
          className="w-1 bg-cyan-400 rounded-full"
          animate={{
            height: ['4px', `${8 + Math.random() * 20}px`, '4px'],
          }}
          transition={{
            duration: 0.5 + Math.random() * 0.5,
            repeat: Infinity,
            delay: i * 0.05,
            ease: 'easeInOut',
          }}
          style={{ opacity: 0.4 + (i / bars.length) * 0.6 }}
        />
      ))}
    </div>
  );
}

export default function SystemMetrics() {
  const metrics = useAnimatedMetrics();
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const interval = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <span className="text-xs text-cyan-400 uppercase tracking-widest font-bold">System Metrics</span>
        <span className="text-xs font-mono text-cyan-500/50">
          {time.toLocaleTimeString()}
        </span>
      </div>

      <div className="flex flex-col gap-3">
        {metrics.map(m => (
          <MetricBar key={m.label} metric={m} />
        ))}
      </div>

      <div className="pt-2 border-t border-cyan-500/20">
        <p className="text-xs text-cyan-500/50 uppercase tracking-wider mb-2">Audio Input</p>
        <WaveformDisplay />
      </div>

      <div className="flex gap-2">
        {['YOLO', 'Mistral', 'Gemini'].map((api, i) => (
          <div
            key={api}
            className="flex-1 text-center py-1 rounded border text-xs uppercase tracking-wider"
            style={{
              borderColor: 'rgba(0,255,255,0.15)',
              color: 'rgba(0,255,255,0.3)',
            }}
          >
            <motion.span
              animate={{ opacity: [0.3, 0.6, 0.3] }}
              transition={{ duration: 2, repeat: Infinity, delay: i * 0.5 }}
            >
              {api}
            </motion.span>
          </div>
        ))}
      </div>
    </div>
  );
}
