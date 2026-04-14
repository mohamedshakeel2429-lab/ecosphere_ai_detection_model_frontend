# EcoSphere AI - Holographic Interface

A futuristic Jarvis-style AI holographic interface built with React, Three.js, and advanced WebGL shaders.

## 🚀 Features

### AI Sphere (Avatar)
- **Holographic Shader Material**: Custom GLSL shaders with animated wave distortion
- **Dynamic Animations**: State-based animations (idle, listening, thinking, speaking)
- **Particle System**: 400+ floating particles with additive blending
- **Orbit Rings**: Multiple rotating rings with pulse effects
- **Inner Core**: Glowing core with transparency effects
- **Audio-Reactive**: Sphere responds to voice input and AI speech

### Camera Integration
- **Live Webcam Feed**: Real-time video using getUserMedia API
- **Permission Handling**: Graceful error handling for denied permissions
- **Frame Capture**: Capture video frames for AI processing
- **Scan Overlay**: Animated scan line effect during processing
- **LIVE Indicator**: Visual feedback when camera is active

### Voice Interaction
- **Web Speech API**: Speech recognition and text-to-speech
- **Visual Feedback**: Audio visualizer bars during listening
- **Sphere Animation**: Sphere pulses and glows during voice interaction
- **Status Indicators**: Clear visual states for all AI activities

### Holographic UI
- **Glassmorphism Panels**: Frosted glass effect with backdrop blur
- **Neon Glow Effects**: Cyan/blue neon theme throughout
- **Grid Background**: Futuristic grid pattern overlay
- **HUD Elements**: Corner decorations, scan lines, status indicators
- **Smooth Animations**: Framer-motion for fluid transitions
- **Dark Theme**: Deep dark backgrounds with vibrant accents

### YOLO + AI Pipeline
- **Frame Capture**: Extract frames from live video
- **Object Detection**: Integration ready for YOLO backend
- **LLM Integration**: Prepared for Mistral/Gemini LLM
- **Fallback System**: Mock data for development without backend
- **Status Checking**: Backend health monitoring

## 📦 Tech Stack

- **React 19**: Latest React with hooks
- **Three.js + R3F**: @react-three/fiber + @react-three/drei
- **Custom Shaders**: GLSL for holographic effects
- **Framer Motion**: Smooth animations
- **Web APIs**: getUserMedia, Speech Recognition, Speech Synthesis
- **Tailwind CSS**: Utility-first styling
- **TypeScript**: Type-safe development

## 🛠️ Installation

```bash
cd project
npm install
npm run dev
```

## 🎮 Usage

1. **Activate Camera**: Click "Activate Camera" in Vision Array panel
2. **Start Voice**: Click microphone button to speak
3. **Scan Environment**: Click "Scan Now" to capture and analyze
4. **Quick Commands**: Use preset commands in the right panel

## 🔧 Backend Integration

To connect real YOLO and LLM backends:

1. Update `src/utils/aiPipeline.ts`:
   ```typescript
   const API_CONFIG = {
     YOLO_BACKEND_URL: 'http://your-yolo-server/api/detect',
     LLM_BACKEND_URL: 'http://your-llm-server/api/generate',
   };
   ```

2. Backend should accept:
   - **YOLO**: POST with `{ image: base64String }`
   - **LLM**: POST with `{ detections, query, context }`

3. Response format:
   - **YOLO**: `{ detections: [{ label, confidence, bbox }] }`
   - **LLM**: `{ response: string }`

## 🎨 Customization

### Sphere Colors
Edit `src/components/AISphere.tsx`:
```typescript
const color = state === 'listening' ? '#00ffaa'
  : state === 'thinking' ? '#0088ff'
  : state === 'speaking' ? '#ff6600'
  : '#00ffff';
```

### UI Theme
Edit `src/index.css` for global styles and animations.

### Particle Count
Adjust in `ParticleField` component:
```typescript
const count = 400; // Change particle count
```

## 📱 Browser Support

- Chrome/Edge (recommended)
- Firefox
- Safari (limited speech recognition)

**Note**: Web Speech API requires Chrome/Edge for best experience.

## 🌟 Advanced Features

### Shader Effects
- Wave distortion using sin(time)
- Fresnel effect for edge glow
- Noise patterns for holographic feel
- State-based intensity changes

### Performance Optimizations
- Additive blending for particles
- Efficient buffer geometry
- RequestAnimationFrame via useFrame
- Minimal re-renders with proper state management

## 📄 License

MIT License - feel free to use and modify!

## 🙏 Credits

Built with:
- React Three Fiber ecosystem
- Framer Motion
- Lucide Icons
- Tailwind CSS

Inspired by Jarvis AI from Iron Man and futuristic holographic interfaces.
