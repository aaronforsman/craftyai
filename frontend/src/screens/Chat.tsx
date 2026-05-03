import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ChatBubble } from '@/components/chat/ChatBubble';
import { ChatInput } from '@/components/chat/ChatInput';
import { QuickReplies } from '@/components/chat/QuickReplyChip';
import { ImStuckButton } from '@/components/chat/ImStuckButton';
import { ProjectPlanCard } from '@/components/project/ProjectPlanCard';
import { ProjectPanel } from '@/components/project/ProjectPanel';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { RescueModal } from '@/screens/modals/RescueModal';
import { api } from '@/lib/api';
import { startChatStream, type ChatStreamEvent } from '@/lib/sse';
import type { Project } from '@/lib/types';
import { useChatStore, type UiMessage } from '@/state/useChatStore';

function uid() {
  return Math.random().toString(36).slice(2, 11);
}

export function ChatScreen() {
  const params = useParams<{ projectId?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const seedMessage = searchParams.get('seed') ?? undefined;

  const {
    project,
    messages,
    quickReplies,
    streaming,
    setProject,
    setMessages,
    appendMessage,
    upsertMessage,
    appendDelta,
    setQuickReplies,
    clearQuickReplies,
    setStreaming,
    reset,
  } = useChatStore();

  const [showSupply, setShowSupply] = useState(false);
  const [showRescue, setShowRescue] = useState(false);
  const [rescueAnchorIdx, setRescueAnchorIdx] = useState<number | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const seededRef = useRef(false);

  // Bootstrap: ensure we have a project. If none in URL, create one and redirect.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      reset();
      try {
        if (!params.projectId) {
          const { project: created } = await api.createProject({});
          if (!cancelled) navigate(`/chat/${created.id}${seedMessage ? `?seed=${encodeURIComponent(seedMessage)}` : ''}`, { replace: true });
          return;
        }
        const { project: p, history } = await api.getHistory(params.projectId);
        if (cancelled) return;
        setProject(p);
        setMessages(
          history.map((m) => ({
            id: m.id,
            projectId: m.projectId,
            role: m.role,
            content: m.content,
            createdAt: m.createdAt,
            toolCalls: m.toolCalls,
          })),
        );
      } catch {
        if (!cancelled) navigate('/');
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.projectId]);

  // Auto-scroll to bottom on message changes.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages.length, streaming]);

  const send = useCallback(
    (text: string, opts?: { rescue?: boolean }) => {
      if (!project) return;
      if (streaming) return;
      clearQuickReplies();
      setStreaming(true);

      const assistantId = `pending_${uid()}`;
      // Optimistically add user message + placeholder assistant bubble.
      const optimisticUser: UiMessage = {
        id: `pending_user_${uid()}`,
        role: 'user',
        content: opts?.rescue ? "I'm stuck — can you help me figure this out?" : text,
        createdAt: new Date().toISOString(),
        pending: true,
      };
      appendMessage(optimisticUser);
      const placeholder: UiMessage = {
        id: assistantId,
        role: 'assistant',
        content: '',
        createdAt: new Date().toISOString(),
        pending: true,
      };
      appendMessage(placeholder);

      let realUserId: string | null = null;
      let realAssistantId: string | null = null;

      const handle = startChatStream({
        projectId: project.id,
        endpoint: opts?.rescue ? 'stuck' : 'message',
        body: opts?.rescue ? undefined : { message: text },
        onEvent: (ev: ChatStreamEvent) => {
          switch (ev.type) {
            case 'user_message':
              realUserId = ev.message.id;
              useChatStore.setState((s) => ({
                messages: s.messages.map((m) =>
                  m.id === optimisticUser.id
                    ? {
                        id: ev.message.id,
                        role: 'user',
                        content: ev.message.content,
                        createdAt: ev.message.createdAt,
                        pending: false,
                      }
                    : m,
                ),
              }));
              break;
            case 'text':
              if (!realAssistantId) {
                appendDelta(assistantId, ev.delta);
              } else {
                appendDelta(realAssistantId, ev.delta);
              }
              break;
            case 'state':
              setProject(project ? { ...project, currentState: ev.state } : project);
              if (ev.state === 'RESCUE') {
                setRescueAnchorIdx(useChatStore.getState().messages.length);
                setShowRescue(true);
              }
              break;
            case 'tool':
              // Project gets refreshed on `project` event below.
              break;
            case 'project':
              setProject(ev.project);
              break;
            case 'quickReplies':
              setQuickReplies(ev.labels);
              break;
            case 'safety':
              // Visual cue — could surface a tiny banner; for now, just continue.
              break;
            case 'assistant_message':
              // Replace placeholder with real id.
              realAssistantId = ev.message.id;
              useChatStore.setState((s) => {
                const next = s.messages.map((m) =>
                  m.id === assistantId
                    ? {
                        ...m,
                        id: ev.message.id,
                        content: ev.message.content,
                        createdAt: ev.message.createdAt,
                        toolCalls: ev.message.toolCalls,
                        pending: false,
                      }
                    : m,
                );
                return { messages: next };
              });
              break;
            case 'error':
              upsertMessage({
                id: assistantId,
                role: 'assistant',
                content: "Hmm, something glitched. Want to try that again?",
                createdAt: new Date().toISOString(),
              });
              break;
            case 'done':
              setStreaming(false);
              break;
          }
        },
        onError: () => {
          setStreaming(false);
          upsertMessage({
            id: assistantId,
            role: 'assistant',
            content: "Connection hiccup — try sending that again?",
            createdAt: new Date().toISOString(),
          });
        },
      });
      // Could store handle for cancellation if we wanted to support stop button.
      void handle;
    },
    [
      project,
      streaming,
      appendMessage,
      upsertMessage,
      appendDelta,
      clearQuickReplies,
      setQuickReplies,
      setProject,
      setStreaming,
    ],
  );

  // Auto-send seed message on first load (from Home trending chip).
  useEffect(() => {
    if (!project || !seedMessage || seededRef.current || messages.length === 0) return;
    // Only seed if the only message so far is the opening greeting.
    if (messages.length <= 1) {
      seededRef.current = true;
      send(seedMessage);
      const next = new URLSearchParams(searchParams);
      next.delete('seed');
      setSearchParams(next, { replace: true });
    }
  }, [project, seedMessage, messages.length, send, searchParams, setSearchParams]);

  const supplies = project?.supplyInventory ?? [];

  // Find the latest plan tool result among messages.
  const latestPlanMessageId = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      const m = messages[i];
      if (m.toolCalls?.some((t) => t.name === 'proposeProjectPlan' && (t.result as any)?.plan)) {
        return m.id;
      }
    }
    return null;
  }, [messages]);

  const planForCard = project?.plan ?? null;
  const showInlinePlan = !!planForCard;

  // Filter messages for the rescue modal: only those from the rescue anchor onwards.
  const rescueMessages = useMemo(() => {
    if (rescueAnchorIdx == null) return [] as UiMessage[];
    return messages.slice(Math.max(0, rescueAnchorIdx - 1));
  }, [messages, rescueAnchorIdx]);

  if (!project) {
    return <div className="p-8 text-pencil">Loading project…</div>;
  }

  return (
    <div className="h-[100dvh] flex flex-col bg-chalk">
      {/* Header */}
      <header className="flex items-center justify-between px-4 py-3 border-b border-pebble bg-chalk safe-top">
        <Link to="/" className="text-coral font-bold flex items-center gap-1">
          <span aria-hidden>‹</span> Back
        </Link>
        <div className="font-display font-bold text-plum truncate max-w-[60%] text-center">
          {project.title || 'New project'}
        </div>
        <button
          type="button"
          onClick={() => setShowSupply(true)}
          className="md:hidden text-sm font-semibold text-plum px-3 py-1.5 rounded-full bg-pebble"
        >
          {project.plan
            ? `Step ${Math.min(project.currentStepIndex + 1, project.plan.steps.length)}/${project.plan.steps.length}`
            : `Supplies (${supplies.filter((s) => s.confirmed).length})`}
        </button>
        <div className="hidden md:block w-12" />
      </header>

      {/* Body */}
      <div className="flex-1 min-h-0 flex">
        {/* Chat column */}
        <section className="flex-1 min-w-0 flex flex-col">
          <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
            {messages.map((m) => (
              <div key={m.id} className="space-y-2">
                <ChatBubble role={m.role === 'user' ? 'user' : 'assistant'} pending={m.pending}>
                  {m.content || (m.pending ? <PendingDots /> : '…')}
                </ChatBubble>
                {showInlinePlan && m.id === latestPlanMessageId && planForCard && (
                  <div className="md:max-w-[72%] ml-9">
                    <ProjectPlanCard project={project} plan={planForCard} showStart />
                  </div>
                )}
              </div>
            ))}
            <QuickReplies labels={quickReplies} onPick={(l) => send(l)} disabled={streaming} />
          </div>

          <footer className="border-t border-pebble bg-chalk px-4 pt-3 pb-3 safe-bottom">
            <div className="flex items-center gap-2">
              <ImStuckButton onClick={() => send("I'm stuck", { rescue: true })} disabled={streaming} />
              <div className="flex-1 min-w-0">
                <ChatInput onSend={(t) => send(t)} disabled={streaming} />
              </div>
            </div>
          </footer>
        </section>

        {/* Tablet project panel */}
        <aside className="hidden md:block w-[340px] border-l border-pebble p-4">
          <ProjectPanel project={project} onProjectUpdate={setProject} />
        </aside>
      </div>

      {/* Mobile project sheet */}
      <BottomSheet
        open={showSupply}
        onClose={() => setShowSupply(false)}
        title={project.plan ? 'Project' : 'Supplies'}
      >
        <ProjectPanel project={project} onProjectUpdate={setProject} variant="sheet" />
      </BottomSheet>

      <RescueModal
        open={showRescue}
        onClose={() => setShowRescue(false)}
        messages={rescueMessages}
        quickReplies={quickReplies}
        streaming={streaming}
        onSend={(t) => send(t)}
      />
    </div>
  );
}

function PendingDots() {
  return (
    <span className="inline-flex gap-1 items-center text-pencil">
      <span className="w-1.5 h-1.5 bg-pencil rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
      <span className="w-1.5 h-1.5 bg-pencil rounded-full animate-bounce" style={{ animationDelay: '120ms' }} />
      <span className="w-1.5 h-1.5 bg-pencil rounded-full animate-bounce" style={{ animationDelay: '240ms' }} />
    </span>
  );
}
