import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ProjectPlanCard } from '@/components/project/ProjectPlanCard';
import { Button } from '@/components/ui/Button';
import { api } from '@/lib/api';
import type { Project } from '@/lib/types';

export function ProjectDetailScreen() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);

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

  if (loading) return <div className="p-8 text-pencil">Loading…</div>;
  if (!project) return null;

  return (
    <div className="max-w-3xl mx-auto px-5 py-6">
      <div className="flex items-center justify-between mb-4">
        <Link to="/projects" className="text-coral font-bold">‹ Back</Link>
        <Link to={`/chat/${project.id}`} className="text-plum font-semibold underline">
          Open chat
        </Link>
      </div>

      <h1 className="text-h1 text-plum mb-1 truncate">{project.title || 'Untitled project'}</h1>
      <p className="text-pencil mb-6 capitalize">
        {project.status === 'in-progress' ? 'In progress' : project.status}
      </p>

      {project.plan ? (
        <ProjectPlanCard project={project} plan={project.plan} showStart />
      ) : (
        <div className="card text-center py-10">
          <p className="text-pencil mb-4">No plan locked in yet.</p>
          <Link to={`/chat/${project.id}`} className="btn-primary inline-flex">
            Continue chat
          </Link>
        </div>
      )}

      {project.plan && (
        <div className="mt-6">
          <Link to={`/projects/${project.id}/steps`} className="btn-primary w-full">
            ✦ Start This Project
          </Link>
        </div>
      )}
      <div className="mt-3">
        <Button
          variant="secondary"
          fullWidth
          onClick={async () => {
            await api.patchProject(project.id, { status: 'finished' });
            navigate('/projects');
          }}
        >
          Mark Finished
        </Button>
      </div>
    </div>
  );
}
