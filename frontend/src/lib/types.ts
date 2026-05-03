export type ProjectState =
  | 'INVENTORY'
  | 'SUGGESTION'
  | 'MAKING'
  | 'RESCUE'
  | 'COMPLETE';

export type ProjectStatus = 'in-progress' | 'finished' | 'abandoned';

export type FlowOrigin =
  | 'SUPPLY_INVENTORY'
  | 'PICK_A_PROJECT'
  | 'CRAFT_TYPE'
  | 'IDEA_OR_MOOD'
  | 'MID_PROJECT_RESCUE'
  | 'RE_ENGAGEMENT'
  | 'UNCLEAR';

export interface User {
  id: string;
  username: string;
  displayName: string;
}

export interface SupplyItem {
  name: string;
  quantity?: string;
  color?: string;
  confirmed: boolean;
  required: boolean;
}

export interface ProjectStep {
  title: string;
  body: string;
  tip?: string;
}

export interface ProjectPlan {
  title: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  estimatedMinutes: number;
  tags: string[];
  supplies: string[];
  steps: ProjectStep[];
}

export interface Project {
  id: string;
  userId: string;
  title: string;
  status: ProjectStatus;
  flowOrigin: FlowOrigin;
  plan: ProjectPlan | null;
  supplyInventory: SupplyItem[];
  currentState: ProjectState;
  currentStepIndex: number;
  emoji?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Message {
  id: string;
  projectId: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  createdAt: string;
  toolCalls?: Array<{ name: string; input: unknown; result?: unknown }>;
}

export interface MemoryProjectRef {
  projectId: string;
  title: string;
  status: ProjectStatus;
  date: string;
}

export interface Memory {
  userId: string;
  lastProjectId?: string;
  projectHistory: MemoryProjectRef[];
  supplyAffinity: string[];
  flaggedPreferences: string[];
}
