import { useState, useRef, useCallback, useEffect } from 'react';
import { SpeechHookReturn, MicPermission } from '../types';

interface ISpeechRecognition {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  maxAlternatives: number;
  onresult: ((event: any) => void) | null;
  onend: (() => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

declare global {
  interface Window {
    SpeechRecognition: new () => ISpeechRecognition;
    webkitSpeechRecognition: new () => ISpeechRecognition;
  }
}

export function useSpeech(): SpeechHookReturn {
  const [transcript, setTranscript]       = useState('');
  const [isListening, setIsListening]     = useState(false);
  const [micPermission, setMicPermission] = useState<MicPermission>('unknown');
  const [speechError, setSpeechError]     = useState<string | null>(null);

  const recognitionRef = useRef<ISpeechRecognition | null>(null);
  const voicesRef      = useRef<SpeechSynthesisVoice[]>([]);

  const supported =
    typeof window !== 'undefined' &&
    ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window);

  // ── Pre-load TTS voices ─────────────────────────────────────────────────────
  // Chrome fires 'voiceschanged' asynchronously; calling getVoices() before that
  // returns an empty array and TTS silently falls back to whatever default it picks.
  useEffect(() => {
    if (!window.speechSynthesis) return;
    const load = () => { voicesRef.current = window.speechSynthesis.getVoices(); };
    load();
    window.speechSynthesis.addEventListener('voiceschanged', load);
    return () => window.speechSynthesis.removeEventListener('voiceschanged', load);
  }, []);

  // ── Cleanup on unmount ──────────────────────────────────────────────────────
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try { recognitionRef.current.abort(); } catch { /* ignore */ }
      }
    };
  }, []);

  // ── startListening ──────────────────────────────────────────────────────────
  const startListening = useCallback(async () => {
    if (!supported) {
      setSpeechError('Speech recognition not supported. Use Chrome or Edge.');
      return;
    }
    setSpeechError(null);

    // Request mic permission via getUserMedia before touching SpeechRecognition.
    // This shows the browser's permission prompt and lets us detect denial cleanly.
    if (micPermission !== 'granted' && navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach(t => t.stop()); // release — we only needed the grant
        setMicPermission('granted');
        console.log('[useSpeech] Mic permission: GRANTED');
      } catch (err: any) {
        const denied =
          err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError';
        const msg = denied
          ? 'Microphone access denied. Enable it in browser settings and reload.'
          : 'Cannot access microphone. Check that one is connected.';
        setMicPermission(denied ? 'denied' : 'unavailable');
        setSpeechError(msg);
        console.error('[useSpeech] Mic error:', err?.name, '—', msg);
        return; // bail out — isListening stays false, so Dashboard's useEffect won't misfire
      }
    }

    // Abort any existing recognition to avoid DOMException "still ongoing"
    if (recognitionRef.current) {
      try { recognitionRef.current.abort(); } catch { /* ignore */ }
      recognitionRef.current = null;
    }

    const SpeechRecognitionClass =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognitionClass();

    // continuous:false = auto-ends after a pause in speech (correct for a chat assistant).
    // The user speaks one message → recognition stops → transcript sent to AI.
    recognition.continuous      = false;
    recognition.interimResults  = true;  // stream partial text live to the transcript display
    recognition.lang            = 'en-US';
    recognition.maxAlternatives = 1;

    recognition.onresult = (event: any) => {
      // Accumulate all results so we capture the complete utterance even when
      // interim events fire multiple times.
      let finalText   = '';
      let interimText = '';
      for (let i = 0; i < event.results.length; i++) {
        const text = event.results[i][0].transcript as string;
        if (event.results[i].isFinal) {
          finalText += text;
        } else {
          interimText += text;
        }
      }
      const display = finalText || interimText;
      if (display) {
        console.log(`[useSpeech] Recognized: "${display}"`);
        setTranscript(display);
      }
    };

    recognition.onend = () => {
      // IMPORTANT: onend always fires AFTER the final onresult, so by the time
      // this sets isListening=false, the transcript state is already populated.
      // Dashboard's useEffect reads the current transcript from React state —
      // not from this closure — so there is no stale-value risk here.
      console.log('[useSpeech] Recognition ended');
      setIsListening(false);
    };

    recognition.onerror = (event: { error: string }) => {
      const code = event.error;
      if (code === 'not-allowed') {
        setSpeechError('Microphone access denied. Enable mic in browser settings.');
        setMicPermission('denied');
        setIsListening(false);
      } else if (code === 'no-speech') {
        // No audio captured; onend will fire immediately after — let it set isListening=false
        console.log('[useSpeech] No speech detected');
      } else if (code === 'aborted') {
        // Triggered by our own abort() call — not an error the user needs to see
        console.log('[useSpeech] Recognition aborted');
        setIsListening(false);
      } else {
        console.error('[useSpeech] Recognition error:', code);
        setSpeechError(`Microphone error: ${code}`);
        setIsListening(false);
      }
    };

    recognitionRef.current = recognition;
    setTranscript('');

    // Set isListening=true BEFORE recognition.start() so that by the time
    // Dashboard's useEffect re-runs due to this state change, isListening is
    // already true and the "no transcript yet → reset to idle" branch is skipped.
    setIsListening(true);
    console.log('[useSpeech] Mic ON — listening...');

    try {
      recognition.start();
    } catch (err) {
      console.error('[useSpeech] recognition.start() threw:', err);
      setIsListening(false);
    }
  }, [supported, micPermission]);

  // ── stopListening ───────────────────────────────────────────────────────────
  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch { /* ignore */ }
    }
    // Do NOT call setIsListening(false) here.
    // recognition.onend fires AFTER the final onresult (with the complete
    // transcript), so letting onend handle the state change guarantees that
    // Dashboard's useEffect has a populated transcript to work with.
    console.log('[useSpeech] Stop requested — waiting for recognition.onend...');
  }, []);

  // ── speak ───────────────────────────────────────────────────────────────────
  const speak = useCallback((text: string, onEnd?: () => void) => {
    if (!window.speechSynthesis) {
      console.warn('[useSpeech] SpeechSynthesis unavailable');
      onEnd?.(); // don't leave aiState stuck at 'speaking'
      return;
    }

    window.speechSynthesis.cancel(); // stop any in-progress speech

    const utterance    = new SpeechSynthesisUtterance(text);
    utterance.rate     = 0.9;
    utterance.pitch    = 1.1;
    utterance.volume   = 1.0;

    // Use pre-loaded voices; fall back to live query if voiceschanged hasn't fired yet
    const voices = voicesRef.current.length
      ? voicesRef.current
      : window.speechSynthesis.getVoices();
    const preferred =
      voices.find(v => v.name.includes('Google') && v.lang === 'en-US') ||
      voices.find(v => v.lang === 'en-US') ||
      voices[0];
    if (preferred) utterance.voice = preferred;

    // Chrome bug: utterance.onend silently never fires in some cases (background
    // tab, very short text, certain voice packs). Safety timer prevents aiState
    // from getting permanently stuck at 'speaking'.
    let settled = false;
    const settle = () => {
      if (!settled) { settled = true; onEnd?.(); }
    };
    const estimatedMs = Math.max(4000, text.length * 100 + 2000);
    const safetyTimer = setTimeout(settle, estimatedMs);

    utterance.onend   = () => { clearTimeout(safetyTimer); settle(); };
    utterance.onerror = () => { clearTimeout(safetyTimer); settle(); };

    console.log(`[useSpeech] Speaking (${text.length} chars, safety=${estimatedMs}ms)...`);
    window.speechSynthesis.speak(utterance);
  }, []);

  return {
    transcript,
    isListening,
    startListening,
    stopListening,
    speak,
    supported,
    micPermission,
    speechError,
  };
}
