import { motion, AnimatePresence } from 'framer-motion';
import { Mic, MicOff, Volume2, AlertCircle } from 'lucide-react';
import { AIState, MicPermission } from '../types';

interface VoiceControlProps {
  state: AIState;
  isListening: boolean;
  transcript: string;
  supported: boolean;
  micPermission: MicPermission;
  speechError: string | null;
  onStartListening: () => void;
  onStopListening: () => void;
}

// Stable heights computed once at module load — NOT inside the component.
// Putting Math.random() inside JSX re-runs on every render and makes bars flicker.
const BAR_PEAKS = Array.from({ length: 12 }, () => Math.floor(Math.random() * 24 + 8));

export default function VoiceControl({
  state,
  isListening,
  transcript,
  supported,
  micPermission,
  speechError,
  onStartListening,
  onStopListening,
}: VoiceControlProps) {
  const handleMicClick = () => {
    if (isListening) {
      onStopListening();
    } else {
      onStartListening();
    }
  };

  const isDisabled = !supported || state === 'thinking' || state === 'speaking';
  const hasMicError = micPermission === 'denied' || micPermission === 'unavailable';

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative">
        {/* Pulsing rings while listening */}
        {isListening && (
          <>
            {[1.5, 2, 2.5, 3].map((scale, i) => (
              <motion.div
                key={i}
                className="absolute inset-0 rounded-full border border-cyan-400/30"
                animate={{ scale: [1, scale], opacity: [0.5, 0] }}
                transition={{ duration: 2, repeat: Infinity, delay: i * 0.3, ease: 'easeOut' }}
              />
            ))}
          </>
        )}

        <motion.button
          onClick={handleMicClick}
          disabled={isDisabled}
          className={`relative w-16 h-16 rounded-full border-2 flex items-center justify-center transition-all duration-300 disabled:opacity-40 disabled:cursor-not-allowed ${
            hasMicError
              ? 'border-red-500/60 bg-red-950/30 text-red-400'
              : isListening
              ? 'border-cyan-400 bg-cyan-400/20 text-cyan-400'
              : 'border-cyan-500/50 bg-cyan-950/30 text-cyan-500 hover:border-cyan-400 hover:bg-cyan-400/10'
          }`}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          style={{
            boxShadow: hasMicError
              ? '0 0 20px rgba(255,68,68,0.2)'
              : isListening
              ? '0 0 30px rgba(0,255,255,0.4), 0 0 60px rgba(0,255,255,0.2)'
              : '0 0 15px rgba(0,255,255,0.1)',
          }}
        >
          {hasMicError ? (
            <AlertCircle className="w-6 h-6" />
          ) : isListening ? (
            <MicOff className="w-6 h-6" />
          ) : (
            <Mic className="w-6 h-6" />
          )}
        </motion.button>

        {/* REC dot */}
        {isListening && (
          <motion.div
            className="absolute -top-2 -left-2 w-4 h-4 bg-red-500 rounded-full"
            animate={{ scale: [1, 1.2, 1] }}
            transition={{ duration: 1, repeat: Infinity }}
            style={{ boxShadow: '0 0 10px #ff0000' }}
          />
        )}

        {state === 'speaking' && (
          <motion.div
            className="absolute -top-1 -right-1 w-5 h-5 bg-orange-500 rounded-full flex items-center justify-center"
            animate={{ scale: [1, 1.2, 1] }}
            transition={{ duration: 0.5, repeat: Infinity }}
          >
            <Volume2 className="w-3 h-3 text-white" />
          </motion.div>
        )}
      </div>

      {/* Waveform — uses stable BAR_PEAKS so heights never jitter on re-render */}
      {isListening && (
        <div className="flex items-center gap-1 h-8">
          {BAR_PEAKS.map((peakH, i) => (
            <motion.div
              key={i}
              className="w-1 bg-cyan-400 rounded-full"
              animate={{ height: [4, peakH, 4], opacity: [0.4, 1, 0.4] }}
              transition={{
                duration: 0.5 + i * 0.04,
                repeat: Infinity,
                repeatType: 'reverse',
                delay: i * 0.05,
              }}
            />
          ))}
        </div>
      )}

      {/* Live transcript */}
      <AnimatePresence>
        {transcript && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="max-w-xs text-center"
          >
            <p className="text-xs text-cyan-400/60 uppercase tracking-widest mb-1">Detected Input</p>
            <p className="text-cyan-300 text-sm font-light italic">"{transcript}"</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mic / speech error */}
      <AnimatePresence>
        {speechError && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="max-w-xs text-center px-3 py-2 rounded-lg border border-red-500/30 bg-red-950/20"
          >
            <p className="text-red-400 text-xs leading-relaxed">{speechError}</p>
          </motion.div>
        )}
      </AnimatePresence>

      {!supported && !speechError && (
        <p className="text-red-400/70 text-xs text-center">
          Speech recognition not supported. Use Chrome or Edge.
        </p>
      )}
    </div>
  );
}
