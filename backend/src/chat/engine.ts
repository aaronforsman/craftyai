import type { ChatMsg, ContentBlock, LLM, StreamEvent, ToolUse } from '../ai/types.js';
import type { Repo } from '../db/repo.js';
import type {
  FlowOrigin,
  Message,
  Project,
  ProjectState,
  ToolCallLog,
} from '../db/types.js';
import { newId, nowIso } from '../util/ids.js';
import { log } from '../util/log.js';
import { assemblePrompt, FLOW_OVERLAYS } from '../prompts/assemble.js';
import { INTENT_CLASSIFIER_PROMPT, parseIntent } from '../prompts/intent.js';
import { CRAFTY_TOOLS, applyTool, type ToolEffect } from './tools.js';
import { filterUserInput } from '../safety/inputFilter.js';
import { filterOutput } from '../safety/outputFilter.js';
import { SAFE_RESPONSES } from '../safety/responses.js';
import type { SseStream } from '../util/sse.js';

const STUCK_SENTINEL = '__CRAFTY_STUCK__';

export type EngineEvent =
  | { type: 'user_message'; message: Message }
  | { type: 'text'; delta: string }
  | { type: 'tool'; effect: ToolEffect }
  | { type: 'state'; state: ProjectState }
  | { type: 'quickReplies'; labels: string[] }
  | { type: 'project'; project: Project }
  | { type: 'assistant_message'; message: Message }
  | { type: 'safety'; layer: 'input' | 'output'; category: string }
  | { type: 'error'; message: string }
  | { type: 'done' };

export interface EngineDeps {
  repo: Repo;
  llm: LLM;
}

interface RunArgs {
  userId: string;
  project: Project;
  rawMessage: string;
  /** When true, force RESCUE state and use rescue overlay regardless of intent. */
  forceRescue?: boolean;
  sse: SseStream;
}

function emit(sse: SseStream, ev: EngineEvent): void {
  sse.send(ev.type, ev);
}

async function classifyFlow(
  llm: LLM,
  text: string,
  project: Project,
): Promise<FlowOrigin> {
  // If we already have a flow and we're mid-project, keep using it unless rescue triggers.
  if (project.currentState !== 'INVENTORY' && project.flowOrigin !== 'UNCLEAR') {
    return project.flowOrigin;
  }
  try {
    const raw = await llm.classify(INTENT_CLASSIFIER_PROMPT, text);
    return parseIntent(raw);
  } catch (err) {
    log.warn('intent classify failed, defaulting to UNCLEAR', { err: (err as Error).message });
    return 'UNCLEAR';
  }
}

export async function runChatTurn({
  repo,
  llm,
  args,
}: {
  repo: Repo;
  llm: LLM;
  args: RunArgs;
}): Promise<void> {
  const { userId, sse } = args;
  let { project } = args;
  let { rawMessage } = args;

  // Persist user message immediately so chat history reflects what was said.
  // For the stuck sentinel, we use a friendly client-visible message.
  const userVisibleText = args.forceRescue
    ? "I'm stuck — can you help me figure this out?"
    : rawMessage;

  const userMsg: Message = {
    id: newId('m'),
    projectId: project.id,
    role: 'user',
    content: userVisibleText,
    createdAt: nowIso(),
  };
  await repo.messages.append(userMsg);
  emit(sse, { type: 'user_message', message: userMsg });

  // Input safety filter (skip for stuck sentinel — known safe).
  if (!args.forceRescue) {
    const inFilter = filterUserInput(rawMessage);
    if (inFilter.blocked && inFilter.category && inFilter.safeResponse) {
      await repo.safetyEvents.log({
        id: newId('s'),
        userId,
        projectId: project.id,
        layer: 'input',
        category: inFilter.category,
        ts: nowIso(),
      });
      const reply: Message = {
        id: newId('m'),
        projectId: project.id,
        role: 'assistant',
        content: inFilter.safeResponse,
        createdAt: nowIso(),
      };
      await repo.messages.append(reply);
      emit(sse, { type: 'safety', layer: 'input', category: inFilter.category });
      emit(sse, { type: 'text', delta: inFilter.safeResponse });
      emit(sse, { type: 'assistant_message', message: reply });
      emit(sse, { type: 'done' });
      sse.end();
      return;
    }
  }

  // Determine flow + state.
  let flow: FlowOrigin;
  if (args.forceRescue) {
    flow = project.flowOrigin === 'UNCLEAR' ? 'MID_PROJECT_RESCUE' : project.flowOrigin;
    project = await repo.projects.update(project.id, { currentState: 'RESCUE' });
    emit(sse, { type: 'state', state: 'RESCUE' });
  } else {
    flow = await classifyFlow(llm, rawMessage, project);
    if (project.flowOrigin === 'UNCLEAR' || project.flowOrigin !== flow) {
      project = await repo.projects.update(project.id, { flowOrigin: flow });
    }
    if (flow === 'MID_PROJECT_RESCUE' && project.currentState !== 'RESCUE') {
      project = await repo.projects.update(project.id, { currentState: 'RESCUE' });
      emit(sse, { type: 'state', state: 'RESCUE' });
    }
  }

  // Load history and assemble prompt.
  const history = await repo.messages.listByProject(project.id);
  // Drop the just-appended user message — assemblePrompt adds it via wrapper.
  const priorHistory = history.filter((m) => m.id !== userMsg.id);
  const memory = await repo.memory.get(userId);

  const promptInput = args.forceRescue
    ? "I'm stuck on the project — please help me figure out what to do next."
    : rawMessage;

  const assembled = assemblePrompt({
    project,
    memory,
    flow,
    history: priorHistory,
    userMessage: promptInput,
  });

  // Agentic tool loop:
  //   1. stream model output (text deltas + tool_use blocks)
  //   2. if stop_reason !== tool_use, exit
  //   3. apply tools server-side, append assistant + tool_result turns, repeat
  // Bounded by MAX_TOOL_ROUNDS so a misbehaving model can't loop forever.
  const MAX_TOOL_ROUNDS = 4;

  let fullText = '';
  const quickReplies: string[] = [];
  const toolCallLogs: ToolCallLog[] = [];

  // Working messages for the loop. We start from the assembled messages and
  // append assistant + user (tool_result) turns as the model uses tools.
  const workingMessages: ChatMsg[] = [...assembled.messages];

  let streamFailed = false;

  try {
    for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
      let roundText = '';
      const roundToolUses: ToolUse[] = [];
      let roundStopReason: string | undefined;

      for await (const ev of llm.stream({
        system: assembled.system,
        messages: workingMessages,
        tools: CRAFTY_TOOLS,
        model: 'main',
        maxTokens: 1024,
        temperature: 0.7,
      }) as AsyncIterable<StreamEvent>) {
        if (sse.isClosed()) break;
        if (ev.type === 'text') {
          roundText += ev.delta;
          fullText += ev.delta;
          emit(sse, { type: 'text', delta: ev.delta });
        } else if (ev.type === 'tool_use') {
          roundToolUses.push(ev.tool);
        } else if (ev.type === 'done') {
          roundStopReason = ev.stopReason;
        }
      }

      if (sse.isClosed()) break;

      // No tool calls this round — model finished its turn naturally.
      if (roundToolUses.length === 0 || roundStopReason !== 'tool_use') {
        // Still apply any tools the model emitted even with a non-tool stop reason.
        for (const tu of roundToolUses) {
          const result = await applyTool({
            repo,
            project,
            toolName: tu.name,
            toolInput: tu.input,
          });
          project = result.project;
          if (result.quickReplies) quickReplies.push(...result.quickReplies);
          toolCallLogs.push({ name: tu.name, input: tu.input, result: result.effect.result });
          emit(sse, { type: 'tool', effect: result.effect });
        }
        break;
      }

      // Apply this round's tools and build the tool_result turn.
      const toolResultBlocks: ContentBlock[] = [];
      for (const tu of roundToolUses) {
        const result = await applyTool({
          repo,
          project,
          toolName: tu.name,
          toolInput: tu.input,
        });
        project = result.project;
        if (result.quickReplies) quickReplies.push(...result.quickReplies);
        toolCallLogs.push({ name: tu.name, input: tu.input, result: result.effect.result });
        emit(sse, { type: 'tool', effect: result.effect });

        toolResultBlocks.push({
          type: 'tool_result',
          tool_use_id: tu.id,
          content: JSON.stringify(result.effect.result ?? { applied: result.effect.applied }),
          is_error: !result.effect.applied,
        });
      }

      // Reconstruct the assistant turn that produced this round's output.
      const assistantBlocks: ContentBlock[] = [];
      if (roundText) assistantBlocks.push({ type: 'text', text: roundText });
      for (const tu of roundToolUses) {
        assistantBlocks.push({
          type: 'tool_use',
          id: tu.id,
          name: tu.name,
          input: tu.input,
        });
      }

      workingMessages.push({ role: 'assistant', content: assistantBlocks });
      workingMessages.push({ role: 'user', content: toolResultBlocks });

      // Loop: model gets the tool_result and is expected to continue text (e.g. ask the supply question).
      if (round === MAX_TOOL_ROUNDS - 1) {
        log.warn('agentic tool loop hit max rounds', {
          projectId: project.id,
          rounds: MAX_TOOL_ROUNDS,
        });
      }
    }
  } catch (err) {
    log.error('llm stream failed', { err: (err as Error).message });
    streamFailed = true;
    emit(sse, { type: 'error', message: 'something_went_wrong' });
    if (!fullText.trim()) {
      fullText = SAFE_RESPONSES.outputFallback;
      emit(sse, { type: 'text', delta: fullText });
    }
  }
  void streamFailed;

  // Output safety filter.
  const outCheck = filterOutput(fullText);
  if (!outCheck.ok && outCheck.category && outCheck.fallback) {
    await repo.safetyEvents.log({
      id: newId('s'),
      userId,
      projectId: project.id,
      layer: 'output',
      category: outCheck.category,
      ts: nowIso(),
    });
    fullText = outCheck.fallback;
    emit(sse, { type: 'safety', layer: 'output', category: outCheck.category });
    emit(sse, { type: 'text', delta: `\n\n${fullText}` });
  }

  // Persist assistant message.
  const assistantMsg: Message = {
    id: newId('m'),
    projectId: project.id,
    role: 'assistant',
    content: fullText.trim() || SAFE_RESPONSES.outputFallback,
    toolCalls: toolCallLogs.length ? toolCallLogs : undefined,
    createdAt: nowIso(),
  };
  await repo.messages.append(assistantMsg);

  // Update memory: track this as the last project + ensure history.
  await touchMemory(repo, userId, project);

  emit(sse, { type: 'project', project });
  if (quickReplies.length) emit(sse, { type: 'quickReplies', labels: quickReplies });
  emit(sse, { type: 'assistant_message', message: assistantMsg });
  emit(sse, { type: 'done' });
  sse.end();
}

async function touchMemory(repo: Repo, userId: string, project: Project): Promise<void> {
  const mem = await repo.memory.get(userId);
  const existingIdx = mem.projectHistory.findIndex((p) => p.projectId === project.id);
  const ref = {
    projectId: project.id,
    title: project.title || 'Untitled project',
    status: project.status,
    date: project.updatedAt,
  };
  let history = mem.projectHistory;
  if (existingIdx >= 0) {
    history = [...history];
    history[existingIdx] = ref;
  } else {
    history = [ref, ...history].slice(0, 10);
  }
  // Bump project to front when it's the most recently active.
  history = [ref, ...history.filter((p) => p.projectId !== project.id)].slice(0, 10);
  await repo.memory.upsert({
    ...mem,
    lastProjectId: project.id,
    projectHistory: history,
  });
}

export { STUCK_SENTINEL, FLOW_OVERLAYS };
