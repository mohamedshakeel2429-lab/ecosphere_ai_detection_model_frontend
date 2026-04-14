export type AIState = 'idle' | 'listening' | 'thinking' | 'speaking';

export type MicPermission = 'unknown' | 'granted' | 'denied' | 'unavailable';

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: Date;
}

export interface SpeechHookReturn {
  transcript: string;
  isListening: boolean;
  startListening: () => void;
  stopListening: () => void;
  speak: (text: string, onEnd?: () => void) => void;
  supported: boolean;
  micPermission: MicPermission;
  speechError: string | null;
}

export interface YOLODetection {
  label: string;
  confidence: number;
  bbox: [number, number, number, number];
}

export interface APIHooks {
  detectObjects: (imageData: string) => Promise<YOLODetection[]>;
  generateText: (prompt: string) => Promise<string>;
  generateImage: (prompt: string) => Promise<string>;
}

export interface IdeaResult {
  object: string;
  ideas: string[];
}

export interface IdeaImagesResult {
  images: string[];
}
