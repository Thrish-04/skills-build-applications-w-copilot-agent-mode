import { CapabilityCard } from './CapabilityCard.js';
import { useApiResource } from '../hooks/useApiResource.js';

type Activity = { _id?: string; type: string; minutes: number; points?: number };
type ActivityResponse = { activities: Activity[] };

export default function Activities() {
  const { data, loading, error } = useApiResource<ActivityResponse>('/api/activities');
  return (
    <CapabilityCard title="Activities" description="Track student activity minutes and points.">
      {loading ? <p role="status">Loading activities...</p> : error ? <p role="alert">Unable to load activities: {error}</p> : !data?.activities.length ? <p>No activities yet.</p> : (
        <ul>{data.activities.map((activity, index) => <li key={activity._id ?? `${activity.type}-${index}`}>{activity.type} — {activity.minutes} minutes{activity.points === undefined ? '' : ` · ${activity.points} points`}</li>)}</ul>
      )}
    </CapabilityCard>
  );
}
