# EcoSphere AI - Backend Integration Guide

## 🚀 Overview

Complete frontend integration for EcoSphere AI that connects to your FastAPI backend for real-time object detection and AI analysis.

## 📦 Features Implemented

✅ **Camera Integration** - Live webcam feed with start/stop controls  
✅ **Image Capture** - Canvas-based frame capture and conversion to Blob  
✅ **API Integration** - Multipart/form-data POST to FastAPI backend  
✅ **State Management** - idle → thinking → speaking state flow  
✅ **Result Display** - Glassmorphism card with all AI data  
✅ **Voice Output** - Text-to-speech using SpeechSynthesisUtterance  
✅ **Error Handling** - Graceful error messages for all failure cases  
✅ **Loading Animation** - Spinning loader during AI processing  
✅ **HUD UI Design** - Futuristic dark theme with neon cyan accents  

## 🏗️ Component Structure

```
src/
├── App.tsx                    # Main UI + state management
├── components/
│   ├── CameraView.tsx         # Camera + capture + scan button
│   └── ResultCard.tsx         # Display AI analysis results
├── utils/
│   └── api.ts                 # Backend API integration
└── types/
    └── index.ts               # TypeScript interfaces
```

## 🔌 Backend Connection

### API Endpoint

```
POST http://127.0.0.1:8000/analyze
```

### Request Format

```typescript
// Multipart/form-data
FormData {
  file: Blob (image/jpeg)
}
```

### Response Format

```json
{
  "detected_object": "bottle",
  "ai_data": {
    "name": "Plastic Bottle",
    "description": "A plastic container...",
    "recyclable": "Yes, widely recyclable",
    "impact": "Takes 450 years to decompose",
    "reuse": "Use as plant pot, storage container",
    "carbon_tip": "Recycle to reduce carbon footprint by 30%"
  }
}
```

## 🛠️ Setup Instructions

### 1. Install Dependencies

```bash
cd project
npm install
```

### 2. Start Backend (IMPORTANT)

```bash
cd backend
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

### 3. Start Frontend

```bash
cd project
npm run dev
```

### 4. Open Browser

Navigate to: `http://localhost:5173`

## 🎮 How to Use

1. **Click "Start Camera"** - Activate webcam
2. **Grant Permissions** - Allow camera access
3. **Point at Object** - Position object in frame
4. **Click "Scan Object"** - Capture and analyze
5. **View Results** - See AI analysis in card format
6. **Listen to Response** - AI speaks description automatically

## ⚠️ CORS Configuration (CRITICAL)

Your FastAPI backend **MUST** enable CORS. Add this to `backend/main.py`:

```python
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],  # Vite dev server
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

**Without CORS, the frontend cannot communicate with the backend!**

## 🔍 State Flow

```
idle → listening (camera active)
listening → thinking (scan clicked)
thinking → speaking (API response received)
speaking → idle (voice output complete)
```

## 🎨 UI Features

### Camera View
- Live video feed with grid overlay
- Corner brackets (HUD style)
- LIVE indicator with blinking red dot
- Scan line animation during processing
- Glowing buttons with hover effects

### Result Card
- Glassmorphism design with backdrop blur
- Neon cyan text with glow effects
- Organized info sections:
  - Detected object (title)
  - Description
  - Recyclable info (green icon)
  - Environmental impact (orange icon)
  - Reuse ideas (cyan icon)
  - Carbon tip (purple icon)

### Loading States
- Spinning loader animation
- Status text updates
- Color-coded state indicators

## 🐛 Error Handling

### Camera Permission Denied
```
Error: "Camera access denied or not available"
```
**Solution**: Grant camera permissions in browser settings

### Backend Not Running
```
Error: "Failed to fetch" or "HTTP error! status: 502"
```
**Solution**: Start FastAPI backend on port 8000

### No Object Detected
```
Error: "No object detected"
```
**Solution**: Ensure object is clearly visible in frame

### API Timeout
```
Error: "Request timeout"
```
**Solution**: Check backend performance and network connection

## 🔧 API Integration Details

### analyzeImage Function

```typescript
export async function analyzeImage(imageBlob: Blob): Promise<AnalysisResponse> {
  const formData = new FormData();
  formData.append('file', imageBlob, 'capture.jpg');

  const response = await fetch('http://127.0.0.1:8000/analyze', {
    method: 'POST',
    body: formData,
  });

  return await response.json();
}
```

### Image Capture Process

```typescript
// 1. Capture frame from video
const canvas = document.createElement('canvas');
canvas.width = video.videoWidth;
canvas.height = video.videoHeight;
ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

// 2. Convert to Blob
const imageBlob = await new Promise<Blob>((resolve) => {
  canvas.toBlob((blob) => resolve(blob!), 'image/jpeg', 0.95);
});

// 3. Send to backend
const result = await analyzeImage(imageBlob);
```

## 🎤 Voice Output

```typescript
const utterance = new SpeechSynthesisUtterance(result.ai_data.description);
utterance.rate = 0.9;
utterance.pitch = 1.1;
utterance.onend = () => {
  onStateChange('idle');
};
window.speechSynthesis.speak(utterance);
```

## 🎯 Production Checklist

- [ ] Backend running on port 8000
- [ ] CORS enabled in FastAPI
- [ ] YOLO model loaded and working
- [ ] Mistral AI API key configured
- [ ] Camera permissions granted
- [ ] Browser supports Speech Synthesis API

## 📊 Browser Compatibility

✅ Chrome/Edge - Full support  
✅ Firefox - Full support  
⚠️ Safari - Limited speech synthesis  
❌ Mobile - Camera API may require HTTPS  

## 🚀 Next Steps

1. **Add Authentication** - Secure API endpoints
2. **Image History** - Store past scans
3. **Batch Processing** - Multiple objects
4. **Real-time Detection** - Continuous scanning
5. **Export Results** - PDF/CSV download

## 📝 Debug Tips

### Check Console Logs
Open browser console (F12) to see:
- Camera stream initialization
- Video playback status
- API request/response
- Error messages

### Verify Backend
```bash
curl -X POST http://127.0.0.1:8000/analyze -F "file=@test.jpg"
```

### Test Camera
```javascript
navigator.mediaDevices.getUserMedia({ video: true })
  .then(stream => console.log('Camera OK'))
  .catch(err => console.error('Camera Error:', err));
```

## 📄 License

MIT License - feel free to use and modify!

## 🙏 Support

For issues or questions:
1. Check console logs for errors
2. Verify backend is running
3. Ensure CORS is enabled
4. Test camera permissions

---

**Built with React 19, TypeScript, FastAPI, YOLO, and Mistral AI**
