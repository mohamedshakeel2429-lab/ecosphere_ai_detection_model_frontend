// API configuration
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:5000';

// ── Types ─────────────────────────────────────────────────────────────────────

export interface AIAnalysisData {
  name: string;
  description: string;
  recyclable: string;
  impact: string;
  reuse: string;
  carbon_tip: string;
}

export interface AnalysisResponse {
  detected_object: string;
  ai_data: AIAnalysisData;
  error?: string;
}

export interface IdeaResult {
  object: string;
  ideas: string[];
}

export interface IdeaImagesResult {
  images: string[];
}

// ── YOLO analysis ─────────────────────────────────────────────────────────────

/**
 * POST /analyze — upload a captured frame, get YOLO detection + eco data back.
 */
export async function analyzeImage(imageBlob: Blob): Promise<AnalysisResponse> {
  const formData = new FormData();
  formData.append('file', imageBlob, 'capture.jpg');

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 30000);

  try {
    const response = await fetch(`${API_BASE_URL}/analyze`, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (!response.ok) {
      if (response.status === 502 || response.status === 503) {
        throw new Error('Cannot connect to server. Please start backend.');
      }
      throw new Error(`Server error (${response.status}). Please try again.`);
    }

    const data = await response.json();
    if (data.error) {
      if (data.error.includes('No object detected')) {
        throw new Error('No object detected. Try again with a clear image.');
      }
      throw new Error(data.error);
    }
    return data;
  } catch (error) {
    clearTimeout(timeoutId);
    if (error instanceof Error) {
      if (error.name === 'AbortError') throw new Error('Request timed out. Please try again.');
      if (error.message.includes('Failed to fetch')) throw new Error('Cannot connect to server. Please start backend.');
      throw error;
    }
    throw new Error('Something went wrong while analyzing the object.');
  }
}

// ── Gemini Vision ─────────────────────────────────────────────────────────────

/**
 * POST /analyze-object — send image + YOLO label to Gemini Vision.
 * Returns 3 creative reuse/recycle ideas.
 * Falls back gracefully (backend returns curated ideas) if Gemini key is unset.
 */
export async function analyzeObject(imageBlob: Blob, detectedLabel: string): Promise<IdeaResult> {
  const formData = new FormData();
  formData.append('file', imageBlob, 'capture.jpg');
  formData.append('detected_label', detectedLabel);

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 30000);

  try {
    const response = await fetch(`${API_BASE_URL}/analyze-object`, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (!response.ok) throw new Error(`Server error (${response.status})`);
    return await response.json();
  } catch (error) {
    clearTimeout(timeoutId);
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error('AI analysis timed out. Please try again.');
    }
    throw error instanceof Error ? error : new Error('AI analysis failed.');
  }
}

// ── Image generation ──────────────────────────────────────────────────────────

/**
 * POST /generate-idea-images — get Pollinations.ai image URLs for each idea.
 * Images are generated on-demand when the browser loads the URL (no API key needed).
 */
export async function generateIdeaImages(
  ideas: string[],
  objectLabel: string,
): Promise<IdeaImagesResult> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 10000);

  try {
    const response = await fetch(`${API_BASE_URL}/generate-idea-images`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ideas, object_label: objectLabel }),
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (!response.ok) throw new Error(`Server error (${response.status})`);
    return await response.json();
  } catch (error) {
    clearTimeout(timeoutId);
    // Non-fatal — caller shows placeholders
    throw error instanceof Error ? error : new Error('Image generation failed.');
  }
}

// ── Voice chat ────────────────────────────────────────────────────────────────

/**
 * POST /chat — send a user voice/text message and get an AI reply from Gemini.
 */
export async function chatWithAI(message: string): Promise<string> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 60000); // 60s — local LLMs can be slow

  try {
    const response = await fetch(`${API_BASE_URL}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message }),
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (!response.ok) throw new Error(`Server error (${response.status})`);
    const data = await response.json();
    return data.response ?? 'No response received.';
  } catch (error) {
    clearTimeout(timeoutId);
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error('Request timed out. Please try again.');
    }
    if (error instanceof Error && error.message.includes('Failed to fetch')) {
      throw new Error('Cannot connect to server. Please start the backend.');
    }
    throw error instanceof Error ? error : new Error('Chat failed.');
  }
}

// ── Health ────────────────────────────────────────────────────────────────────

export async function checkBackendStatus(): Promise<boolean> {
  try {
    await fetch(`${API_BASE_URL}/health`, {
      method: 'GET',
      signal: AbortSignal.timeout(3000),
    });
    return true;
  } catch {
    return false;
  }
}
