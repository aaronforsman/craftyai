import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { api } from '@/lib/api';
import type { Project } from '@/lib/types';

export function StepByStepScreen() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [showHint, setShowHint] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!id) return;
      try {
        const { project: p } = await api.getProject(id);
        if (!cancelled) setProject(p);
      } catch {
        if (!cancelled) navigate('/projects');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, navigate]);

  const steps = project?.plan?.steps ?? [];
  const currentIdx = useMemo(() => {
    if (!project) return 0;
    return Math.min(project.currentStepIndex, Math.max(0, steps.length - 1));
  }, [project, steps.length]);
  const currentStep = steps[currentIdx];
  const total = steps.length;

  if (loading) return <div className="p-8 text-pencil">Loading…</div>;
  if (!project || !project.plan) {
    return (
      <div className="max-w-3xl mx-auto px-5 py-8">
        <Link to="/projects" className="text-coral font-bold">‹ Back</Link>
        <p className="mt-6 text-pencil">No plan yet — head back to chat to make one!</p>
      </div>
    );
  }

  const markComplete = async () => {
    const next = currentIdx + 1;
    const updated = await api.patchProject(project.id, {
      currentStepIndex: next,
      ...(next >= total ? { status: 'finished', currentState: 'COMPLETE' } : {}),
    });
    setProject(updated.project);
    setShowHint(false);
  };

  return (
    <div className="max-w-5xl mx-auto px-5 py-5">
      <div className="flex items-center justify-between mb-4">
        <Link to={`/chat/${project.id}`} className="text-coral font-bold flex items-center gap-1">
          ‹ Chat
        </Link>
        <h1 className="font-display font-extrabold text-plum truncate max-w-[60%] text-center">
          <span aria-hidden className="mr-1">{project.emoji ?? '🎨'}</span>
          {project.plan.title}
        </h1>
        <Link
          to={`/chat/${project.id}`}
          className="w-10 h-10 rounded-full bg-sunshine grid place-items-center text-plum font-bold"
          aria-label="Get help"
          title="Get help"
        >
          🆘
        </Link>
      </div>

      {/* Progress dots */}
      <ol className="flex items-center gap-2 mb-6 overflow-x-auto no-scrollbar">
        {steps.map((s, idx) => {
          const done = idx < currentIdx;
          const active = idx === currentIdx;
          return (
            <li key={idx} className="flex items-center gap-2 shrink-0">
              <div
                className={`w-9 h-9 rounded-full grid place-items-center font-bold text-sm border-2 ${
                  done
                    ? 'bg-coral border-coral text-white'
                    : active
                    ? 'bg-coral/15 border-coral text-coral'
                    : 'bg-white border-pebble text-pencil'
                }`}
                aria-label={s.title}
              >
                {done ? '✓' : idx + 1}
              </div>
              {idx < steps.length - 1 && (
                <div
                  className={`w-8 h-px md:w-12 ${done ? 'bg-coral' : 'bg-pebble'}`}
                  aria-hidden
                />
              )}
            </li>
          );
        })}
        <li className="ml-auto text-caption text-pencil shrink-0">
          Step {Math.min(currentIdx + 1, total)} of {total}
        </li>
      </ol>

      <div className="grid md:grid-cols-[1fr_300px] gap-5">
        <article className="card border-l-[3px] border-coral">
          <h2 className="text-h2 text-plum mb-1">
            Step {currentIdx + 1} — {currentStep.title}
          </h2>
          <span className="inline-block text-chip font-mono bg-mint text-plum rounded-full px-2.5 py-0.5 mb-4">
            {currentIdx === 0 ? 'Preparation' : currentIdx === total - 1 ? 'Final' : 'In progress'}
          </span>
          <p className="text-ink leading-relaxed mb-5 whitespace-pre-line">{currentStep.body}</p>
          {showHint && currentStep.tip && (
            <div className="rounded-card bg-sky/40 px-4 py-3 mb-4 text-ink">
              <p className="font-bold text-plum mb-1">Tip ✨</p>
              <p className="text-sm">{currentStep.tip}</p>
            </div>
          )}
          <div className="flex flex-wrap gap-3">
            <Button onClick={markComplete}>
              {currentIdx + 1 >= total ? 'Finish project ✓' : 'Mark Complete ✓'}
            </Button>
            <Button variant="secondary" onClick={() => setShowHint((v) => !v)} disabled={!currentStep.tip}>
              {showHint ? 'Hide hint' : 'Need a hint?'}
            </Button>
          </div>
        </article>

        <aside className="hidden md:block">
          <h3 className="text-caption uppercase tracking-wide font-mono text-pencil mb-2">Steps</h3>
          <ol className="space-y-2 mb-4">
            {steps.map((s, idx) => (
              <li
                key={idx}
                className={`rounded-card px-4 py-3 ${
                  idx === currentIdx
                    ? 'bg-coral/15 border border-coral text-plum font-bold'
                    : idx < currentIdx
                    ? 'bg-mint/40 text-plum'
                    : 'bg-pebble text-ink'
                }`}
              >
                {idx + 1}. {s.title}
              </li>
            ))}
          </ol>
          <Link to={`/chat/${project.id}`} className="quick-reply w-full justify-center">
            Ask AI for Help 💬
          </Link>
        </aside>
      </div>
    </div>
  );
}
