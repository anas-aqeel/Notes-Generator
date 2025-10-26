export interface PracticeQuestion {
  question: string;
  solution: string;
}

export interface Subtopic {
  title: string;
  explanation: string;
  background: string;
  examples: string[];
  practiceQuestions: PracticeQuestion[];
  applications: string;
  keyTakeaways: string[];
}

export interface GeneratedNotes {
  mainTopic: string;
  introduction: string;
  subtopics: Subtopic[];
}