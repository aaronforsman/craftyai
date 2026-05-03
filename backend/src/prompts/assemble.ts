import type { FlowOrigin, Memory, Message, Project, ProjectState } from '../db/types.js';
import { BASE_SYSTEM_PROMPT } from './base.js';
import { SUPPLY_INVENTORY_OVERLAY } from './overlays/supplyInventory.js';
import { PICK_PROJECT_OVERLAY } from './overlays/pickProject.js';
import { CRAFT_TYPE_OVERLAY } from './overlays/craftType.js';
import { IDEA_MOOD_OVERLAY } from './overlays/ideaMood.js';
import { MID_PROJECT_RESCUE_OVERLAY } from './overlays/midProjectRescue.js';
import { RE_ENGAGEMENT_OVERLAY } from './overlays/reEngagement.js';
import type { ChatMsg } from '../ai/types.js';

export const FLOW_OVERLAYS: Record<FlowOrigin, string> = {
  SUPPLY_INVENTORY: SUPPLY_INVENTORY_OVERLAY,
  PICK_A_PROJECT: PICK_PROJECT_OVERLAY,
  CRAFT_TYPE: CRAFT_TYPE_OVERLAY,
  IDEA_OR_MOOD: IDEA_MOOD_OVERLAY,
  MID_PROJECT_RESCUE: MID_PROJECT_RESCUE_OVERLAY,
  RE_ENGAGEMENT: RE_ENGAGEMENT_OVERLAY,
  UNCLEAR: SUPPLY_INVENTORY_OVERLAY,
};

const HISTORY_WINDOW = 12;
const SUMMARY_KEEP_AFTER = 8;

export function pickFlowOverlay(flow: FlowOrigin, state: ProjectState): string {
  // Mid-project rescue can be appended on top of an existing flow without replacing it.
  if (state === 'RESCUE' && flow !== 'MID_PROJECT_RESCUE') {
    return `${FLOW_OVERLAYS[flow]}\n\n--- RESCUE OVERLAY (active) ---\n${MID_PROJECT_RESCUE_OVERLAY}`;
  }
  return FLOW_OVERLAYS[flow] ?? FLOW_OVERLAYS.UNCLEAR;
}

function formatSupplyList(project: Project): string {
  if (!project.supplyInventory.length) return '(none confirmed yet)';
  return project.supplyInventory
    .map((s) => {
      const parts = [s.name];
      if (s.quantity) parts.push(`(${s.quantity})`);
      if (s.color) parts.push(`[${s.color}]`);
      if (!s.confirmed) parts.push('(unconfirmed)');
      return `- ${parts.join(' ')}`;
    })
    .join('\n');
}

function formatMemoryBlock(memory: Memory | null, currentProjectId: string): string {
  if (!memory) return '(no prior sessions)';
  const lines: string[] = [];
  if (memory.lastProjectId && memory.lastProjectId !== currentProjectId) {
    const last = memory.projectHistory.find((p) => p.projectId === memory.lastProjectId);
    if (last) {
      lines.push(`- Last project: ${last.title} (${last.date})`);
      lines.push(`- Last project status: ${last.status}`);
    }
  }
  const others = memory.projectHistory
    .filter((p) => p.projectId !== memory.lastProjectId && p.projectId !== currentProjectId)
    .slice(0, 3);
  if (others.length) {
    lines.push(`- Previous projects: ${others.map((p) => p.title).join(', ')}`);
  }
  if (memory.flaggedPreferences.length) {
    lines.push(`- Preferences: ${memory.flaggedPreferences.join('; ')}`);
  }
  return lines.length ? lines.join('\n') : '(no prior sessions)';
}

export function buildContextBlock(
  project: Project,
  flow: FlowOrigin,
  memory: Memory | null,
): string {
  const lines: string[] = [];
  lines.push('[CONTEXT]');
  lines.push(`Session state: ${project.currentState}`);
  lines.push(`Active flow: ${flow}`);
  if (project.title) lines.push(`Project title: ${project.title}`);
  if (project.plan) {
    lines.push(`Project plan locked in: yes (${project.plan.steps.length} steps).`);
    if (project.currentState === 'MAKING') {
      lines.push(`Current step index: ${project.currentStepIndex}`);
    }
  }
  lines.push('');
  lines.push('Supply inventory (confirmed this session):');
  lines.push(formatSupplyList(project));
  lines.push('');
  lines.push('Long-term memory:');
  lines.push(formatMemoryBlock(memory, project.id));
  if (project.historySummary) {
    lines.push('');
    lines.push('Earlier in this session (summary):');
    lines.push(project.historySummary);
  }
  lines.push('[END CONTEXT]');
  return lines.join('\n');
}

export function windowMessages(messages: Message[]): {
  windowed: ChatMsg[];
  droppedCount: number;
} {
  const trimmed = messages.filter((m) => m.role === 'user' || m.role === 'assistant');
  if (trimmed.length <= HISTORY_WINDOW) {
    return {
      windowed: trimmed.map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content })),
      droppedCount: 0,
    };
  }
  const kept = trimmed.slice(-SUMMARY_KEEP_AFTER);
  const dropped = trimmed.length - kept.length;
  return {
    windowed: kept.map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content })),
    droppedCount: dropped,
  };
}

export function wrapUserTurn(raw: string): string {
  return `Kid says: "${raw.replace(/"/g, '\\"')}"`;
}

export interface AssembledPrompt {
  system: string;
  messages: ChatMsg[];
}

export function assemblePrompt(args: {
  project: Project;
  memory: Memory | null;
  flow: FlowOrigin;
  history: Message[];
  userMessage: string;
}): AssembledPrompt {
  const overlay = pickFlowOverlay(args.flow, args.project.currentState);
  const context = buildContextBlock(args.project, args.flow, args.memory);
  const system = [BASE_SYSTEM_PROMPT, overlay, context].join('\n\n');
  const { windowed } = windowMessages(args.history);
  const messages: ChatMsg[] = [
    ...windowed,
    { role: 'user', content: wrapUserTurn(args.userMessage) },
  ];
  return { system, messages };
}
