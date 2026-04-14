import { useCallback } from 'react';
import { chatWithAI } from '../utils/api';

export function useAIResponse() {
  const generateResponse = useCallback(async (input: string): Promise<string> => {
    try {
      return await chatWithAI(input);
    } catch (error) {
      if (error instanceof Error) return error.message;
      return 'Something went wrong. Please try again.';
    }
  }, []);

  return { generateResponse };
}
