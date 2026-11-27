import { CapabilityCard } from './CapabilityCard.js';
import { useApiResource } from '../hooks/useApiResource.js';

type Workout = { _id?: string; title: string; focus?: string; minutes?: number; difficulty?: string; reason?: string };
type WorkoutResponse = { suggestions: Workout[] };

export default function Workouts() {
  const path = `/api/workouts/suggestions/${encodeURIComponent('mona@example.com')}`;
  const { data, loading, error } = useApiResource<WorkoutResponse>(path);
  return (
    <CapabilityCard title="Workout suggestions" description="Recommend workouts from activity patterns.">
      {loading ? <p role="status">Loading workout suggestions...</p> : error ? <p role="alert">Unable to load workout suggestions: {error}</p> : !data?.suggestions.length ? <p>No workout suggestions yet.</p> : (
        <ul>{data.suggestions.map((workout, index) => <li key={workout._id ?? `${workout.title}-${index}`}><strong>{workout.title}</strong>{workout.focus ? ` — ${workout.focus}` : ''}{workout.minutes === undefined ? '' : ` · ${workout.minutes} minutes`}{workout.difficulty ? ` · ${workout.difficulty}` : ''}{workout.reason ? <p>{workout.reason}</p> : null}</li>)}</ul>
      )}
    </CapabilityCard>
  );
}
