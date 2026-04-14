import { YOLODetection } from '../types';

// Configuration for backend APIs
const API_CONFIG = {
  YOLO_BACKEND_URL: 'http://localhost:5000/api/detect', // Replace with your YOLO backend
  LLM_BACKEND_URL: 'http://localhost:5000/api/generate', // Replace with your LLM backend
};

/**
 * Capture frame from video element and convert to base64
 */
export function captureFrame(video: HTMLVideoElement): string {
  const canvas = document.createElement('canvas');
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const ctx = canvas.getContext('2d');
  
  if (!ctx) {
    throw new Error('Could not get canvas context');
  }
  
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.8);
}

/**
 * Send image to YOLO backend for object detection
 */
export async function detectObjects(imageData: string): Promise<YOLODetection[]> {
  try {
    const response = await fetch(API_CONFIG.YOLO_BACKEND_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        image: imageData,
        confidence_threshold: 0.5,
      }),
    });

    if (!response.ok) {
      throw new Error(`YOLO API error: ${response.statusText}`);
    }

    const data = await response.json();
    return data.detections as YOLODetection[];
  } catch (error) {
    console.error('Error detecting objects:', error);
    // Return mock data for development
    return [
      { label: 'Person', confidence: 0.97, bbox: [100, 50, 300, 400] },
      { label: 'Monitor', confidence: 0.89, bbox: [400, 100, 600, 300] },
      { label: 'Keyboard', confidence: 0.92, bbox: [250, 350, 450, 450] },
    ];
  }
}

/**
 * Send detected objects to LLM for response generation
 */
export async function generateAIResponse(
  detections: YOLODetection[],
  userQuery: string
): Promise<string> {
  try {
    const response = await fetch(API_CONFIG.LLM_BACKEND_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        detections,
        query: userQuery,
        context: 'Environmental analysis with object detection',
      }),
    });

    if (!response.ok) {
      throw new Error(`LLM API error: ${response.statusText}`);
    }

    const data = await response.json();
    return data.response as string;
  } catch (error) {
    console.error('Error generating AI response:', error);
    // Return fallback response for development
    return `I can see ${detections.length} objects in the environment: ${detections
      .map((d) => `${d.label} (${Math.round(d.confidence * 100)}% confidence)`)
      .join(', ')}. ${userQuery ? `Regarding your query: ${userQuery}` : ''} How would you like me to analyze this data?`;
  }
}

/**
 * Complete pipeline: Capture -> Detect -> Analyze -> Respond
 */
export async function processVisualQuery(
  video: HTMLVideoElement,
  userQuery: string = 'Analyze the environment'
): Promise<{ detections: YOLODetection[]; response: string }> {
  // Step 1: Capture frame
  const imageData = captureFrame(video);
  
  // Step 2: Detect objects
  const detections = await detectObjects(imageData);
  
  // Step 3: Generate AI response
  const response = await generateAIResponse(detections, userQuery);
  
  return { detections, response };
}

/**
 * Check if backend services are available
 */
export async function checkBackendStatus(): Promise<{
  yolo: boolean;
  llm: boolean;
}> {
  const status = { yolo: false, llm: false };

  try {
    const yoloResponse = await fetch(API_CONFIG.YOLO_BACKEND_URL, {
      method: 'GET',
      signal: AbortSignal.timeout(3000),
    });
    status.yolo = yoloResponse.ok;
  } catch {
    status.yolo = false;
  }

  try {
    const llmResponse = await fetch(API_CONFIG.LLM_BACKEND_URL, {
      method: 'GET',
      signal: AbortSignal.timeout(3000),
    });
    status.llm = llmResponse.ok;
  } catch {
    status.llm = false;
  }

  return status;
}
