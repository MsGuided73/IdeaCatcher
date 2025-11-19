
export enum IdeaStatus {
  NEW = 'New',
  ANALYZING = 'Analyzing',
  POTENTIAL = 'Potential',
  DISCARD = 'Discard',
  ARCHIVED = 'Archived',
  TODO = 'To-Do'
}

export interface AnalysisData {
  summary: string;
  feasibilityScore: number;
  marketPotential: string;
  swot: {
    strengths: string[];
    weaknesses: string[];
    opportunities: string[];
    threats: string[];
  };
  recommendation: 'PURSUE' | 'PIVOT' | 'DISCARD';
  nextSteps: string[];
}

export interface Task {
  id: string;
  title: string;
  completed: boolean;
  subtasks?: Task[];
}

export interface Comment {
  id: string;
  author: string;
  text: string;
  createdAt: number;
}

export interface Idea {
  id: string;
  title: string;
  transcript: string;
  audioUrl?: string; // Local blob URL for playback
  createdAt: number;
  tags: string[];
  category: string;
  status: IdeaStatus;
  analysis?: AnalysisData;
  dueDate?: number;
  tasks?: Task[];
  collaborators?: string[];
  comments?: Comment[];
}

export type ViewState = 'CAPTURE' | 'LIST' | 'DETAIL' | 'MARKET_RESEARCH';

export interface ResearchFolder {
  id: string;
  name: string;
  createdAt: number;
}

export interface ResearchPrompt {
  id: string;
  title: string;
  content: string;
  folderId?: string; // undefined/null means root
  createdAt: number;
  updatedAt: number;
  lastReport?: string;
}
