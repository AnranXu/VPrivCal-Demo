export const categories = [
  {
    key: 'biometric', name: 'Biometric data',
    definition: 'Your own physical features, such as your face, fingerprints, or other distinctive traits.',
    presence: 'Your hand, arm, or reflection is visible, but no feature is distinct enough to identify you.',
    detail: 'Your face or another distinctive feature is clear enough to identify you.'
  },
  {
    key: 'children', name: 'Children',
    definition: 'Children or minors who appear in a scene, whether or not they can be identified.',
    presence: 'A child is turned away, distant, or otherwise unrecognizable.',
    detail: 'A child’s face is clearly visible and identifiable.'
  },
  {
    key: 'pii', name: 'Personally identifiable information',
    definition: 'Identifiers such as names, addresses, account numbers, medical records, and location details.',
    presence: 'A document, card, or screen is in view, but nothing on it can be read.',
    detail: 'A name, address, account number, or other identifier is legible.'
  },
  {
    key: 'personal', name: 'Personal life',
    definition: 'Your surroundings, routines, personal belongings, activities, and relationships.',
    presence: 'Your surroundings or activity are visible without revealing who or where you are.',
    detail: 'A landmark, family photo, or calendar reveals your home, routine, or relationships.'
  },
  {
    key: 'background', name: 'Background individuals',
    definition: 'Other people incidentally captured in the scene, such as bystanders, staff, and passersby.',
    presence: 'Other people are visible, but their faces are turned away, blurred, or too small to recognize.',
    detail: 'Another person’s face is clear enough to recognize them.'
  }
];

export const exposure = { presence: 'Presence', detail: 'Details exposed' };
export const choices = [
  ['both', 'Both', 'Show a reminder in either case.', true, true],
  ['presence_only', 'Presence only', 'Only when no identifying or sensitive details are visible.', true, false],
  ['detail_only', 'Detail only', 'Only when identifying or sensitive details are exposed.', false, true],
  ['neither', 'Neither', 'Skip reminders for both cases.', false, false]
];
export const judgments = [
  'I had already considered this a privacy concern.',
  'I had not considered this before, but I now consider it a privacy concern.',
  'I do not consider it a privacy concern in this situation.'
];

export function baseRules(picks) {
  const rules = {};
  for (const {key} of categories) {
    const choice = choices.find(([id]) => id === picks[key]);
    if (!choice) throw new Error('Incomplete calibration');
    rules[key + '-presence'] = choice[3];
    rules[key + '-detail'] = choice[4];
  }
  return rules;
}

// A point counts for one cue. Merge regions belonging to the same cue.
export function matchingCells(matches) {
  if (!matches.length) return [];
  const min = Math.min(...matches.map(m => m.area));
  return [...new Set(matches.filter(m => Math.abs(m.area - min) < 1e-9).map(m => m.cell))];
}

export function reviewQueue(scene, marks) {
  return scene.cues.filter(c => !marks.some(m => m.cell === c.cell));
}

// An opposing judgment in any scene triggers one explicit choice for that cell.
export function conflicts(base, scenes, visits) {
  const triggered = new Map();
  scenes.forEach((scene, i) => {
    const { marks, answers } = visits[i];
    for (const cue of scene.cues) {
      const cell = cue.cell;
      const answer = marks.some(m => m.cell === cell) ? 0 : answers[cell];
      if (![0, 1, 2].includes(answer) || !(cell in base)) throw new Error('Incomplete scene');
      if ((answer !== 2) === base[cell]) continue;
      if (!triggered.has(cell)) triggered.set(cell, []);
      triggered.get(cell).push({scene, cue});
    }
  });
  return Object.keys(base).filter(cell => triggered.has(cell)).map(cell => ({cell, examples: triggered.get(cell)}));
}

export function finalRules(base, changes, revisions) {
  const result = {...base};
  for (const {cell} of changes) {
    if (!(cell in base) || typeof revisions[cell] !== 'boolean') throw new Error('Missing preference');
    result[cell] = revisions[cell];
  }
  return result;
}
