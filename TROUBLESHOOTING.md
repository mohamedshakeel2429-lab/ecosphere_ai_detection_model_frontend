# EcoSphere AI - Troubleshooting Guide

## 🔍 Quick Diagnostics

### Run These Checks in Browser Console (F12):

```javascript
// 1. Check camera access
navigator.mediaDevices.getUserMedia({ video: true })
  .then(() => console.log('✅ Camera OK'))
  .catch(err => console.error('❌ Camera Error:', err));

// 2. Check backend connection
fetch('http://127.0.0.1:8000/analyze', { method: 'OPTIONS' })
  .then(() => console.log('✅ Backend OK'))
  .catch(err => console.error('❌ Backend Error:', err));

// 3. Check speech synthesis
window.speechSynthesis ? console.log('✅ Speech OK') : console.error('❌ Speech Not Supported');
```

---

## 🐛 Common Issues & Solutions

### 1. Camera Not Working

#### ❌ Error: "Camera access denied. Please allow permissions."

**Cause:** Browser permission denied or blocked

**Solutions:**
1. Click the 🔒 icon in address bar
2. Change Camera permission to "Allow"
3. Refresh the page
4. Click "Start Camera" again

**Chrome/Edge:**
- Settings → Privacy and Security → Site Settings → Camera
- Add `http://localhost:5173` to allowed sites

**Firefox:**
- Settings → Privacy & Security → Permissions → Camera
- Remove block for localhost

---

#### ❌ Error: "No camera found. Please connect a camera."

**Cause:** No camera device detected

**Solutions:**
1. Check if camera is connected
2. Try external USB webcam
3. Check Device Manager (Windows) or System Report (Mac)
4. Restart browser

---

### 2. Backend Connection Issues

#### ❌ Error: "Cannot connect to server. Please start backend."

**Cause:** FastAPI backend not running

**Solutions:**

1. **Start Backend:**
   ```bash
   cd backend
   uvicorn main:app --reload --host 0.0.0.0 --port 8000
   ```

2. **Verify Backend is Running:**
   - Open browser: `http://127.0.0.1:8000/docs`
   - Should see Swagger UI

3. **Check Port:**
   - Default: `8000`
   - If different, update `.env` file:
     ```
     VITE_API_URL=http://127.0.0.1:YOUR_PORT
     ```

---

#### ❌ Error: CORS Policy Blocked

**Cause:** CORS not enabled in FastAPI

**Solution - Add to `backend/main.py`:**

```python
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

# Add this RIGHT AFTER app creation
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

**Restart backend after adding CORS.**

---

### 3. Object Detection Issues

#### ❌ Error: "No object detected. Try again with a clear image."

**Cause:** YOLO couldn't identify object in frame

**Solutions:**
1. **Improve Lighting:** Ensure object is well-lit
2. **Clear Background:** Remove clutter
3. **Object Size:** Object should fill 30-70% of frame
4. **Distance:** Hold camera 1-3 feet from object
5. **Angle:** Point camera directly at object
6. **Supported Objects:** Check YOLO model classes

**Test with common objects:**
- Bottle
- Cup
- Book
- Cell phone
- Laptop

---

### 4. Timeout Issues

#### ❌ Error: "Request timed out. Please try again."

**Cause:** Backend taking too long (>10 seconds)

**Solutions:**

1. **Check Backend Performance:**
   ```bash
   # Look for slow responses in backend terminal
   ```

2. **Increase Timeout (if needed):**
   Edit `src/utils/api.ts`:
   ```typescript
   const timeoutId = setTimeout(() => controller.abort(), 20000); // 20 seconds
   ```

3. **Optimize Backend:**
   - Use GPU for YOLO if available
   - Cache LLM responses
   - Reduce image resolution

---

### 5. Voice Not Working

#### ❌ No audio output

**Cause:** Speech synthesis requires user interaction

**Solutions:**

1. **Click First:** Must interact with page before speech works
2. **Browser Support:**
   - ✅ Chrome/Edge - Full support
   - ✅ Firefox - Full support
   - ⚠️ Safari - Limited support
3. **Check Volume:** Ensure system volume is up
4. **Browser Settings:**
   - Chrome: Settings → Privacy → Site Settings → Sound
   - Allow sound from localhost

**Test Speech:**
```javascript
const utterance = new SpeechSynthesisUtterance("Test");
window.speechSynthesis.speak(utterance);
```

---

## 🔧 Advanced Debugging

### Check Network Tab (F12 → Network)

1. Click "Scan Object"
2. Look for POST request to `/analyze`
3. Check:
   - **Status Code:** Should be 200
   - **Payload:** Should contain image file
   - **Response:** Should contain JSON data
   - **Timing:** Should be < 10 seconds

### Check Backend Logs

In terminal where backend is running, look for:
```
INFO:     127.0.0.1:xxxxx - "POST /analyze HTTP/1.1" 200 OK
```

**Error codes:**
- `400` - Bad request (invalid file)
- `404` - Endpoint not found
- `500` - Internal server error (YOLO/LLM issue)
- `502` - Backend not running

---

## ✅ Verification Checklist

### Before Running:

- [ ] Python installed (backend)
- [ ] Node.js installed (frontend)
- [ ] All dependencies installed
- [ ] Backend dependencies (YOLO, Mistral) configured

### Starting Up:

- [ ] Backend started on port 8000
- [ ] Frontend started on port 5173
- [ ] CORS enabled in backend
- [ ] No errors in terminal logs

### Testing Features:

- [ ] Camera permission granted
- [ ] Live video feed visible
- [ ] "Scan Object" button clickable
- [ ] Loading animation appears
- [ ] Results displayed correctly
- [ ] Voice output working
- [ ] Error messages show properly

---

## 🌐 Browser Compatibility

| Feature | Chrome | Edge | Firefox | Safari |
|---------|--------|------|---------|--------|
| Camera | ✅ | ✅ | ✅ | ⚠️ |
| Canvas | ✅ | ✅ | ✅ | ✅ |
| Speech | ✅ | ✅ | ✅ | ❌ |
| Fetch | ✅ | ✅ | ✅ | ✅ |

**Recommended:** Chrome or Edge for best experience

---

## 📞 Still Having Issues?

### Gather This Information:

1. **Browser & Version:**
   - Example: Chrome 120.0.6099.130

2. **Console Errors:**
   - Press F12 → Console
   - Copy all red error messages

3. **Network Request Details:**
   - F12 → Network → POST /analyze
   - Check Headers, Payload, Response

4. **Backend Logs:**
   - Copy terminal output when error occurs

5. **Steps to Reproduce:**
   - What you clicked
   - What happened
   - What you expected

---

## 🔐 Security Notes

### For Production:

1. **Use HTTPS:**
   - Camera requires secure context
   - Speech API requires HTTPS

2. **Environment Variables:**
   ```env
   VITE_API_URL=https://your-domain.com/api
   ```

3. **CORS Origins:**
   ```python
   allow_origins=["https://your-domain.com"]
   ```

4. **Rate Limiting:**
   - Add request limits
   - Prevent abuse

---

## 📚 Additional Resources

- **FastAPI CORS:** https://fastapi.tiangolo.com/tutorial/cors/
- **WebRTC Camera:** https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia
- **Speech Synthesis:** https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesis
- **Canvas API:** https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API

---

🎯 **Remember:** Most issues are related to CORS, permissions, or backend not running. Check those first!
