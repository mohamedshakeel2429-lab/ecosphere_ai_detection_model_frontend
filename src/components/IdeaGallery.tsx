import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Sparkles, Loader2, ImageOff, Leaf } from 'lucide-react';

interface IdeaCardProps {
  idea: string;
  imageUrl: string;
  index: number;
  isGenerating: boolean;
}

function IdeaCard({ idea, imageUrl, index, isGenerating }: IdeaCardProps) {
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);

  // Reset load state when URL changes
  useEffect(() => {
    setImageLoaded(false);
    setImageError(false);
  }, [imageUrl]);

  const showSkeleton = isGenerating || (!imageLoaded && !imageError && imageUrl !== '');
  const showPlaceholder = imageError || (!isGenerating && imageUrl === '');

  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.12, duration: 0.5, ease: 'easeOut' }}
      className="flex flex-col gap-3"
    >
      {/* Image box */}
      <div
        className="relative rounded-xl overflow-hidden"
        style={{
          aspectRatio: '1 / 1',
          border: '1px solid rgba(0,255,255,0.25)',
          boxShadow: '0 0 20px rgba(0,255,255,0.08), inset 0 1px 0 rgba(0,255,255,0.1)',
        }}
      >
        {/* Skeleton / generating pulse */}
        <AnimatePresence>
          {showSkeleton && (
            <motion.div
              key="skeleton"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 flex flex-col items-center justify-center gap-2"
              style={{
                background: 'linear-gradient(135deg, rgba(0,15,35,0.95) 0%, rgba(0,30,60,0.9) 100%)',
              }}
            >
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1.8, repeat: Infinity, ease: 'linear' }}
              >
                <Loader2 className="w-7 h-7 text-cyan-500/60" />
              </motion.div>
              <span className="text-cyan-500/40 text-xs tracking-wider uppercase">
                {isGenerating ? 'Generating...' : 'Loading...'}
              </span>
              {/* Animated shimmer bar */}
              <motion.div
                className="absolute bottom-0 left-0 h-0.5"
                style={{ background: 'linear-gradient(90deg, transparent, #00ffff, transparent)' }}
                animate={{ x: ['-100%', '200%'] }}
                transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Error / placeholder */}
        {showPlaceholder && (
          <div
            className="absolute inset-0 flex flex-col items-center justify-center gap-2"
            style={{ background: 'linear-gradient(135deg, rgba(0,15,35,0.95), rgba(0,30,60,0.9))' }}
          >
            <ImageOff className="w-8 h-8 text-cyan-500/20" />
            <p className="text-cyan-500/30 text-xs tracking-wider">Visual unavailable</p>
          </div>
        )}

        {/* Actual image */}
        {imageUrl !== '' && !imageError && (
          <img
            src={imageUrl}
            alt={idea}
            className="absolute inset-0 w-full h-full object-cover transition-opacity duration-700"
            style={{ opacity: imageLoaded ? 1 : 0 }}
            onLoad={() => setImageLoaded(true)}
            onError={() => setImageError(true)}
          />
        )}

        {/* Bottom gradient overlay */}
        <div
          className="absolute inset-x-0 bottom-0 h-1/3 pointer-events-none"
          style={{ background: 'linear-gradient(to top, rgba(0,5,20,0.85) 0%, transparent 100%)' }}
        />

        {/* Index badge */}
        <div
          className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded text-xs font-bold"
          style={{
            background: 'rgba(0,0,0,0.65)',
            border: '1px solid rgba(0,255,255,0.35)',
            color: '#00ffff',
            textShadow: '0 0 8px rgba(0,255,255,0.6)',
          }}
        >
          #{index + 1}
        </div>

        {/* Hover ring pulse */}
        <motion.div
          className="absolute inset-0 rounded-xl pointer-events-none"
          animate={{ opacity: [0, 0.15, 0] }}
          transition={{ duration: 3, repeat: Infinity, delay: index * 1 }}
          style={{ border: '1px solid #00ffff' }}
        />
      </div>

      {/* Idea label */}
      <div className="px-1">
        <p
          className="text-xs uppercase tracking-widest mb-1"
          style={{ color: 'rgba(0,255,255,0.45)' }}
        >
          Idea {index + 1}
        </p>
        <p className="text-cyan-100 text-sm leading-relaxed">{idea}</p>
      </div>
    </motion.div>
  );
}

// ── Main overlay ──────────────────────────────────────────────────────────────

interface IdeaGalleryProps {
  object: string;
  ideas: string[];
  images: string[];
  isLoadingImages: boolean;
  isVisible: boolean;
  onClose: () => void;
}

export default function IdeaGallery({
  object,
  ideas,
  images,
  isLoadingImages,
  isVisible,
  onClose,
}: IdeaGalleryProps) {
  const [showTimeoutMessage, setShowTimeoutMessage] = useState(false);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Show timeout message if images take too long
  useEffect(() => {
    if (isLoadingImages && isVisible) {
      setShowTimeoutMessage(false);
      timeoutRef.current = setTimeout(() => {
        setShowTimeoutMessage(true);
      }, 15000); // Show message after 15 seconds
    }
    
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [isLoadingImages, isVisible]);
  // Close on Escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <AnimatePresence>
      {isVisible && (
        <>
          {/* Backdrop */}
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="fixed inset-0 z-40 cursor-pointer"
            style={{ background: 'rgba(0,0,10,0.82)', backdropFilter: 'blur(10px)' }}
            onClick={onClose}
          />

          {/* Panel */}
          <motion.div
            key="panel"
            initial={{ opacity: 0, y: 70, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 70, scale: 0.96 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="fixed z-50 flex flex-col"
            style={{
              top: '5vh',
              bottom: '3vh',
              left: '50%',
              transform: 'translateX(-50%)',
              width: 'min(920px, 96vw)',
              background: 'linear-gradient(145deg, rgba(0,12,28,0.97) 0%, rgba(0,22,45,0.97) 100%)',
              border: '1px solid rgba(0,255,255,0.2)',
              borderRadius: '20px',
              boxShadow:
                '0 0 80px rgba(0,255,255,0.12), 0 0 160px rgba(0,255,255,0.05), inset 0 1px 0 rgba(0,255,255,0.15)',
            }}
            onClick={e => e.stopPropagation()}
          >
            {/* Animated top edge glow */}
            <motion.div
              className="absolute top-0 left-1/4 right-1/4 h-px rounded-full"
              style={{ background: 'linear-gradient(90deg, transparent, #00ffff, transparent)' }}
              animate={{ opacity: [0.4, 1, 0.4] }}
              transition={{ duration: 2.5, repeat: Infinity }}
            />

            {/* Header */}
            <div
              className="flex items-start justify-between px-7 py-5 flex-shrink-0"
              style={{ borderBottom: '1px solid rgba(0,255,255,0.1)' }}
            >
              <div>
                <div className="flex items-center gap-2 mb-1.5">
                  <motion.div
                    animate={{ rotate: [0, 15, -15, 0] }}
                    transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
                  >
                    <Sparkles className="w-4 h-4 text-cyan-400" />
                  </motion.div>
                  <span
                    className="text-xs uppercase tracking-widest font-medium"
                    style={{ color: 'rgba(0,255,255,0.5)' }}
                  >
                    Gemini Vision Intelligence
                  </span>
                </div>
                <h2
                  className="text-2xl font-bold capitalize"
                  style={{
                    color: '#00ffff',
                    textShadow: '0 0 20px rgba(0,255,255,0.5), 0 0 40px rgba(0,255,255,0.2)',
                  }}
                >
                  {object}
                </h2>
                <p className="text-cyan-400/40 text-xs mt-1 tracking-wider">
                  3 AI-generated reuse &amp; recycle ideas
                </p>
              </div>

              <button
                onClick={onClose}
                className="p-2 rounded-lg transition-all hover:bg-cyan-500/10 mt-1"
                style={{
                  border: '1px solid rgba(0,255,255,0.2)',
                  color: 'rgba(0,255,255,0.6)',
                }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Idea cards */}
            <div className="flex-1 px-7 py-6 overflow-y-auto">
              <div className="grid grid-cols-3 gap-6">
                {ideas.map((idea, i) => (
                  <IdeaCard
                    key={i}
                    idea={idea}
                    imageUrl={images[i] ?? ''}
                    index={i}
                    isGenerating={isLoadingImages && (images[i] === undefined)}
                  />
                ))}
              </div>
            </div>

            {/* Footer */}
            <div
              className="flex items-center justify-between px-7 py-4 flex-shrink-0"
              style={{ borderTop: '1px solid rgba(0,255,255,0.08)' }}
            >
              <div className="flex items-center gap-2">
                <Leaf className="w-3.5 h-3.5 text-cyan-500/30" />
                <p className="text-cyan-500/25 text-xs tracking-wider">
                  Powered by Gemini Vision · Pollinations AI
                </p>
              </div>
              <div className="flex items-center gap-2">
                {showTimeoutMessage ? (
                  <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-yellow-400/70 text-xs"
                  >
                    ⏳ Images may take 15-30 seconds to generate...
                  </motion.p>
                ) : (
                  <>
                    <motion.div
                      className="w-1.5 h-1.5 rounded-full bg-cyan-400"
                      animate={{ opacity: [1, 0.3, 1] }}
                      transition={{ duration: 1.5, repeat: Infinity }}
                    />
                    <span className="text-cyan-400/50 text-xs tracking-wider">
                      {isLoadingImages ? 'Generating Images...' : 'Analysis Complete'}
                    </span>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
