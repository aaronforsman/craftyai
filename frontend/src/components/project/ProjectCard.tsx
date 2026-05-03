import type { Project } from '@/lib/types';
import { Link } from 'react-router-dom';

interface Props {
  project: Project;
  variant?: 'rail' | 'list';
}

const STATUS_TONE: Record<string, string> = {
  'in-progress': 'bg-coral/15 text-coral',
  finished: 'bg-mint text-plum',
  abandoned: 'bg-pebble text-pencil',
};

const EMOJI_FALLBACK = ['🧶', '🎨', '✂️', '🪡', '🧵', '🪺', '🌱', '🪞'];

function pickEmoji(p: Project): string {
  if (p.emoji) return p.emoji;
  const idx = p.id.charCodeAt(0) % EMOJI_FALLBACK.length;
  return EMOJI_FALLBACK[idx];
}

function progress(p: Project): number {
  if (!p.plan) return 0;
  const total = p.plan.steps.length;
  if (!total) return 0;
  return Math.min(100, Math.round((p.currentStepIndex / total) * 100));
}

export function ProjectCard({ project, variant = 'list' }: Props) {
  const pct = progress(project);
  const railSize = variant === 'rail' ? 'w-64 shrink-0' : 'w-full';
  return (
    <Link
      to={`/chat/${project.id}`}
      className={`block ${railSize}`}
      aria-label={`Open ${project.title}`}
    >
      <div className="card card-hover h-full flex flex-col">
        <div className="aspect-[4/3] rounded-card bg-gradient-to-br from-sunshine/40 to-coral/20 grid place-items-center text-6xl">
          <span aria-hidden>{pickEmoji(project)}</span>
        </div>
        <div className="pt-4">
          <h3 className="text-h3 text-ink truncate">{project.title || 'New project'}</h3>
          <div className="mt-2 flex items-center gap-2">
            <span
              className={`text-chip font-mono px-2.5 py-0.5 rounded-full ${STATUS_TONE[project.status] ?? STATUS_TONE['in-progress']}`}
            >
              {project.status === 'in-progress'
                ? `${pct}% done`
                : project.status === 'finished'
                ? 'Finished'
                : 'Paused'}
            </span>
          </div>
          {project.status === 'in-progress' && project.plan && (
            <div className="mt-3 h-1.5 rounded-full bg-pebble overflow-hidden">
              <div
                className="h-full bg-coral"
                style={{ width: `${pct}%` }}
                aria-hidden
              />
            </div>
          )}
        </div>
      </div>
    </Link>
  );
}
