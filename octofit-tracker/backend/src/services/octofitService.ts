import { Activity, Team, User, Workout } from '../models/index.js';

function badRequest(message: string) {
  return Object.assign(new Error(message), { status: 400 });
}

function notFound(message: string) {
  return Object.assign(new Error(message), { status: 404 });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isObjectId(value: unknown): value is string {
  return typeof value === 'string' && /^[a-f\d]{24}$/i.test(value);
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!isRecord(input)) throw badRequest('Activity details are required');
  const { userId, teamId, type, minutes } = input;
  if (!isObjectId(userId) || !isObjectId(teamId)) throw badRequest('Valid userId and teamId are required');
  if (typeof type !== 'string' || type.trim().length === 0) throw badRequest('Activity type is required');
  if (typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes <= 0) {
    throw badRequest('Activity minutes must be a positive number');
  }

  const [user, team] = await Promise.all([User.findById(userId), Team.findById(teamId)]);
  if (!user || !team) throw notFound('The specified user or team does not exist');

  const activity = new Activity({
    user: user._id,
    team: team._id,
    type: type.trim(),
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
  await activity.save();
  return activity;
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!isRecord(input)) throw badRequest('Team details are required');
  const { name, mascot } = input;
  const members = input.members ?? [];
  if (typeof name !== 'string' || name.trim().length === 0) throw badRequest('Team name is required');
  if (typeof mascot !== 'string' || mascot.trim().length === 0) throw badRequest('Team mascot is required');
  if (!Array.isArray(members) || !members.every(isObjectId)) {
    throw badRequest('Team members must be an array of valid user IDs');
  }

  if (members.length > 0) {
    const memberCount = await User.countDocuments({ _id: { $in: members } });
    if (memberCount !== new Set(members).size) throw notFound('One or more team members do not exist');
  }

  const team = new Team({ name: name.trim(), mascot: mascot.trim(), members });
  await team.save();
  return team;
}

export async function getLeaderboard() {
  const [teams, pointTotals] = await Promise.all([
    Team.find().lean(),
    Activity.aggregate([{ $group: { _id: '$team', totalPoints: { $sum: '$points' } } }]),
  ]);
  const totalsByTeam = new Map(pointTotals.map(({ _id, totalPoints }) => [_id.toString(), totalPoints]));
  return teams
    .map((team) => ({ teamName: team.name, totalPoints: totalsByTeam.get(team._id.toString()) ?? 0 }))
    .sort((left, right) => right.totalPoints - left.totalPoints || left.teamName.localeCompare(right.teamName))
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

function focusFromActivity(type: string) {
  const normalized = type.toLowerCase();
  if (normalized.includes('strength')) return 'strength';
  if (['run', 'running', 'cycle', 'cycling', 'walk', 'walking', 'cardio', 'endurance'].some((term) => normalized.includes(term))) {
    return 'endurance';
  }
  return normalized;
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail });
  if (!user) throw notFound('No user was found for that email address');

  const recentActivity = await Activity.findOne({ user: user._id }).sort({ occurredAt: -1 }).lean();
  const goal = user.fitnessGoal.trim().toLowerCase();
  const preferredFocus = goal || (recentActivity ? focusFromActivity(recentActivity.type) : '');
  let workouts = preferredFocus ? await Workout.find({ focus: preferredFocus }).lean() : [];
  const activityFocus = recentActivity ? focusFromActivity(recentActivity.type) : '';
  if (workouts.length === 0 && activityFocus && activityFocus !== preferredFocus) {
    workouts = await Workout.find({ focus: activityFocus }).lean();
  }
  if (workouts.length === 0) workouts = await Workout.find().lean();

  const reason = `Recommended for your ${user.fitnessGoal} goal${recentActivity ? ` and recent ${recentActivity.type} activity` : ''}.`;
  return workouts.map((workout) => ({ ...workout, reason }));
}

export { User };
