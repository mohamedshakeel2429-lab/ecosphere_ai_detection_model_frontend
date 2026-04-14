import { useState, useCallback, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Zap, Settings, Bell, ChevronRight, Sparkles, Bug, X } from 'lucide-react';
import AISphere from './AISphere';
import VoiceControl from './VoiceControl';
import StatusDisplay from './StatusDisplay';
import CameraView from './CameraView';
import SystemMetrics from './SystemMetrics';
import HUD from './HUD';
import IdeaGallery from './IdeaGallery';
import { useSpeech } from '../hooks/useSpeech';
import { useAIResponse } from '../hooks/useAIResponse';
import { AIState, Message, IdeaResult } from '../types';
import { analyzeObject, generateIdeaImages, AIAnalysisData } from '../utils/api';

// ── Scan carousel (decorative) ────────────────────────────────────────────────

const SCAN_IMAGES = [
  'https://images.pexels.com/photos/2582937/pexels-photo-2582937.jpeg?w=800',
  'https://images.pexels.com/photos/1181298/pexels-photo-1181298.jpeg?w=800',
  'https://images.pexels.com/photos/373543/pexels-photo-373543.jpeg?w=800',
];

function ScanCarousel() {
  const [current, setCurrent] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setCurrent(p => (p + 1) % SCAN_IMAGES.length), 4000);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="relative w-full h-full overflow-hidden rounded-full">
      {SCAN_IMAGES.map((src, i) => (
        <motion.img
          key={src}
          src={src}
          alt="scan"
          className="absolute inset-0 w-full h-full object-cover"
          animate={{ opacity: i === current ? 0.15 : 0, rotate: i === current ? [0, 5] : 0, scale: i === current ? [1, 1.05] : 1 }}
          transition={{ duration: 4, ease: 'easeInOut' }}
        />
      ))}
    </div>
  );
}

function GlassPanel({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-xl border border-cyan-500/20 backdrop-blur-md p-4 glassmorphism ${className}`}>
      {children}
    </div>
  );
}

// ── Debug Panel ───────────────────────────────────────────────────────────────

interface DebugPanelProps {
  aiState: AIState;
  isListening: boolean;
  transcript: string;
  micPermission: string;
  speechError: string | null;
  log: string[];
  onClose: () => void;
}

function DebugPanel({ aiState, isListening, transcript, micPermission, speechError, log, onClose }: DebugPanelProps) {
  const dot = (ok: boolean) => (
    <span className={`inline-block w-1.5 h-1.5 rounded-full mr-1.5 ${ok ? 'bg-green-400' : 'bg-red-400'}`} />
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
      className="fixed bottom-16 right-4 z-50 w-80 rounded-xl border border-cyan-500/30 backdrop-blur-md bg-black/80 overflow-hidden"
      style={{ boxShadow: '0 0 30px rgba(0,255,255,0.1)' }}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-cyan-500/20">
        <span className="text-xs font-bold tracking-widest uppercase text-cyan-400">
          Voice Pipeline Debug
        </span>
        <button onClick={onClose} className="text-cyan-500/50 hover:text-cyan-400">
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Status rows */}
      <div className="px-4 py-3 space-y-1.5 border-b border-cyan-500/20">
        <div className="flex justify-between text-xs">
          <span className="text-cyan-500/60">Mic Permission</span>
          <span className={micPermission === 'granted' ? 'text-green-400' : micPermission === 'unknown' ? 'text-yellow-400' : 'text-red-400'}>
            {micPermission.toUpperCase()}
          </span>
        </div>
        <div className="flex justify-between text-xs">
          <span className="text-cyan-500/60">Listening</span>
          <span className={isListening ? 'text-green-400' : 'text-cyan-400/50'}>
            {dot(isListening)}{isListening ? 'ON' : 'OFF'}
          </span>
        </div>
        <div className="flex justify-between text-xs">
          <span className="text-cyan-500/60">AI State</span>
          <span className="text-cyan-300 uppercase">{aiState}</span>
        </div>
        <div className="flex justify-between text-xs">
          <span className="text-cyan-500/60">Transcript</span>
          <span className="text-cyan-300 truncate max-w-[150px] text-right">
            {transcript ? `"${transcript}"` : '—'}
          </span>
        </div>
        {speechError && (
          <div className="text-xs text-red-400 bg-red-950/30 rounded px-2 py-1 mt-1">
            {speechError}
          </div>
        )}
      </div>

      {/* Pipeline log */}
      <div className="px-4 py-3">
        <p className="text-xs text-cyan-500/50 uppercase tracking-widest mb-2">Pipeline Log</p>
        <div className="space-y-1 max-h-32 overflow-y-auto">
          {log.length === 0 ? (
            <p className="text-cyan-500/30 text-xs">No events yet.</p>
          ) : (
            [...log].reverse().map((entry, i) => (
              <p key={i} className="text-xs text-cyan-300/70 font-mono leading-relaxed">
                {entry}
              </p>
            ))
          )}
        </div>
      </div>
    </motion.div>
  );
}

// ── Dashboard ─────────────────────────────────────────────────────────────────

export default function Dashboard() {
  const [aiState, setAiState] = useState<AIState>('idle');
  const [messages, setMessages] = useState<Message[]>([]);
  const {
    transcript, isListening, startListening, stopListening, speak, supported,
    micPermission, speechError,
  } = useSpeech();
  const { generateResponse } = useAIResponse();
  const cameraViewRef = useRef<{ handleScan: () => void } | null>(null);

  // Debug panel
  const [showDebug, setShowDebug]   = useState(false);
  const [debugLog, setDebugLog]     = useState<string[]>([]);

  const addLog = useCallback((msg: string) => {
    const ts = new Date().toLocaleTimeString('en-GB', { hour12: false });
    const entry = `[${ts}] ${msg}`;
    console.log(`[Pipeline] ${msg}`);
    setDebugLog(prev => [...prev.slice(-19), entry]); // keep last 20 entries
  }, []);

  // Backend module status
  const [backendStatus, setBackendStatus] = useState<Record<string, { status: string; color: string }>>({
    yolo:    { status: 'Checking...', color: '#ffaa00' },
    mistral: { status: 'Checking...', color: '#ffaa00' },
    gemini:  { status: 'Checking...', color: '#ffaa00' },
    core:    { status: 'Online',      color: '#00ffff' },
  });

  // Gemini intelligence layer state
  const [ideaResult, setIdeaResult]           = useState<IdeaResult | null>(null);
  const [ideaImages, setIdeaImages]           = useState<string[]>([]);
  const [isLoadingImages, setIsLoadingImages] = useState(false);
  const [showIdeaGallery, setShowIdeaGallery] = useState(false);
  const [isAnalyzingGemini, setIsAnalyzingGemini] = useState(false);

  // Ref so handleSpeechResult can read the latest ideaResult without being
  // recreated every time a scan completes (avoids stale closure in useCallback).
  const ideaResultRef = useRef<IdeaResult | null>(null);
  useEffect(() => { ideaResultRef.current = ideaResult; }, [ideaResult]);

  // ── Voice intent patterns ───────────────────────────────────────────────────

  // Matches any phrase that means "look at / scan what's in front of you"
  // "Scan" as a verb command — does NOT match noun uses like "from the last scan" or "scan results"
  const SCAN_PATTERNS = [
    /analy[sz]/i,
    /\bscan (this|it|that|now|please|for me)\b/i,  // verb: "scan this", "scan now"
    /can (you |u )?(please )?scan/i,                // "can you scan"
    /please scan/i,
    /start (a |the )?scan/i,
    /run (a |the )?scan/i,
    /do (a |the )?scan/i,
    /what.*in front/i,
    /what do you see/i,
    /what.*can you see/i,
    /look at (this|that|it)/i,
    /\bdetect\b/i,
    /identify (this|that|what)/i,
    /what.*is this/i,
    /in front of you/i,
    /use (the |your )?camera/i,
    /check (what|this|that)/i,
    /capture (this|that|it)/i,
    /tell me what.*(there|here|front|see)/i,
  ];

  // Gallery intent — checked FIRST so "reuse ideas from the scan" goes here,
  // not to scan intent (even though the word "scan" appears in the phrase).
  const GALLERY_PATTERNS = [
    /show.*(image|picture|photo|idea)/i,
    /(reuse|recycl|upcycl).*(idea|image|how)/i,
    /idea.*(reuse|recycl|upcycl)/i,
    /what can (i|we) do with/i,
    /how (to|can|do) (i |we )?(reuse|recycle|repurpose)/i,
    /idea(s)?( for| to| about)/i,
    /show.*(result|gallery|scan result)/i,  // "scan result" not bare "scan"
    /open (the )?(gallery|ideas|result)/i,
    /creative (use|way|idea)/i,
    /\brepurpose\b/i,
    /some (image|idea|picture)/i,
    /\breuse\b/i,                           // any mention of "reuse" → gallery
    /ways? to (use|recycle|reduce)/i,
  ];

  // ── Voice flow ──────────────────────────────────────────────────────────────

  const handleSpeechResult = useCallback(async (text: string) => {
    if (!text.trim()) return;

    addLog(`Voice captured: "${text}"`);
    setMessages(prev => [...prev, { id: Date.now().toString(), role: 'user', text, timestamp: new Date() }]);

    // Convenience: add assistant reply, speak it, then go idle
    const respondWith = (reply: string, afterSpeak?: () => void) => {
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(), role: 'assistant', text: reply, timestamp: new Date(),
      }]);
      setAiState('speaking');
      addLog('Speaking response...');
      speak(reply, () => { setAiState('idle'); addLog('Done — back to idle'); afterSpeak?.(); });
    };

    // ── Intent: Show idea gallery (checked FIRST — higher priority) ─────────
    // Must come before scan so "show reuse ideas from the scan" → gallery, not scan.
    if (GALLERY_PATTERNS.some(p => p.test(text))) {
      addLog('Intent: GALLERY detected');
      const current = ideaResultRef.current;
      if (current) {
        setShowIdeaGallery(true);
        respondWith(`Opening the reuse ideas for ${current.object}. Here are creative ways to repurpose it.`);
      } else {
        respondWith(
          'No scan results yet. First scan an object with the camera, then ask me to show ideas and I will open the gallery.',
        );
      }
      return;
    }

    // ── Intent: Camera scan ─────────────────────────────────────────────────
    if (SCAN_PATTERNS.some(p => p.test(text))) {
      addLog('Intent: SCAN detected');
      if (cameraViewRef.current?.handleScan) {
        respondWith(
          'Activating visual scan. Analysing what is in front of the camera now.',
          () => cameraViewRef.current?.handleScan(),
        );
      } else {
        respondWith(
          'The camera is not active yet. Please start the camera in the Vision Module on the right, then ask me to scan again.',
        );
      }
      return;
    }

    // ── Regular LLM chat ────────────────────────────────────────────────────
    setAiState('thinking');
    addLog('Sending to backend...');
    const response = await generateResponse(text);

    addLog(`Response received: "${response.slice(0, 60)}${response.length > 60 ? '…' : ''}"`);
    setMessages(prev => [...prev, { id: (Date.now() + 1).toString(), role: 'assistant', text: response, timestamp: new Date() }]);
    setAiState('speaking');
    addLog('Speaking response...');
    speak(response, () => { setAiState('idle'); addLog('Done — back to idle'); });
  }, [generateResponse, speak, addLog]);

  // Drive aiState from isListening — NOT from the button click.
  //
  // Why: startListening() is async (awaits getUserMedia). If we call
  // setAiState('listening') in the click handler, React renders the intermediate
  // frame aiState='listening' + isListening=false, which immediately triggers
  // the effect below and resets aiState back to 'idle' before the mic opens.
  // Tying aiState to isListening eliminates the race condition entirely.
  useEffect(() => {
    if (isListening && aiState === 'idle') {
      setAiState('listening');
      addLog('Recognition started — listening...');
    }
  }, [isListening, aiState, addLog]);

  // When recognition ends, either process the transcript or return to idle.
  // This is the single trigger point — do NOT also call handleSpeechResult
  // in handleStopListening or it will double-fire.
  useEffect(() => {
    if (!isListening && aiState === 'listening') {
      if (transcript.trim()) {
        handleSpeechResult(transcript);
      } else {
        setAiState('idle');
        addLog('No speech detected — back to idle');
      }
    }
  }, [isListening, transcript, aiState, handleSpeechResult, addLog]);

  // If mic permission fails while we're in 'listening' state, reset to idle
  useEffect(() => {
    if (speechError && aiState === 'listening' && !isListening) {
      setAiState('idle');
      addLog(`Mic error: ${speechError}`);
    }
  }, [speechError, aiState, isListening, addLog]);

  const handleStartListening = useCallback(() => {
    addLog('Mic button pressed — requesting microphone...');
    startListening(); // aiState is set to 'listening' by the useEffect above once isListening becomes true
  }, [startListening, addLog]);

  const handleStopListening = useCallback(() => {
    addLog('Stop button pressed — awaiting recognition.onend...');
    stopListening(); // recognition.onend → setIsListening(false) → triggers useEffect above
  }, [stopListening, addLog]);

  // ── Scan button ─────────────────────────────────────────────────────────────

  const handleScanNow = useCallback(() => {
    if (aiState !== 'idle') return;
    if (cameraViewRef.current?.handleScan) {
      cameraViewRef.current.handleScan();
    } else {
      const msg = "Camera not active. Please start the camera in the Vision Module panel first, then click Scan Now to analyse objects.";
      setMessages(prev => [...prev, { id: Date.now().toString(), role: 'user', text: 'Scan Now clicked', timestamp: new Date() }]);
      setAiState('thinking');
      setTimeout(() => {
        setMessages(prev => [...prev, { id: (Date.now() + 1).toString(), role: 'assistant', text: msg, timestamp: new Date() }]);
        setAiState('speaking');
        speak(msg, () => setAiState('idle'));
      }, 1200);
    }
  }, [aiState, speak]);

  // ── YOLO result → message feed ──────────────────────────────────────────────

  const handleCameraResult = useCallback((_detectedObject: string, aiData: AIAnalysisData) => {
    setMessages(prev => [
      ...prev,
      {
        id: Date.now().toString(),
        role: 'assistant',
        text: aiData.description,
        timestamp: new Date(),
      },
    ]);
  }, []);

  // ── Gemini + image gen layer ────────────────────────────────────────────────

  const handleScanComplete = useCallback(async (blob: Blob, detectedObject: string) => {
    setIsAnalyzingGemini(true);
    setIdeaResult(null);
    setIdeaImages([]);

    setMessages(prev => [
      ...prev,
      {
        id: Date.now().toString(),
        role: 'assistant',
        text: `Analysing reuse potential for "${detectedObject}" with Gemini Vision...`,
        timestamp: new Date(),
      },
    ]);

    try {
      const result = await analyzeObject(blob, detectedObject);
      setIdeaResult(result);
      setShowIdeaGallery(true);
      setIsAnalyzingGemini(false);

      setIsLoadingImages(true);
      generateIdeaImages(result.ideas, detectedObject)
        .then(r => setIdeaImages(r.images))
        .catch(() => setIdeaImages([]))
        .finally(() => setIsLoadingImages(false));

      const ideasSpeech =
        `Here are 3 creative reuse ideas for the ${detectedObject}. ` +
        `First: ${result.ideas[0]}. ` +
        `Second: ${result.ideas[1]}. ` +
        `Third: ${result.ideas[2]}.`;

      const trySpeak = () => {
        if (window.speechSynthesis?.speaking) { setTimeout(trySpeak, 600); return; }
        speak(ideasSpeech, () => setAiState('idle'));
      };
      setTimeout(trySpeak, 800);

    } catch {
      setIsAnalyzingGemini(false);
      setMessages(prev => [
        ...prev,
        {
          id: Date.now().toString(),
          role: 'assistant',
          text: 'AI analysis unavailable. Check your connection and try again.',
          timestamp: new Date(),
        },
      ]);
    }
  }, [speak]);

  // ── Health check ────────────────────────────────────────────────────────────

  useEffect(() => {
    const check = async () => {
      try {
        const res = await fetch('http://127.0.0.1:5000/health', { signal: AbortSignal.timeout(3000) });
        if (!res.ok) throw new Error();
        const data = await res.json();
        setBackendStatus({
          yolo:    { status: data.modules.yolo    === 'ready'    ? 'Ready'    : 'Pending',  color: '#00ffaa' },
          mistral: { status: data.modules.mistral === 'ready'    ? 'Ready'    : 'Offline',  color: data.modules.mistral === 'ready' ? '#00ffaa' : '#ff4444' },
          gemini:  { status: data.modules.gemini  === 'ready'    ? 'Ready'    : 'Fallback', color: data.modules.gemini === 'ready' ? '#00ffaa' : '#ffaa00' },
          core:    { status: 'Online', color: '#00ffff' },
        });
      } catch {
        setBackendStatus({
          yolo:    { status: 'Offline', color: '#ff4444' },
          mistral: { status: 'Offline', color: '#ff4444' },
          gemini:  { status: 'Offline', color: '#ff4444' },
          core:    { status: 'Online',  color: '#00ffff' },
        });
      }
    };
    check();
    const id = setInterval(check, 30000);
    return () => clearInterval(id);
  }, []);

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <div className="relative w-full h-screen overflow-hidden bg-black">
      {/* Background */}
      <div
        className="absolute inset-0"
        style={{ background: 'radial-gradient(ellipse at 50% 50%, rgba(0,40,80,0.4) 0%, rgba(0,10,30,0.8) 50%, #000 100%)' }}
      />

      <HUD state={aiState} />

      {/* Corner decorations */}
      <div className="absolute top-4 left-4  w-16 h-16 border-l-2 border-t-2 border-cyan-500/30" />
      <div className="absolute top-4 right-4 w-16 h-16 border-r-2 border-t-2 border-cyan-500/30" />
      <div className="absolute bottom-4 left-4  w-16 h-16 border-l-2 border-b-2 border-cyan-500/30" />
      <div className="absolute bottom-4 right-4 w-16 h-16 border-r-2 border-b-2 border-cyan-500/30" />

      {/* Scan lines */}
      <div className="absolute inset-0 pointer-events-none opacity-5">
        <div className="w-full h-full" style={{ backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,255,255,0.1) 2px, rgba(0,255,255,0.1) 4px)' }} />
      </div>

      {/* ── Three-column layout ── */}
      <div className="relative z-10 flex h-full">

        {/* Left sidebar */}
        <motion.div
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6 }}
          className="w-80 flex-shrink-0 p-4 flex flex-col gap-4 overflow-y-auto"
        >
          <div className="flex items-center justify-between py-2">
            <div className="flex items-center gap-2">
              <motion.div
                className="w-2 h-2 rounded-full bg-cyan-400"
                animate={{ opacity: [1, 0.4, 1] }}
                transition={{ duration: 1.5, repeat: Infinity }}
                style={{ boxShadow: '0 0 8px #00ffff' }}
              />
              <span className="text-cyan-400 text-sm font-bold tracking-widest uppercase neon-text">EcoSphere AI</span>
            </div>
            <div className="flex items-center gap-2 text-cyan-500/40">
              <motion.button
                onClick={() => setShowDebug(v => !v)}
                className={`hover:text-cyan-400 cursor-pointer transition-colors ${showDebug ? 'text-cyan-400' : ''}`}
                title="Toggle voice pipeline debug panel"
                whileTap={{ scale: 0.9 }}
              >
                <Bug className="w-4 h-4" />
              </motion.button>
              <Bell     className="w-4 h-4 hover:text-cyan-400 cursor-pointer transition-colors" />
              <Settings className="w-4 h-4 hover:text-cyan-400 cursor-pointer transition-colors" />
            </div>
          </div>

          <div className="hud-line my-3" />

          <GlassPanel>
            <StatusDisplay state={aiState} messages={messages} />
          </GlassPanel>

          <GlassPanel>
            <SystemMetrics />
          </GlassPanel>
        </motion.div>

        {/* Centre */}
        <div className="flex-1 relative flex flex-col items-center justify-center">
          <div className="w-full h-full max-w-lg">
            <AISphere state={aiState} />
          </div>

          <div className="absolute bottom-10 flex flex-col items-center gap-6">
            <VoiceControl
              state={aiState}
              isListening={isListening}
              transcript={transcript}
              supported={supported}
              micPermission={micPermission}
              speechError={speechError}
              onStartListening={handleStartListening}
              onStopListening={handleStopListening}
            />

            {/* Scan Now button */}
            <motion.button
              onClick={handleScanNow}
              disabled={aiState !== 'idle'}
              className="relative px-8 py-3 rounded-full text-sm uppercase tracking-widest font-bold overflow-hidden disabled:opacity-40 disabled:cursor-not-allowed"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              style={{
                border: '1px solid rgba(0,255,255,0.5)',
                color: '#00ffff',
                background: 'rgba(0,255,255,0.05)',
                boxShadow: '0 0 20px rgba(0,255,255,0.2), inset 0 0 20px rgba(0,255,255,0.05)',
              }}
            >
              <div className="absolute inset-0 overflow-hidden rounded-full">
                <ScanCarousel />
              </div>
              <span className="relative z-10 flex items-center gap-2">
                <Zap className="w-4 h-4" />
                Scan Now
                <ChevronRight className="w-4 h-4" />
              </span>
              <motion.div
                className="absolute inset-0 rounded-full border border-cyan-400/30"
                animate={{ scale: [1, 1.15], opacity: [0.5, 0] }}
                transition={{ duration: 2, repeat: Infinity, ease: 'easeOut' }}
              />
            </motion.button>

            {/* Status line */}
            <AnimatePresence mode="wait">
              {isAnalyzingGemini ? (
                <motion.div
                  key="gemini-analyzing"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  className="flex items-center gap-2"
                >
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
                  >
                    <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                  </motion.div>
                  <p className="text-cyan-400/70 text-xs uppercase tracking-widest">
                    Analysing with Gemini Vision...
                  </p>
                </motion.div>
              ) : ideaResult && !showIdeaGallery ? (
                <motion.button
                  key="view-ideas"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  onClick={() => setShowIdeaGallery(true)}
                  className="flex items-center gap-2 px-4 py-1.5 rounded-full text-xs uppercase tracking-widest"
                  style={{
                    border: '1px solid rgba(0,255,255,0.35)',
                    color: '#00ffff',
                    background: 'rgba(0,255,255,0.05)',
                  }}
                >
                  <Sparkles className="w-3 h-3" />
                  View Reuse Ideas
                </motion.button>
              ) : aiState !== 'idle' ? (
                <motion.div
                  key="ai-state"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  className="text-center"
                >
                  <p className="text-cyan-400/60 text-xs uppercase tracking-widest">
                    {aiState === 'listening' && '● Listening to your voice...'}
                    {aiState === 'thinking'  && '◈ Neural processing active...'}
                    {aiState === 'speaking'  && '◉ Transmitting response...'}
                  </p>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>
        </div>

        {/* Right sidebar */}
        <motion.div
          initial={{ opacity: 0, x: 30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6 }}
          className="w-80 flex-shrink-0 p-4 flex flex-col gap-4 overflow-y-auto"
        >
          <div className="py-2">
            <p className="text-cyan-400/40 text-xs uppercase tracking-widest">Vision Module</p>
          </div>

          <GlassPanel>
            <CameraView
              ref={cameraViewRef}
              onStateChange={setAiState}
              onResult={handleCameraResult}
              onScanComplete={handleScanComplete}
            />
          </GlassPanel>

          {/* AI Module Status */}
          <GlassPanel>
            <div className="flex flex-col gap-3">
              <p className="text-xs text-cyan-400 uppercase tracking-widest font-bold">AI Module Status</p>
              {[
                { name: 'YOLO Detection',  ...backendStatus.yolo    },
                { name: 'Mistral LLM',     ...backendStatus.mistral },
                { name: 'Gemini Vision',   ...backendStatus.gemini  },
                { name: 'EcoSphere Core',  ...backendStatus.core    },
              ].map(api => (
                <div key={api.name} className="flex items-center justify-between">
                  <span className="text-xs text-cyan-300/70">{api.name}</span>
                  <div className="flex items-center gap-1.5">
                    <motion.div
                      className="w-1.5 h-1.5 rounded-full"
                      style={{ backgroundColor: api.color }}
                      animate={{ opacity: [1, 0.4, 1] }}
                      transition={{ duration: 2, repeat: Infinity, delay: Math.random() }}
                    />
                    <span className="text-xs" style={{ color: api.color }}>{api.status}</span>
                  </div>
                </div>
              ))}
            </div>
          </GlassPanel>

          {/* Last scan summary */}
          <AnimatePresence>
            {ideaResult && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
              >
                <GlassPanel>
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <p className="text-xs text-cyan-400 uppercase tracking-widest font-bold">Last Scan</p>
                      <motion.button
                        onClick={() => setShowIdeaGallery(true)}
                        className="flex items-center gap-1 text-xs text-cyan-400/60 hover:text-cyan-300 transition-colors"
                        whileHover={{ x: 2 }}
                      >
                        <Sparkles className="w-3 h-3" />
                        View ideas
                      </motion.button>
                    </div>
                    <p className="text-cyan-300 text-sm font-medium capitalize">{ideaResult.object}</p>
                    {ideaResult.ideas.slice(0, 2).map((idea, i) => (
                      <p key={i} className="text-cyan-500/50 text-xs leading-relaxed">
                        {i + 1}. {idea}
                      </p>
                    ))}
                  </div>
                </GlassPanel>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Quick Commands */}
          <GlassPanel>
            <div className="flex flex-col gap-3">
              <p className="text-xs text-cyan-400 uppercase tracking-widest font-bold">Quick Commands</p>
              {['Environmental Scan', 'System Status', 'Data Analysis', 'Help'].map(cmd => (
                <motion.button
                  key={cmd}
                  onClick={() => { if (aiState !== 'idle') return; handleSpeechResult(cmd); }}
                  className="flex items-center justify-between w-full text-left py-2 px-3 rounded border border-cyan-500/20 hover:border-cyan-400/40 hover:bg-cyan-400/5 transition-all group"
                  whileHover={{ x: 4 }}
                >
                  <span className="text-xs text-cyan-300/70 group-hover:text-cyan-300 transition-colors">{cmd}</span>
                  <ChevronRight className="w-3 h-3 text-cyan-500/30 group-hover:text-cyan-400 transition-colors" />
                </motion.button>
              ))}
            </div>
          </GlassPanel>
        </motion.div>
      </div>

      <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-10">
        <p className="text-cyan-500/20 text-xs tracking-widest uppercase">
          EcoSphere AI v2.0 — Holographic Interface
        </p>
      </div>

      {/* ── Gemini Idea Gallery overlay ── */}
      {ideaResult && (
        <IdeaGallery
          object={ideaResult.object}
          ideas={ideaResult.ideas}
          images={ideaImages}
          isLoadingImages={isLoadingImages}
          isVisible={showIdeaGallery}
          onClose={() => setShowIdeaGallery(false)}
        />
      )}

      {/* ── Debug Panel overlay ── */}
      <AnimatePresence>
        {showDebug && (
          <DebugPanel
            aiState={aiState}
            isListening={isListening}
            transcript={transcript}
            micPermission={micPermission}
            speechError={speechError}
            log={debugLog}
            onClose={() => setShowDebug(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
