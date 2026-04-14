import { useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export default function MicDiagnostic() {
  const [showPanel, setShowPanel] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);
  const [micStatus, setMicStatus] = useState<'idle' | 'testing' | 'success' | 'error'>('idle');
  const [speechStatus, setSpeechStatus] = useState<'idle' | 'testing' | 'success' | 'error' | 'unsupported'>('idle');
  const [rawAudioStatus, setRawAudioStatus] = useState<'idle' | 'recording' | 'success' | 'error'>('idle');
  const [_devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [transcript, setTranscript] = useState('');
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recognitionRef = useRef<any>(null);
  const chunksRef = useRef<Blob[]>([]);

  const addLog = useCallback((message: string) => {
    setLogs(prev => [...prev, `[${new Date().toLocaleTimeString()}] ${message}`]);
  }, []);

  // Test 1: Check available devices
  const testDevices = useCallback(async () => {
    addLog('=== TESTING DEVICES ===');
    try {
      if (!navigator.mediaDevices) {
        addLog('❌ navigator.mediaDevices not available');
        setMicStatus('error');
        return;
      }
      addLog('✓ navigator.mediaDevices available');

      const allDevices = await navigator.mediaDevices.enumerateDevices();
      setDevices(allDevices);
      
      const audioInputs = allDevices.filter(d => d.kind === 'audioinput');
      addLog(`Found ${audioInputs.length} audio input device(s)`);
      
      audioInputs.forEach((device, i) => {
        addLog(`  Device ${i + 1}: ${device.label || 'Unknown'} (${device.deviceId})`);
      });

      if (audioInputs.length === 0) {
        addLog('❌ No microphone devices found');
        setMicStatus('error');
      } else {
        addLog('✓ Audio devices detected');
      }
    } catch (err: any) {
      addLog(`❌ Device enumeration failed: ${err.message}`);
      setMicStatus('error');
    }
  }, [addLog]);

  // Test 2: Test microphone permission and access
  const testMicrophone = useCallback(async () => {
    addLog('=== TESTING MICROPHONE ===');
    setMicStatus('testing');
    
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        addLog('❌ getUserMedia not supported');
        setMicStatus('error');
        return;
      }
      addLog('✓ getUserMedia API available');

      // Check if we're on secure origin
      const isSecure = window.isSecureContext || window.location.protocol === 'https:' || window.location.hostname === 'localhost';
      addLog(isSecure ? '✓ Secure context (localhost/https)' : '⚠️ Not secure context - mic may be blocked');

      addLog('Requesting microphone permission...');
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          sampleRate: 44100
        } 
      });
      
      addLog('✓ Microphone permission GRANTED');
      
      // Check if audio tracks are active
      const audioTracks = stream.getAudioTracks();
      if (audioTracks.length > 0) {
        const track = audioTracks[0];
        addLog(`✓ Audio track active: ${track.label}`);
        addLog(`  Settings: ${JSON.stringify(track.getSettings())}`);
        
        // Test if track is actually receiving data
        if (track.readyState === 'live') {
          addLog('✓ Track state: LIVE (receiving audio)');
        } else {
          addLog('⚠️ Track state: not live');
        }
      }
      
      // Stop the stream
      stream.getTracks().forEach(track => track.stop());
      addLog('✓ Microphone test successful');
      setMicStatus('success');
      
    } catch (err: any) {
      addLog(`❌ Microphone test failed: ${err.name} - ${err.message}`);
      
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        addLog('❌ Permission DENIED - Enable mic in browser settings');
      } else if (err.name === 'NotFoundError') {
        addLog('❌ No microphone found');
      } else if (err.name === 'NotReadableError') {
        addLog('❌ Microphone in use by another application');
      }
      
      setMicStatus('error');
    }
  }, [addLog]);

  // Test 3: Test Speech Recognition
  const testSpeechRecognition = useCallback(() => {
    addLog('=== TESTING SPEECH RECOGNITION ===');
    setSpeechStatus('testing');
    setTranscript('');

    const SpeechRecognitionClass = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    
    if (!SpeechRecognitionClass) {
      addLog('❌ SpeechRecognition API not available');
      addLog('⚠️ Use Chrome, Edge, or Safari for speech recognition');
      setSpeechStatus('unsupported');
      return;
    }

    addLog('✓ SpeechRecognition API available');

    try {
      const recognition = new SpeechRecognitionClass();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onstart = () => {
        addLog('✓ Speech recognition STARTED - speak now!');
      };

      recognition.onresult = (event: any) => {
        let finalTranscript = '';
        let interimTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalTranscript += transcript;
          } else {
            interimTranscript += transcript;
          }
        }

        if (interimTranscript) {
          addLog(`🎤 Interim: "${interimTranscript}"`);
        }
        
        if (finalTranscript) {
          addLog(`✓ Final transcript: "${finalTranscript}"`);
          setTranscript(finalTranscript);
          setSpeechStatus('success');
        }
      };

      recognition.onerror = (event: any) => {
        const error = event.error;
        addLog(`❌ Speech recognition error: ${error}`);
        
        if (error === 'not-allowed') {
          addLog('❌ Microphone permission denied for speech recognition');
        } else if (error === 'no-speech') {
          addLog('⚠️ No speech detected - try speaking louder');
        } else if (error === 'audio-capture') {
          addLog('❌ No microphone available');
        } else if (error === 'network') {
          addLog('❌ Network error - speech recognition requires internet');
        }
        
        setSpeechStatus('error');
      };

      recognition.onend = () => {
        addLog('Speech recognition ended');
        if (speechStatus === 'testing') {
          setSpeechStatus('idle');
        }
      };

      recognitionRef.current = recognition;
      addLog('Starting speech recognition...');
      recognition.start();
      
    } catch (err: any) {
      addLog(`❌ Failed to start speech recognition: ${err.message}`);
      setSpeechStatus('error');
    }
  }, [addLog, speechStatus]);

  // Test 4: Test raw audio recording (MediaRecorder)
  const testRawAudio = useCallback(async () => {
    if (rawAudioStatus === 'recording') {
      // Stop recording
      addLog('Stopping recording...');
      mediaRecorderRef.current?.stop();
      setRawAudioStatus('idle');
      return;
    }

    addLog('=== TESTING RAW AUDIO RECORDING ===');
    setRawAudioStatus('recording');
    chunksRef.current = [];

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      addLog('✓ Microphone access granted for recording');

      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
          addLog(`✓ Audio chunk received: ${event.data.size} bytes`);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        addLog(`✓ Recording complete: ${(blob.size / 1024).toFixed(2)} KB`);
        
        if (blob.size > 100) {
          addLog('✓ Audio captured successfully!');
          setRawAudioStatus('success');
        } else {
          addLog('⚠️ Very small audio file - may be empty');
          setRawAudioStatus('error');
        }

        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.onerror = () => {
        addLog('❌ MediaRecorder error');
        setRawAudioStatus('error');
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      addLog('🎤 Recording started - speak for 3 seconds...');

      // Auto-stop after 3 seconds
      setTimeout(() => {
        if (mediaRecorder.state === 'recording') {
          addLog('Auto-stopping after 3 seconds...');
          mediaRecorder.stop();
        }
      }, 3000);

    } catch (err: any) {
      addLog(`❌ Raw audio test failed: ${err.message}`);
      setRawAudioStatus('error');
    }
  }, [addLog, rawAudioStatus]);

  // Clear logs
  const clearLogs = () => {
    setLogs([]);
    setMicStatus('idle');
    setSpeechStatus('idle');
    setRawAudioStatus('idle');
    setTranscript('');
  };

  if (!showPanel) {
    return (
      <button
        onClick={() => setShowPanel(true)}
        className="fixed bottom-4 right-4 z-50 px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs rounded-lg font-bold uppercase tracking-wider transition-colors"
        style={{ boxShadow: '0 0 20px rgba(255,0,0,0.3)' }}
      >
        🎤 Test Mic
      </button>
    );
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 w-96 max-h-[80vh] bg-black/95 border border-red-500/50 rounded-lg overflow-hidden backdrop-blur-xl">
      {/* Header */}
      <div className="flex items-center justify-between p-3 border-b border-red-500/30 bg-red-950/20">
        <h3 className="text-red-400 font-bold text-sm uppercase tracking-wider">🎤 Microphone Diagnostic</h3>
        <button
          onClick={() => setShowPanel(false)}
          className="text-red-400 hover:text-red-300 text-xs px-2 py-1 rounded hover:bg-red-950/30"
        >
          ✕
        </button>
      </div>

      {/* Test Buttons */}
      <div className="p-3 space-y-2">
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={testDevices}
            className="px-3 py-2 bg-cyan-950/30 border border-cyan-500/30 rounded text-cyan-400 text-xs hover:bg-cyan-950/50 transition-colors"
          >
            1. Test Devices
          </button>
          <button
            onClick={testMicrophone}
            disabled={micStatus === 'testing'}
            className="px-3 py-2 bg-cyan-950/30 border border-cyan-500/30 rounded text-cyan-400 text-xs hover:bg-cyan-950/50 transition-colors disabled:opacity-50"
          >
            2. Test Microphone
          </button>
          <button
            onClick={testSpeechRecognition}
            disabled={speechStatus === 'testing'}
            className="px-3 py-2 bg-cyan-950/30 border border-cyan-500/30 rounded text-cyan-400 text-xs hover:bg-cyan-950/50 transition-colors disabled:opacity-50"
          >
            3. Test Speech
          </button>
          <button
            onClick={testRawAudio}
            disabled={rawAudioStatus === 'recording'}
            className={`px-3 py-2 border rounded text-xs transition-colors ${
              rawAudioStatus === 'recording'
                ? 'bg-red-950/50 border-red-500/50 text-red-400'
                : 'bg-cyan-950/30 border-cyan-500/30 text-cyan-400 hover:bg-cyan-950/50'
            }`}
          >
            {rawAudioStatus === 'recording' ? '■ Stop' : '4. Test Raw Audio'}
          </button>
        </div>

        {/* Status Indicators */}
        <div className="space-y-1 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-cyan-400/70">Microphone:</span>
            <StatusBadge status={micStatus} />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-cyan-400/70">Speech Recognition:</span>
            <StatusBadge status={speechStatus} />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-cyan-400/70">Raw Audio:</span>
            <StatusBadge status={rawAudioStatus} />
          </div>
        </div>

        {/* Transcript */}
        {transcript && (
          <div className="p-2 bg-cyan-950/20 border border-cyan-500/20 rounded">
            <p className="text-cyan-400/60 text-xs mb-1">Recognized Text:</p>
            <p className="text-cyan-300 text-sm">"{transcript}"</p>
          </div>
        )}

        {/* Clear Button */}
        <button
          onClick={clearLogs}
          className="w-full px-3 py-1.5 bg-gray-950/30 border border-gray-500/30 rounded text-gray-400 text-xs hover:bg-gray-950/50 transition-colors"
        >
          Clear Logs
        </button>
      </div>

      {/* Logs */}
      <div className="border-t border-red-500/30 p-3 max-h-64 overflow-y-auto bg-black/50">
        <p className="text-red-400/60 text-xs mb-2 uppercase tracking-wider">Diagnostic Log:</p>
        <div className="space-y-0.5 font-mono text-xs">
          <AnimatePresence>
            {logs.map((log, i) => (
              <motion.p
                key={i}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                className={`${
                  log.includes('❌') ? 'text-red-400' :
                  log.includes('✓') ? 'text-green-400' :
                  log.includes('⚠️') ? 'text-yellow-400' :
                  'text-cyan-400/70'
                }`}
              >
                {log}
              </motion.p>
            ))}
          </AnimatePresence>
          {logs.length === 0 && (
            <p className="text-gray-500 text-center py-4">Click test buttons to run diagnostics</p>
          )}
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const config: any = {
    idle: { color: '#888', label: 'IDLE' },
    testing: { color: '#ffaa00', label: 'TESTING...' },
    success: { color: '#00ffaa', label: '✓ OK' },
    error: { color: '#ff4444', label: '✕ ERROR' },
    recording: { color: '#ff0000', label: '● REC' },
    unsupported: { color: '#ffaa00', label: 'NOT SUPPORTED' },
  };

  const { color, label } = config[status] || config.idle;

  return (
    <span
      className="px-2 py-0.5 rounded text-xs font-bold"
      style={{ color, backgroundColor: `${color}20` }}
    >
      {label}
    </span>
  );
}
