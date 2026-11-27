import { CapabilityCard } from './CapabilityCard.js';
import { useApiResource } from '../hooks/useApiResource.js';

type Team = { _id?: string; name: string; mascot?: string; members: string[] };
type TeamResponse = { teams: Team[] };

export default function Teams() {
  const { data, loading, error } = useApiResource<TeamResponse>('/api/teams');
  return (
    <CapabilityCard title="Teams" description="Manage teams and members.">
      {loading ? <p role="status">Loading teams...</p> : error ? <p role="alert">Unable to load teams: {error}</p> : !data?.teams.length ? <p>No teams yet.</p> : (
        <ul>{data.teams.map((team, index) => <li key={team._id ?? `${team.name}-${index}`}>{team.name}{team.mascot ? ` — ${team.mascot}` : ''}{team.members.length ? ` · ${team.members.length} members` : ''}</li>)}</ul>
      )}
    </CapabilityCard>
  );
}
