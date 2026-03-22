export type RoundCategory = 'reversed_words' | 'general_knowledge' | 'bus_complete' | 'movies' | 'football' | 'proverbs' | 'visuals';

export interface PlayerHistoryItem {
  content: string;
  isCorrect: boolean;
  timestamp: number;
  points?: number;
}

export interface Player {
  id: string;
  name: string;
  score: number;
  lastChange?: number;
  correctAnswers: string[]; // Keeping for backward compatibility if needed, but will use history
  history: PlayerHistoryItem[];
}

export interface Question {
  id: string;
  category: RoundCategory;
  content: string;
  answer: string;
  points: number;
}

export interface GameLog {
  id: string;
  message: string;
  timestamp: number;
}

export type GameState = 'landing' | 'setup' | 'playing' | 'bus_scoring' | 'finished';
