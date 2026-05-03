import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { ProjectCard } from '@/components/project/ProjectCard';
import { PillChip } from '@/components/ui/PillChip';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import type { Memory, Project } from '@/lib/types';

const TRENDING = [
  { label: 'Paper Flowers', emoji: '🌼' },
  { label: 'Tie-Dye Tote', emoji: '🎒' },
  { label: 'Washi Collage', emoji: '🎨' },
  { label: 'Friendship Bracelet', emoji: '🪢' },
  { label: 'Mini Comic Zine', emoji: '📓' },
];

function timeOfDayGreeting(): string {
  const h = new Date().getHours();
  if (h < 5) return 'Up late';
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

export function HomeScreen() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [projects, setProjects] = useState<Project[]>([]);
  const [memory, setMemory] = useState<Memory | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [p, m] = await Promise.all([api.listProjects(), api.memory()]);
        if (!cancelled) {
          setProjects(p.projects);
          setMemory(m.memory);
        }
      } catch {
        // ignore
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const inProgress = useMemo(
    () => projects.filter((p) => p.status === 'in-progress'),
    [projects],
  );

  const startNew = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const { project } = await api.createProject({});
      navigate(`/chat/${project.id}`);
    } finally {
      setBusy(false);
    }
  };

  const lastProject = memory?.lastProjectId
    ? projects.find((p) => p.id === memory.lastProjectId)
    : undefined;

  const greetingTitle = lastProject
    ? `Ready to make something?`
    : `Let's make something!`;
  const greetingSub = lastProject
    ? `Your last project is waiting — or start something totally new.`
    : `Tell me what you've got around and we'll figure it out together.`;

  return (
    <div className="max-w-5xl mx-auto px-5 pt-6 pb-10">
      <div className="mb-2 text-caption font-mono uppercase tracking-wide text-pencil">
        {timeOfDayGreeting()}, {user?.displayName ?? 'friend'} ✦
      </div>
      <h1 className="text-h1 text-plum">{greetingTitle}</h1>
      <p className="text-pencil mt-1 mb-6">{greetingSub}</p>

      {inProgress.length > 0 && (
        <section className="mb-8">
          <h2 className="text-h3 text-ink mb-3">Pick up where you left off</h2>
          <div className="flex gap-4 overflow-x-auto no-scrollbar -mx-5 px-5">
            {inProgress.map((p) => (
              <ProjectCard key={p.id} project={p} variant="rail" />
            ))}
          </div>
        </section>
      )}

      <Button fullWidth size="lg" onClick={startNew} disabled={busy} className="mb-8">
        {busy ? 'One sec…' : '✦  Start a New Project'}
      </Button>

      <section>
        <h2 className="text-h3 text-ink mb-3">Trending ideas</h2>
        <div className="flex flex-wrap gap-2">
          {TRENDING.map((t) => (
            <PillChip
              key={t.label}
              tone="lavender"
              onClick={async () => {
                if (busy) return;
                setBusy(true);
                try {
                  const { project } = await api.createProject({
                    title: t.label,
                    emoji: t.emoji,
                  });
                  navigate(`/chat/${project.id}?seed=${encodeURIComponent('I want to make a ' + t.label.toLowerCase())}`);
                } finally {
                  setBusy(false);
                }
              }}
            >
              <span aria-hidden>{t.emoji}</span> {t.label}
            </PillChip>
          ))}
        </div>
      </section>
    </div>
  );
}
