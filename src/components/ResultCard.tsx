import { motion } from 'framer-motion';
import { Recycle, Zap, Lightbulb, AlertCircle } from 'lucide-react';
import { AIAnalysisData } from '../utils/api';

interface ResultCardProps {
  detectedObject: string;
  data: AIAnalysisData;
}

export default function ResultCard({ detectedObject, data }: ResultCardProps) {
  const infoItems = [
    { icon: Recycle, label: 'Recyclable', value: data.recyclable, color: '#00ffaa' },
    { icon: Zap, label: 'Environmental Impact', value: data.impact, color: '#ff6600' },
    { icon: Lightbulb, label: 'Reuse Ideas', value: data.reuse, color: '#00ffff' },
    { icon: AlertCircle, label: 'Carbon Tip', value: data.carbon_tip, color: '#ff00ff' },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="w-full max-w-2xl mx-auto"
    >
      <div
        className="rounded-xl border border-cyan-500/30 backdrop-blur-md p-6"
        style={{
          background: 'linear-gradient(135deg, rgba(0,20,40,0.8) 0%, rgba(0,10,30,0.9) 100%)',
          boxShadow: '0 0 30px rgba(0,255,255,0.1), inset 0 1px 0 rgba(0,255,255,0.2)',
        }}
      >
        {/* Header */}
        <div className="mb-4 pb-4 border-b border-cyan-500/20">
          <p className="text-cyan-500/60 text-xs uppercase tracking-widest mb-1">Detected Object</p>
          <h2
            className="text-2xl font-bold capitalize"
            style={{
              color: '#00ffff',
              textShadow: '0 0 10px rgba(0,255,255,0.5), 0 0 20px rgba(0,255,255,0.3)',
            }}
          >
            {detectedObject}
          </h2>
        </div>

        {/* Description */}
        <div className="mb-6">
          <p className="text-cyan-500/60 text-xs uppercase tracking-widest mb-2">Description</p>
          <p className="text-cyan-300 text-sm leading-relaxed">{data.description}</p>
        </div>

        {/* Info Grid */}
        <div className="grid grid-cols-1 gap-4">
          {infoItems.map((item, index) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.label}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                className="p-4 rounded-lg border border-cyan-500/20 bg-cyan-950/20"
              >
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 mt-0.5">
                    <Icon className="w-5 h-5" style={{ color: item.color }} />
                  </div>
                  <div className="flex-1">
                    <p className="text-cyan-500/60 text-xs uppercase tracking-widest mb-1">
                      {item.label}
                    </p>
                    <p className="text-cyan-300 text-sm leading-relaxed">{item.value}</p>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
}
