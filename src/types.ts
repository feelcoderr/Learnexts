export type LearningPhase = 'input' | 'learning' | 'quiz' | 'feedback';
export type ExplanationStyle = 'simple' | 'analogy' | 'technical' | 'visual';

export interface ExplanationSet {
  simple: string;
  analogy: string;
  technical: string;
  visual: string;
}

export interface ConceptData {
  name: string;
  explanations: ExplanationSet;
  keyPoints: string[];
  realWorldExample: string;
  quizQuestion: string;
  quizCorrectAnswer: string;
}

export interface LearnedConcept {
  name: string;
  score: number;
  status: 'mastered' | 'learning' | 'struggling';
  time: number; // in minutes
  level: number;
}

export interface LearningStats {
  conceptsLearned: number;
  averageScore: number;
  currentLevel: string;
  timeLearning: number;
}
