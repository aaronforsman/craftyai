import { useEffect, useMemo, useState } from 'react';
import { ProjectCard } from '@/components/project/ProjectCard';
import { PillChip } from '@/components/ui/PillChip';
import { api } from '@/lib/api';
import type { Project } from '@/lib/types';

type Filter = 'all' | 'in-progress' | 'finished';

const FILTERS: Array<{ id: Filter; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'in-progress', label: 'In Progress' },
  { id: 'finished', label: 'Finished' },
];

export function MyProjectsScreen() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [filter, setFilter] = useState<Filter>('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { projects: list } = await api.listProjects();
        if (!cancelled) setProjects(list);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = useMemo(() => {
    if (filter === 'all') return projects;
    return projects.filter((p) => p.status === filter);
  }, [projects, filter]);

  return (
    <div className="max-w-5xl mx-auto px-5 py-6">
      <h1 className="text-h1 text-plum">My Projects</h1>
      <p className="text-pencil mb-5">Pick up where you left off, or start fresh.</p>

      <div className="flex gap-2 mb-5">
        {FILTERS.map((f) => (
          <PillChip key={f.id} active={filter === f.id} tone="pebble" onClick={() => setFilter(f.id)}>
            {f.label}
          </PillChip>
        ))}
      </div>

      {loading ? (
        <p className="text-pencil">Loading…</p>
      ) : filtered.length === 0 ? (
        <div className="card text-center py-10">
          <p className="text-pencil">
            {filter === 'finished'
              ? "Nothing finished yet — go finish that thing you started."
              : filter === 'in-progress'
              ? "Nothing in progress. Start a new project from Home!"
              : "No projects yet. Head Home to start one!"}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {filtered.map((p) => (
            <ProjectCard key={p.id} project={p} />
          ))}
        </div>
      )}
    </div>
  );
}
