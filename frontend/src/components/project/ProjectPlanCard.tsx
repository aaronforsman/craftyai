import { Link } from 'react-router-dom';
import type { Project, ProjectPlan } from '@/lib/types';

interface Props {
  project: Project;
  plan: ProjectPlan;
  /** When true, shows the "Start This Project" CTA. */
  showStart?: boolean;
  onStart?: () => void;
}

const DIFFICULTY_TONE: Record<ProjectPlan['difficulty'], string> = {
  beginner: 'bg-mint text-plum',
  intermediate: 'bg-sunshine text-plum',
  advanced: 'bg-lavender text-plum',
};

export function ProjectPlanCard({ project, plan, showStart, onStart }: Props) {
  return (
    <article className="rounded-card bg-pebble shadow-card overflow-hidden">
      <header className="bg-plum text-white px-5 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2 font-display text-h3 text-white">
          <span aria-hidden>{project.emoji ?? '🎨'}</span>
          <span className="truncate">{plan.title}</span>
        </div>
      </header>
      <div className="px-5 py-4 flex flex-wrap gap-3 items-center text-caption text-pencil border-b border-pencil/10">
        <span className="inline-flex items-center gap-1">
          ⏱ ~{plan.estimatedMinutes} min
        </span>
        <span
          className={`pill capitalize ${DIFFICULTY_TONE[plan.difficulty]}`}
        >
          {plan.difficulty}
        </span>
        {plan.tags.slice(0, 3).map((t) => (
          <span key={t} className="pill bg-coral/15 text-coral">
            {t}
          </span>
        ))}
      </div>
      <section className="px-5 py-4">
        <h4 className="font-display text-h3 text-ink mb-2">What you'll need ✂️</h4>
        <div className="flex flex-wrap gap-2">
          {plan.supplies.map((s) => (
            <span key={s} className="pill bg-lavender/60 text-plum">
              {s}
            </span>
          ))}
        </div>
      </section>
      <section className="px-5 pb-4">
        <h4 className="font-display text-h3 text-ink mb-2">Steps</h4>
        <ol className="space-y-2.5">
          {plan.steps.map((step, idx) => (
            <li key={idx} className="flex gap-3">
              <span className="w-7 h-7 rounded-full bg-coral text-white grid place-items-center font-bold text-sm shrink-0">
                {idx + 1}
              </span>
              <div>
                <p className="font-bold text-ink">{step.title}</p>
                <p className="text-caption text-pencil">{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
      {showStart && (
        <div className="px-5 pb-5">
          {onStart ? (
            <button type="button" className="btn-primary w-full" onClick={onStart}>
              ✦ Start This Project
            </button>
          ) : (
            <Link to={`/projects/${project.id}/steps`} className="btn-primary w-full">
              ✦ Start This Project
            </Link>
          )}
        </div>
      )}
    </article>
  );
}
