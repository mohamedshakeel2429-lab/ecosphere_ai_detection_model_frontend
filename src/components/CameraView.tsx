import { useState, useRef, useCallback, useImperativeHandle, forwardRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Camera, ScanLine, X } from 'lucide-react';
import { analyzeImage, AIAnalysisData } from '../utils/api';

interface CameraViewProps {
  onStateChange?: (state: 'idle' | 'listening' | 'thinking' | 'speaking') => void;
  onResult?: (detectedObject: string, data: AIAnalysisData) => void;
  /** Called after YOLO succeeds — passes the captured blob + detected label to the parent so it can run the Gemini layer */
  onScanComplete?: (blob: Blob, detectedObject: string) => void;
}

export default forwardRef(function CameraView({ onStateChange, onResult, onScanComplete }: CameraViewProps, ref) {
  const [isActive, setIsActive] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  // Assign stream to video element after it mounts (isActive=true renders the <video> tag)
  useEffect(() => {
    if (isActive && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(err => console.error('Video play error:', err));
    }
  }, [isActive]);

  const startCamera = useCallback(async () => {
    try {
      setError(null);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: 'user'
        }
      });
      streamRef.current = stream;
      setIsActive(true);
      onStateChange?.('listening');
    } catch (err) {
      if (err instanceof DOMException && err.name === 'NotAllowedError') {
        setError("Camera access denied. Please allow permissions.");
      } else if (err instanceof DOMException && err.name === 'NotFoundError') {
        setError("No camera found. Please connect a camera.");
      } else {
        setError("Camera access denied. Please allow permissions.");
      }
    }
  }, [onStateChange]);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    setIsActive(false);
    setIsScanning(false);
    setError(null);
  }, []);

  const handleScan = useCallback(async () => {
    if (!videoRef.current || !isActive) {
      console.error('Cannot scan: videoRef or camera not active');
      setError('Please start the camera first before scanning.');
      return;
    }

    try {
      console.log('=== STARTING SCAN ===');
      setIsScanning(true);
      setError(null);
      onStateChange?.('thinking');

      // Capture frame from video
      const video = videoRef.current;
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');

      if (!ctx) {
        throw new Error('Could not get canvas context');
      }

      if (canvas.width === 0 || canvas.height === 0) {
        throw new Error('Camera not ready. Wait a moment and try again.');
      }

      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      console.log(`Frame captured: ${canvas.width}x${canvas.height}`);

      // Convert to Blob
      const imageBlob = await new Promise<Blob>((resolve) => {
        canvas.toBlob((blob) => {
          resolve(blob!);
        }, 'image/jpeg', 0.95);
      });

      console.log(`Image blob size: ${(imageBlob.size / 1024).toFixed(2)} KB`);
      console.log('Sending to backend API...');

      // Send to backend API
      const result = await analyzeImage(imageBlob);

      console.log('=== BACKEND RESPONSE ===');
      console.log('Detected object:', result.detected_object);
      console.log('AI data:', result.ai_data);

      // Pass result to parent; also hand off blob + label for Gemini layer
      onStateChange?.('speaking');
      onResult?.(result.detected_object, result.ai_data);
      onScanComplete?.(imageBlob, result.detected_object);

      // Speak the description
      if (window.speechSynthesis) {
        console.log('Speaking AI response...');
        const utterance = new SpeechSynthesisUtterance(result.ai_data.description);
        utterance.rate = 0.9;
        utterance.pitch = 1.1;
        utterance.onend = () => {
          console.log('Speech finished');
          onStateChange?.('idle');
        };
        window.speechSynthesis.speak(utterance);
      } else {
        console.warn('Speech synthesis not supported');
        onStateChange?.('idle');
      }
      
      console.log('=== SCAN COMPLETE ===');
    } catch (err) {
      console.error('=== SCAN ERROR ===');
      console.error('Error:', err);
      setError(err instanceof Error ? err.message : 'Failed to analyze image');
      onStateChange?.('idle');
    } finally {
      setIsScanning(false);
    }
  }, [isActive, onStateChange, onResult, onScanComplete]);

  // Expose handleScan to parent component
  useImperativeHandle(ref, () => ({
    handleScan: () => handleScan(),
  }));

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Camera className="w-4 h-4 text-cyan-400" />
          <span className="text-xs text-cyan-400 uppercase tracking-widest font-bold">Vision Array</span>
        </div>
        <span className="text-xs text-cyan-500/40 uppercase tracking-wider">AI-Powered</span>
      </div>

      {/* Vision Container */}
      <div className="vision-container">
        {!isActive ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 z-10">
            <div className="relative">
              <Camera className="w-10 h-10 text-cyan-500/40" />
              <motion.div
                className="absolute inset-0 rounded-full border border-cyan-500/30"
                animate={{ scale: [1, 1.5], opacity: [0.5, 0] }}
                transition={{ duration: 2, repeat: Infinity }}
              />
            </div>
            <p className="text-cyan-500/40 text-xs tracking-wider">
              {error ? error : 'Camera offline'}
            </p>
            {error && (
              <button
                onClick={() => setError(null)}
                className="text-cyan-400 text-xs underline hover:text-cyan-300"
              >
                Dismiss
              </button>
            )}
          </div>
        ) : (
          <>
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="vision-video"
            />
            <div className="vision-overlay" />

            {/* Corner brackets */}
            <div className="absolute top-3 left-3 w-6 h-6 border-l-2 border-t-2 border-cyan-400 z-3" />
            <div className="absolute top-3 right-3 w-6 h-6 border-r-2 border-t-2 border-cyan-400 z-3" />
            <div className="absolute bottom-3 left-3 w-6 h-6 border-l-2 border-b-2 border-cyan-400 z-3" />
            <div className="absolute bottom-3 right-3 w-6 h-6 border-r-2 border-b-2 border-cyan-400 z-3" />

            {/* LIVE label */}
            <div className="vision-label flex items-center gap-1">
              <motion.div
                className="w-1.5 h-1.5 rounded-full bg-red-500"
                animate={{ opacity: [1, 0.3, 1] }}
                transition={{ duration: 1, repeat: Infinity }}
              />
              <span className="text-red-400 text-xs font-bold">LIVE</span>
            </div>

            {/* Scan line animation */}
            <AnimatePresence>
              {isScanning && (
                <motion.div
                  initial={{ top: '0%' }}
                  animate={{ top: '100%' }}
                  transition={{ duration: 2, ease: 'linear' }}
                  exit={{ opacity: 0 }}
                  className="absolute left-0 right-0 h-0.5 pointer-events-none z-4"
                  style={{
                    background: 'linear-gradient(90deg, transparent, #00ffff, transparent)',
                    boxShadow: '0 0 20px #00ffff, 0 0 40px rgba(0,255,255,0.4)',
                  }}
                />
              )}
            </AnimatePresence>
          </>
        )}
      </div>

      {/* Control Buttons */}
      <div className="flex gap-2">
        {!isActive ? (
          <motion.button
            onClick={startCamera}
            className="flex-1 py-2 rounded border border-cyan-500/50 text-cyan-400 text-xs uppercase tracking-widest hover:bg-cyan-400/10 hover:border-cyan-400 transition-all flex items-center justify-center gap-2"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            style={{ boxShadow: '0 0 10px rgba(0,255,255,0.1)' }}
          >
            <Camera className="w-3 h-3" />
            Start Camera
          </motion.button>
        ) : (
          <>
            <motion.button
              onClick={handleScan}
              disabled={isScanning}
              className={`flex-1 py-2 rounded border text-xs uppercase tracking-widest transition-all flex items-center justify-center gap-2 ${
                isScanning
                  ? 'border-cyan-500/30 bg-cyan-500/5 text-cyan-500/50 cursor-not-allowed'
                  : 'border-cyan-400/70 bg-cyan-400/10 text-cyan-300 hover:bg-cyan-400/20'
              }`}
              whileHover={!isScanning ? { scale: 1.02 } : {}}
              whileTap={!isScanning ? { scale: 0.98 } : {}}
              style={{ 
                boxShadow: isScanning ? 'none' : '0 0 15px rgba(0,255,255,0.2)'
              }}
            >
              <ScanLine className="w-3 h-3" />
              {isScanning ? 'Analyzing...' : 'Scan Object'}
            </motion.button>
            <motion.button
              onClick={stopCamera}
              className="px-3 py-2 rounded border border-red-500/40 text-red-400 text-xs hover:bg-red-500/10 transition-all"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <X className="w-3 h-3" />
            </motion.button>
          </>
        )}
      </div>
    </div>
  );
});
