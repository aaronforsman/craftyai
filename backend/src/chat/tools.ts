import type { ToolDef } from '../ai/types.js';
import type {
  Project,
  ProjectPlan,
  ProjectState,
  SupplyItem,
} from '../db/types.js';
import type { Repo } from '../db/repo.js';
import { log } from '../util/log.js';

export const CRAFTY_TOOLS: ToolDef[] = [
  {
    name: 'proposeProjectPlan',
    description:
      'Save a concrete project plan once you and the kid have landed on what to make. Fills in the Project card the kid sees in the UI.',
    input_schema: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Short project title.' },
        difficulty: {
          type: 'string',
          enum: ['beginner', 'intermediate', 'advanced'],
        },
        estimatedMinutes: { type: 'number' },
        tags: { type: 'array', items: { type: 'string' } },
        supplies: {
          type: 'array',
          items: { type: 'string' },
          description: 'Plain list of supplies the kid will use.',
        },
        steps: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              body: { type: 'string' },
              tip: { type: 'string' },
            },
            required: ['title', 'body'],
          },
        },
      },
      required: ['title', 'difficulty', 'estimatedMinutes', 'supplies', 'steps'],
    },
  },
  {
    name: 'updateSupplyInventory',
    description:
      'Add, remove, or confirm supplies in the persistent supply panel as the kid mentions them.',
    input_schema: {
      type: 'object',
      properties: {
        op: { type: 'string', enum: ['add', 'remove', 'confirm'] },
        items: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              quantity: { type: 'string' },
              color: { type: 'string' },
              required: { type: 'boolean' },
            },
            required: ['name'],
          },
        },
      },
      required: ['op', 'items'],
    },
  },
  {
    name: 'setProjectState',
    description: 'Move the project state machine to a new state.',
    input_schema: {
      type: 'object',
      properties: {
        state: {
          type: 'string',
          enum: ['INVENTORY', 'SUGGESTION', 'MAKING', 'RESCUE', 'COMPLETE'],
        },
      },
      required: ['state'],
    },
  },
  {
    name: 'markStepComplete',
    description: 'Mark the given step index as complete and advance progress.',
    input_schema: {
      type: 'object',
      properties: {
        index: { type: 'number' },
      },
      required: ['index'],
    },
  },
  {
    name: 'suggestQuickReplies',
    description:
      'Offer 2-4 short tappable reply chips for the kid (rendered under your chat bubble).',
    input_schema: {
      type: 'object',
      properties: {
        labels: {
          type: 'array',
          items: { type: 'string' },
          minItems: 2,
          maxItems: 4,
        },
      },
      required: ['labels'],
    },
  },
];

export interface ToolEffect {
  name: string;
  input: unknown;
  result: unknown;
  applied: boolean;
}

interface PartialPlan {
  title?: string;
  difficulty?: ProjectPlan['difficulty'];
  estimatedMinutes?: number;
  tags?: string[];
  supplies?: string[];
  steps?: Array<{ title?: string; body?: string; tip?: string }>;
}

function coercePlan(input: PartialPlan): ProjectPlan | null {
  if (!input.title || !input.steps || !Array.isArray(input.steps)) return null;
  const steps = input.steps
    .filter((s): s is { title: string; body: string; tip?: string } => !!s.title && !!s.body)
    .map((s) => ({ title: s.title, body: s.body, tip: s.tip }));
  if (!steps.length) return null;
  return {
    title: input.title,
    difficulty: input.difficulty ?? 'beginner',
    estimatedMinutes: input.estimatedMinutes ?? 30,
    tags: Array.isArray(input.tags) ? input.tags : [],
    supplies: Array.isArray(input.supplies) ? input.supplies : [],
    steps,
  };
}

function mergeSupplies(
  current: SupplyItem[],
  op: 'add' | 'remove' | 'confirm',
  items: Array<Partial<SupplyItem> & { name: string }>,
): SupplyItem[] {
  const byName = new Map(current.map((s) => [s.name.toLowerCase(), s]));
  if (op === 'remove') {
    for (const it of items) byName.delete(it.name.toLowerCase());
  } else {
    for (const it of items) {
      const key = it.name.toLowerCase();
      const existing = byName.get(key);
      if (existing) {
        byName.set(key, {
          ...existing,
          ...it,
          name: existing.name,
          confirmed: op === 'confirm' ? true : existing.confirmed,
        });
      } else {
        byName.set(key, {
          name: it.name,
          quantity: it.quantity,
          color: it.color,
          confirmed: op === 'confirm' ? true : false,
          required: it.required ?? false,
        });
      }
    }
  }
  return Array.from(byName.values());
}

export interface ApplyToolArgs {
  repo: Repo;
  project: Project;
  toolName: string;
  toolInput: Record<string, unknown>;
}

export interface ApplyToolResult {
  effect: ToolEffect;
  project: Project;
  /** Quick-reply labels emitted by suggestQuickReplies tool, if any. */
  quickReplies?: string[];
}

export async function applyTool({
  repo,
  project,
  toolName,
  toolInput,
}: ApplyToolArgs): Promise<ApplyToolResult> {
  try {
    switch (toolName) {
      case 'proposeProjectPlan': {
        const plan = coercePlan(toolInput as PartialPlan);
        if (!plan) {
          return {
            project,
            effect: { name: toolName, input: toolInput, result: 'invalid_plan', applied: false },
          };
        }
        const updated = await repo.projects.update(project.id, {
          plan,
          title: plan.title,
          currentState: project.currentState === 'INVENTORY' ? 'SUGGESTION' : project.currentState,
        });
        return {
          project: updated,
          effect: { name: toolName, input: toolInput, result: { plan }, applied: true },
        };
      }
      case 'updateSupplyInventory': {
        const op = (toolInput.op as 'add' | 'remove' | 'confirm') ?? 'add';
        const items = (toolInput.items as Array<Partial<SupplyItem> & { name: string }>) ?? [];
        const next = mergeSupplies(project.supplyInventory, op, items);
        const updated = await repo.projects.update(project.id, { supplyInventory: next });
        return {
          project: updated,
          effect: {
            name: toolName,
            input: toolInput,
            result: { supplyInventory: next },
            applied: true,
          },
        };
      }
      case 'setProjectState': {
        const state = toolInput.state as ProjectState;
        const valid: ProjectState[] = ['INVENTORY', 'SUGGESTION', 'MAKING', 'RESCUE', 'COMPLETE'];
        if (!valid.includes(state)) {
          return {
            project,
            effect: { name: toolName, input: toolInput, result: 'invalid_state', applied: false },
          };
        }
        const patch: Partial<Project> = { currentState: state };
        if (state === 'COMPLETE') patch.status = 'finished';
        const updated = await repo.projects.update(project.id, patch);
        return {
          project: updated,
          effect: { name: toolName, input: toolInput, result: { state }, applied: true },
        };
      }
      case 'markStepComplete': {
        const idx = Number(toolInput.index);
        if (!Number.isFinite(idx) || idx < 0) {
          return {
            project,
            effect: { name: toolName, input: toolInput, result: 'invalid_index', applied: false },
          };
        }
        const totalSteps = project.plan?.steps.length ?? 0;
        const nextIndex = Math.min(idx + 1, totalSteps);
        const patch: Partial<Project> = { currentStepIndex: nextIndex };
        if (totalSteps > 0 && nextIndex >= totalSteps) {
          patch.currentState = 'COMPLETE';
          patch.status = 'finished';
        }
        const updated = await repo.projects.update(project.id, patch);
        return {
          project: updated,
          effect: {
            name: toolName,
            input: toolInput,
            result: { currentStepIndex: nextIndex },
            applied: true,
          },
        };
      }
      case 'suggestQuickReplies': {
        const labels = (toolInput.labels as string[]) ?? [];
        return {
          project,
          quickReplies: labels.slice(0, 4),
          effect: { name: toolName, input: toolInput, result: { labels }, applied: true },
        };
      }
      default:
        return {
          project,
          effect: { name: toolName, input: toolInput, result: 'unknown_tool', applied: false },
        };
    }
  } catch (err) {
    log.error('applyTool failed', { name: toolName, err: (err as Error).message });
    return {
      project,
      effect: { name: toolName, input: toolInput, result: 'error', applied: false },
    };
  }
}
