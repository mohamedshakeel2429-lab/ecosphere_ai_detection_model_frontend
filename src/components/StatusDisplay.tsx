import { motion, AnimatePresence } from 'framer-motion';
import { AIState, Message } from '../types';

interface StatusDisplayProps {
  state: AIState;
  messages: Message[];
}

const stateConfig = {
  idle: { label: 'STANDBY', color: 'text-cyan-500', dot: 'bg-cyan-500', glow: 'shadow-cyan-500/30' },
  listening: { label: 'LISTENING...', color: 'text-green-400', dot: 'bg-green-400', glow: 'shadow-green-400/30' },
  thinking: { label: 'PROCESSING...', color: 'text-blue-400', dot: 'bg-blue-400', glow: 'shadow-blue-400/30' },
  speaking: { label: 'SPEAKING', color: 'text-orange-400', dot: 'bg-orange-400', glow: 'shadow-orange-400/30' },
};

export default function StatusDisplay({ state, messages }: StatusDisplayProps) {
  const config = stateConfig[state];

  return (
    <div className="flex flex-col gap-4 w-full">
      <div className="flex items-center gap-3">
        <motion.div
          className={`w-2.5 h-2.5 rounded-full ${config.dot} shadow-lg ${config.glow}`}
          animate={state !== 'idle' ? { scale: [1, 1.4, 1], opacity: [1, 0.6, 1] } : {}}
          transition={{ duration: 0.8, repeat: Infinity }}
        />
        <motion.span
          key={state}
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          className={`text-xs font-bold tracking-widest uppercase ${config.color}`}
        >
          {config.label}
        </motion.span>
      </div>

      {state === 'thinking' && (
        <div className="flex gap-1.5 items-center">
          {[0, 1, 2, 3, 4].map(i => (
            <motion.div
              key={i}
              className="w-1 bg-blue-400 rounded-full"
              animate={{ height: ['4px', '16px', '4px'] }}
              transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.1 }}
            />
          ))}
          <span className="text-blue-400/60 text-xs ml-2 tracking-wider">Neural processing</span>
        </div>
      )}

      <div className="space-y-3 max-h-48 overflow-y-auto scrollbar-thin">
        <AnimatePresence initial={false}>
          {messages.slice(-4).map(msg => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 15, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.3 }}
              className={`p-3 rounded-lg border backdrop-blur-sm ${
                msg.role === 'user'
                  ? 'border-cyan-500/30 bg-cyan-950/20 ml-4'
                  : 'border-blue-500/30 bg-blue-950/20 mr-4'
              }`}
            >
              <p className={`text-xs uppercase tracking-widest mb-1 ${
                msg.role === 'user' ? 'text-cyan-500/60' : 'text-blue-400/60'
              }`}>
                {msg.role === 'user' ? 'YOU' : 'ECOSPHERE AI'}
              </p>
              <p className={`text-sm font-light leading-relaxed ${
                msg.role === 'user' ? 'text-cyan-200' : 'text-blue-200'
              }`}>
                {msg.text}
              </p>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
