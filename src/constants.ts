import { ConceptData, LearnedConcept } from './types';

export const MOCK_CONCEPT: ConceptData = {
  name: "Machine Learning",
  explanations: {
    simple: "Machine learning teaches computers to learn from examples. Like showing a child 100 pictures of cats, so they learn what a cat looks like without you explaining every single feature manually.",
    analogy: "Think of ML like training a dog. You show it examples (treats for sitting), and it learns the pattern (sit → treat). The algorithm is like the dog's brain learning which patterns lead to the best results through repetition.",
    technical: "Machine learning utilizes statistical models to identify patterns in high-dimensional training data. Algorithms minimize a loss function via gradient descent, iteratively learning feature representations that generalize to unseen data.",
    visual: "Imagine a graph where each training example is a colored dot. The algorithm draws a decision boundary (a line or curve) that separates different categories. It constantly adjusts this line until it correctly classifies most dots."
  },
  keyPoints: [
    "Learn from patterns in data, not hard-coded rules",
    "Predictive performance improves with more quality data",
    "Powers everything from Netflix picks to medical diagnostics"
  ],
  realWorldExample: "Netflix recommendations, Google Photos organizing your pictures, Spotify Discover Weekly.",
  quizQuestion: "What is the primary difference between traditional programming and machine learning?",
  quizCorrectAnswer: "Traditional programming uses explicit rules, while machine learning learns patterns directly from data to make predictions."
};

export const MOCK_HISTORY: LearnedConcept[] = [
  { name: "Machine Learning", score: 85, status: "mastered", time: 12, level: 5 },
  { name: "Neural Networks", score: 72, status: "learning", time: 8, level: 6 },
  { name: "Quantum Physics", score: 55, status: "struggling", time: 15, level: 8 }
];

export const SUGGESTIONS = ["Machine Learning", "Quantum Physics", "Photosynthesis", "Ancient History", "Deep Learning", "BlockChain"];
