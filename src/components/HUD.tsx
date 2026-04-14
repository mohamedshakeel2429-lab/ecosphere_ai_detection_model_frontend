import { motion } from 'framer-motion';
import { AIState } from '../types';

interface HUDProps {
  state: AIState;
}

function CornerBrackets() {
  const size = 24;
  return (
    <>
      <div className="absolute top-4 left-4">
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <path d={`M${size},0 L0,0 L0,${size}`} fill="none" stroke="#00ffff" strokeWidth="1.5" opacity="0.6" />
        </svg>
      </div>
      <div className="absolute top-4 right-4">
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <path d={`M0,0 L${size},0 L${size},${size}`} fill="none" stroke="#00ffff" strokeWidth="1.5" opacity="0.6" />
        </svg>
      </div>
      <div className="absolute bottom-4 left-4">
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <path d={`M0,0 L0,${size} L${size},${size}`} fill="none" stroke="#00ffff" strokeWidth="1.5" opacity="0.6" />
        </svg>
      </div>
      <div className="absolute bottom-4 right-4">
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <path d={`M${size},0 L${size},${size} L0,${size}`} fill="none" stroke="#00ffff" strokeWidth="1.5" opacity="0.6" />
        </svg>
      </div>
    </>
  );
}

function RotatingRing({ size, duration, opacity }: { size: number; duration: number; opacity: number }) {
  return (
    <motion.div
      className="absolute rounded-full border border-cyan-500/20"
      style={{
        width: size,
        height: size,
        top: '50%',
        left: '50%',
        marginLeft: -size / 2,
        marginTop: -size / 2,
      }}
      animate={{ rotate: 360 }}
      transition={{ duration, repeat: Infinity, ease: 'linear' }}
    >
      <div
        className="absolute top-0 left-1/2 w-1.5 h-1.5 rounded-full bg-cyan-400"
        style={{ transform: 'translate(-50%, -50%)', opacity, boxShadow: '0 0 8px #00ffff' }}
      />
    </motion.div>
  );
}

function GridBackground() {
  return (
    <div
      className="absolute inset-0 pointer-events-none opacity-10"
      style={{
        backgroundImage: `
          linear-gradient(rgba(0,255,255,0.3) 1px, transparent 1px),
          linear-gradient(90deg, rgba(0,255,255,0.3) 1px, transparent 1px)
        `,
        backgroundSize: '60px 60px',
      }}
    />
  );
}

function SideHUD({ side }: { side: 'left' | 'right' }) {
  const bars = [80, 55, 90, 40, 70, 60, 85, 45];
  return (
    <div className={`absolute top-1/2 -translate-y-1/2 ${side === 'left' ? 'left-4' : 'right-4'} flex flex-col gap-1.5`}>
      {bars.map((w, i) => (
        <motion.div
          key={i}
          className="h-0.5 bg-cyan-500/40 rounded-full"
          style={{ width: w * 0.4 }}
          animate={{ opacity: [0.3, 0.8, 0.3], scaleX: [0.8, 1, 0.8] }}
          transition={{ duration: 2 + i * 0.3, repeat: Infinity, delay: i * 0.2 }}
        />
      ))}
    </div>
  );
}

function TopBar() {
  return (
    <div className="absolute top-6 left-1/2 -translate-x-1/2 flex items-center gap-3">
      <motion.div
        className="w-16 h-px bg-gradient-to-r from-transparent to-cyan-500/60"
        animate={{ opacity: [0.4, 1, 0.4] }}
        transition={{ duration: 3, repeat: Infinity }}
      />
      <div className="flex items-center gap-2">
        <motion.div
          className="w-1 h-1 rounded-full bg-cyan-400"
          animate={{ opacity: [1, 0.3, 1] }}
          transition={{ duration: 1, repeat: Infinity }}
        />
        <span className="text-cyan-500/50 text-xs tracking-widest uppercase">EcoSphere</span>
        <motion.div
          className="w-1 h-1 rounded-full bg-cyan-400"
          animate={{ opacity: [1, 0.3, 1] }}
          transition={{ duration: 1, repeat: Infinity, delay: 0.5 }}
        />
      </div>
      <motion.div
        className="w-16 h-px bg-gradient-to-l from-transparent to-cyan-500/60"
        animate={{ opacity: [0.4, 1, 0.4] }}
        transition={{ duration: 3, repeat: Infinity }}
      />
    </div>
  );
}

function CircularHUD({ state }: { state: AIState }) {
  const stateColor = state === 'listening' ? '#00ffaa'
    : state === 'thinking' ? '#0088ff'
    : state === 'speaking' ? '#ff6600'
    : '#00ffff';

  return (
    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none">
      <motion.svg
        width="480"
        height="480"
        viewBox="0 0 480 480"
        animate={{ rotate: 360 }}
        transition={{ duration: 40, repeat: Infinity, ease: 'linear' }}
      >
        <circle cx="240" cy="240" r="230" fill="none" stroke={stateColor} strokeWidth="0.5" strokeOpacity="0.15" strokeDasharray="4 8" />
        <circle cx="240" cy="240" r="200" fill="none" stroke={stateColor} strokeWidth="0.3" strokeOpacity="0.1" />
      </motion.svg>

      <motion.svg
        className="absolute top-0 left-0"
        width="480"
        height="480"
        viewBox="0 0 480 480"
        animate={{ rotate: -360 }}
        transition={{ duration: 25, repeat: Infinity, ease: 'linear' }}
      >
        <circle cx="240" cy="240" r="215" fill="none" stroke={stateColor} strokeWidth="0.5" strokeOpacity="0.2" strokeDasharray="2 20" />
      </motion.svg>
    </div>
  );
}

export default function HUD({ state }: HUDProps) {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      <GridBackground />
      <CornerBrackets />
      <TopBar />
      <SideHUD side="left" />
      <SideHUD side="right" />
      <CircularHUD state={state} />
      <RotatingRing size={520} duration={30} opacity={0.8} />
      <RotatingRing size={600} duration={45} opacity={0.5} />
    </div>
  );
}
