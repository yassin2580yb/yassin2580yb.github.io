// Padel evaluation coverage. One list so the staff form, the coach view and the
// player's progress card all score the same things.
// Score scale is 1-5 (1 = needs work, 5 = strong).
export const EVAL_SCALE = 5;

export const EVAL_GROUPS = [
  {
    id: 'shots', label: 'Shots', hint: 'Every stroke he will use in a match',
    items: [
      ['forehand', 'Forehand'],
      ['backhand', 'Backhand'],
      ['volley_forehand', 'Forehand volley'],
      ['volley_backhand', 'Backhand volley'],
      ['serve', 'Serve'],
      ['rulo', 'Rulo (lob)'],
      ['bandeja', 'Bandeja'],
      ['vibora', 'Vibora'],
      ['smash', 'Smash'],
      ['wall', 'Off the wall (defence)'],
    ],
  },
  {
    id: 'play', label: 'How he plays', hint: 'Movement, choices and the partner',
    items: [
      ['positioning', 'Positioning and movement'],
      ['tactics', 'Tactics and shot choice'],
      ['communication', 'Communication with partner'],
    ],
  },
];

export const EVAL_ITEMS = EVAL_GROUPS.flatMap((g) => g.items.map(([k, l]) => ({ k, l, group: g.id })));
export const EVAL_LABEL = Object.fromEntries(EVAL_ITEMS.map((i) => [i.k, i.l]));

// Evaluations written before this list existed scored 0-10 under these keys.
export const EVAL_LEGACY = {
  technical: 'forehand', volley: 'volley_forehand', defense: 'wall', attack: 'smash',
  movement: 'positioning', positioning: 'positioning', tactical: 'tactics', tactics: 'tactics',
  forehand: 'forehand', backhand: 'backhand', serve: 'serve', bandeja: 'bandeja',
  vibora: 'vibora', smash: 'smash',
};

// Normalised 1-5 score for one item, from a stored skills object (new or legacy).
export function scoreOf(skills, key) {
  if (!skills) return 0;
  const v2 = Number(skills._v) === 2;
  let raw = skills[key];
  if (raw === undefined || raw === null || raw === '') {
    const legacyKey = Object.keys(EVAL_LEGACY).find((k) => EVAL_LEGACY[k] === key && typeof skills[k] === 'number');
    if (!legacyKey) return 0;
    raw = skills[legacyKey];
  }
  const n = Number(raw);
  if (!Number.isFinite(n)) return 0;
  if (v2) return Math.max(1, Math.min(EVAL_SCALE, Math.round(n)));
  return Math.max(1, Math.min(EVAL_SCALE, Math.round(n / 2) || 1));
}

// The scored items of one evaluation, in display order.
export function scoredItems(skills) {
  return EVAL_ITEMS.map((i) => ({ ...i, score: scoreOf(skills, i.k) })).filter((i) => i.score > 0);
}
