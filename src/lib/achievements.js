// Achievement definitions for the citizen dashboard.
// Thresholds are based on the number of problems a citizen has raised.
export const ACHIEVEMENTS = [
  { id: 'first', threshold: 1, title: 'First Voice', desc: 'You filed your first grievance.' },
  { id: 'rising', threshold: 3, title: 'Rising Voice', desc: 'Three issues reported and counted.' },
  { id: 'persistent', threshold: 5, title: 'Persistent Citizen', desc: 'Five issues reported and counted.' },
  { id: 'champion', threshold: 8, title: 'Community Champion', desc: 'Eight issues reported — neighbours notice.' },
  {
    id: 'advocate',
    threshold: 10,
    title: 'Government Adopted Your Idea',
    desc: 'Ten problems raised — your voice reached policy makers.',
  },
  { id: 'shaper', threshold: 15, title: 'Policy Shaper', desc: 'Fifteen issues raised and tracked.' },
  { id: 'guardian', threshold: 25, title: 'Guardian of Welfare', desc: 'Twenty-five issues — a tireless advocate.' },
  { id: 'peoples', threshold: 50, title: "People's Advocate", desc: 'Fifty issues raised. Exceptional civic service.' },
]

export function achievementsFor(count) {
  const n = Number(count) || 0
  return ACHIEVEMENTS.map((a) => ({ ...a, unlocked: n >= a.threshold }))
}
