import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import type { Project, ProjectPlan, SupplyItem } from '@/lib/types';
import { SupplyChip } from '@/components/chat/SupplyChip';

interface Props {
  project: Project;
  onProjectUpdate: (project: Project) => void;
  variant?: 'panel' | 'sheet';
}

const DIFFICULTY_TONE: Record<ProjectPlan['difficulty'], string> = {
  beginner: 'bg-mint text-plum',
  intermediate: 'bg-sunshine text-plum',
  advanced: 'bg-lavender text-plum',
};

export function ProjectPanel({ project, onProjectUpdate, variant = 'panel' }: Props) {
  const plan = project.plan;
  const supplies = project.supplyInventory ?? [];
  const isComplete = project.currentState === 'COMPLETE';

  const totalSteps = plan?.steps.length ?? 0;
  const currentIdx = Math.min(project.currentStepIndex, Math.max(0, totalSteps - 1));
  const currentStep = plan?.steps[currentIdx];

  const [showHint, setShowHint] = useState(false);
  const [busy, setBusy] = useState(false);
  const [suppliesOpen, setSuppliesOpen] = useState(!plan); // open by default when no plan yet

  useEffect(() => {
    setShowHint(false);
  }, [currentIdx, project.id]);

  const markComplete = async () => {
    if (!plan || busy) return;
    setBusy(true);
    try {
      const next = currentIdx + 1;
      const patch: Parameters<typeof api.patchProject>[1] = { currentStepIndex: next };
      if (next >= totalSteps) {
        patch.status = 'finished';
        patch.currentState = 'COMPLETE';
      }
      const { project: updated } = await api.patchProject(project.id, patch);
      onProjectUpdate(updated);
    } finally {
      setBusy(false);
    }
  };

  const wrap =
    variant === 'panel'
      ? 'flex flex-col h-full overflow-hidden'
      : 'flex flex-col gap-4';

  return (
    <div className={wrap}>
      {/* Header */}
      <header className="px-1 pt-1">
        <div className="flex items-center gap-2 text-h3 text-plum">
          <span aria-hidden className="text-xl">
            {project.emoji ?? (plan ? '🎨' : '✨')}
          </span>
          <span className="truncate">
            {plan?.title ?? project.title ?? 'Working on it…'}
          </span>
        </div>
        {plan && (
          <div className="mt-2 flex flex-wrap items-center gap-2 text-caption">
            <span className="inline-flex items-center gap-1 text-pencil">
              ⏱ ~{plan.estimatedMinutes} min
            </span>
            <span
              className={`pill capitalize ${DIFFICULTY_TONE[plan.difficulty]}`}
            >
              {plan.difficulty}
            </span>
            {plan.tags.slice(0, 2).map((t) => (
              <span key={t} className="pill bg-coral/15 text-coral">
                {t}
              </span>
            ))}
          </div>
        )}
      </header>

      {/* Progress strip */}
      {plan && (
        <div className="px-1 mt-3">
          <div className="flex items-center justify-between text-caption text-pencil mb-1.5">
            <span className="font-semibold text-plum">
              {isComplete
                ? 'All done'
                : `Step ${Math.min(currentIdx + 1, totalSteps)} of ${totalSteps}`}
            </span>
            <span>
              {Math.round(
                (Math.min(currentIdx + (isComplete ? 1 : 0), totalSteps) / Math.max(totalSteps, 1)) *
                  100,
              )}
              %
            </span>
          </div>
          <div className="h-1.5 rounded-full bg-pebble overflow-hidden">
            <div
              className="h-full bg-coral transition-all"
              style={{
                width: `${
                  Math.round(
                    (Math.min(currentIdx + (isComplete ? 1 : 0), totalSteps) /
                      Math.max(totalSteps, 1)) *
                      100,
                  )
                }%`,
              }}
              aria-hidden
            />
          </div>
        </div>
      )}

      {/* Scroll body */}
      <div
        className={`mt-3 flex-1 min-h-0 ${
          variant === 'panel' ? 'overflow-y-auto pr-0.5' : ''
        } space-y-4`}
      >
        {/* Current step / complete state */}
        {plan && currentStep && !isComplete && (
          <section className="rounded-card bg-white border-l-[3px] border-coral shadow-card p-4">
            <p className="text-caption text-pencil font-mono uppercase tracking-wide mb-1">
              Now
            </p>
            <h3 className="text-h3 text-plum mb-1.5 leading-tight">
              {currentStep.title}
            </h3>
            <p className="text-bubble text-ink leading-relaxed whitespace-pre-line">
              {currentStep.body}
            </p>
            {showHint && currentStep.tip && (
              <div className="mt-3 rounded-card bg-sky/40 px-3 py-2 text-sm text-ink">
                <p className="font-bold text-plum mb-0.5">Tip ✨</p>
                <p>{currentStep.tip}</p>
              </div>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={markComplete}
                disabled={busy}
                className="btn-primary text-sm py-2 px-4 disabled:opacity-60"
              >
                {currentIdx + 1 >= totalSteps ? 'Finish ✓' : 'Mark Complete ✓'}
              </button>
              <button
                type="button"
                onClick={() => setShowHint((v) => !v)}
                disabled={!currentStep.tip}
                className="btn-secondary text-sm py-2 px-4 disabled:opacity-50"
              >
                {showHint ? 'Hide hint' : 'Need a hint?'}
              </button>
            </div>
          </section>
        )}

        {plan && isComplete && (
          <section className="rounded-card bg-mint/60 p-5 text-center">
            <p className="text-3xl mb-1" aria-hidden>
              ✨
            </p>
            <h3 className="text-h3 text-plum">Nice — all done!</h3>
            <p className="text-pencil text-sm mt-1">
              You finished {plan.title}. Tell CraftyAI how it turned out.
            </p>
          </section>
        )}

        {/* Steps list */}
        {plan && (
          <section>
            <h4 className="text-caption uppercase tracking-wide font-mono text-pencil mb-2 px-1">
              Steps
            </h4>
            <ol className="space-y-1.5">
              {plan.steps.map((s, idx) => {
                const done = idx < currentIdx || isComplete;
                const active = idx === currentIdx && !isComplete;
                return (
                  <li
                    key={idx}
                    className={`rounded-chip px-3 py-2 text-sm flex items-start gap-2 ${
                      active
                        ? 'bg-coral/10 border border-coral text-plum font-bold'
                        : done
                        ? 'bg-mint/50 text-plum'
                        : 'bg-pebble text-ink'
                    }`}
                  >
                    <span
                      className={`shrink-0 w-5 h-5 rounded-full grid place-items-center text-[11px] font-bold ${
                        done
                          ? 'bg-coral text-white'
                          : active
                          ? 'border-2 border-coral text-coral'
                          : 'bg-white text-pencil border border-pencil/30'
                      }`}
                      aria-hidden
                    >
                      {done ? '✓' : idx + 1}
                    </span>
                    <span className="leading-snug">{s.title}</span>
                  </li>
                );
              })}
            </ol>
          </section>
        )}

        {/* Supplies — collapsible */}
        <section>
          <button
            type="button"
            onClick={() => setSuppliesOpen((v) => !v)}
            className="w-full flex items-center justify-between px-1 py-1.5"
            aria-expanded={suppliesOpen}
          >
            <span className="text-caption uppercase tracking-wide font-mono text-pencil">
              Supplies
            </span>
            <span className="flex items-center gap-2 text-caption text-pencil">
              <span>
                {supplies.filter((s) => s.confirmed).length}/{supplies.length || 0}
              </span>
              <span aria-hidden className={`transition-transform ${suppliesOpen ? 'rotate-180' : ''}`}>
                ⌄
              </span>
            </span>
          </button>
          {suppliesOpen && <SuppliesChipWrap supplies={supplies} />}
        </section>
      </div>
    </div>
  );
}

function SuppliesChipWrap({ supplies }: { supplies: SupplyItem[] }) {
  if (supplies.length === 0) {
    return (
      <p className="text-pencil text-caption px-1 pt-1">
        Tell CraftyAI what you've got — supplies will show up here.
      </p>
    );
  }
  return (
    <div className="flex flex-wrap gap-2 px-1 pt-1">
      {supplies.map((s) => (
        <SupplyChip key={s.name} item={s} />
      ))}
    </div>
  );
}
