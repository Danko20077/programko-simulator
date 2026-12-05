// These rules run both in the browser and when the Worker replays a finished lesson.
const students = ['Tereza Bílková', 'Matěj Doležal', 'Ema Horská', 'Jonáš Král',
  'Nela Tichá', 'Vojtěch Zelený', 'Klára Veselá', 'David Marek', 'Adam Sláma'];
export const notes = [
  ['Celá čísla', '7 / 2', 'Výsledek je 3.'],
  ['Proměnná', 'int x = 5;', 'V x je číslo 5.'],
  ['Přiřazení', 'x = 8;', 'Teď je v x osmička.'],
  ['Výpis', 'printf("Ahoj");', 'Na obrazovce: Ahoj'],
  ['Vstup', 'c = getchar();', 'Přečti jeden znak.'],
  ['Začátek', 'int main(void)', 'Tady program začíná.'],
  ['Konec', 'return 0;', 'Program skončil.'],
  ['Postup', '1. Načti číslo.', '2. Přičti jedničku.'],
  ['Obsah', 'S = a * b;', 'Vynásob obě strany.']
];

// java.util.Random, so an Android and a browser lesson can be compared from the same seed.
function javaRandom(seed) {
  const multiplier = 0x5deece66dn;
  const mask = (1n << 48n) - 1n;
  let state = (BigInt(seed) ^ multiplier) & mask;
  return bound => {
    let bits, value;
    do {
      state = (state * multiplier + 11n) & mask;
      bits = Number(state >> 17n);
      if ((bound & (bound - 1)) === 0) return Math.floor(bits * bound / 0x80000000);
      value = bits % bound;
    } while (bits - value + bound - 1 >= 0x80000000);
    return value;
  };
}

function validOptions(opts) {
  return opts && Number.isInteger(opts.seed) && opts.seed >= 0 && opts.seed <= 0xffffffff &&
    Number.isInteger(opts.tier) && opts.tier >= 0 && opts.tier <= 2 &&
    Number.isInteger(opts.hero) && opts.hero >= 0 && opts.hero <= 3;
}

export const input = Object.freeze({ take: 0, open: 1, back: 2, prev: 3, next: 4, present: 10, absent: 20 });
export const registerPageSize = 5;

export function newAttendance(opts) {
  const pick = javaRandom(opts.seed);
  const count = opts.practice ? 2 : 4 + 2 * opts.tier;
  const missing = opts.practice || pick(3) === 0;
  const names = students.slice(0, count + Number(missing));
  if (!opts.practice && pick(4) === 0) names[1 + pick(names.length - 1)] = 'Tereza Nováková';
  const absent = missing ? pick(names.length) : -1;
  const order = names.map((_, i) => i).filter(i => i !== absent);
  for (let i = order.length - 1; i > 0; i--) {
    const j = pick(i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  return { names, order, roster: order.map(i => names[i]), absent, page: 0, completed: 0,
    stage: 'pile', mistakes: 0, marked: new Set(), wrong: -1 };
}

export function attendanceInput(s, action) {
  if (s.stage === 'pile' && action === input.take) s.stage = 'holding';
  else if (s.stage === 'holding' && action === input.open) s.stage = 'register';
  else if (s.stage === 'register' && action === input.back) s.stage = 'holding';
  else if (s.stage === 'register' || s.stage === 'absence') {
    if (action === input.prev || action === input.next) {
      const next = s.page + (action === input.prev ? -1 : 1);
      if (next < 0 || next * registerPageSize >= s.names.length) return false;
      s.page = next;
      return true;
    }
    if (!Number.isInteger(action) || action < input.present) return false;
    const absence = action >= input.absent;
    const row = action - (absence ? input.absent : input.present);
    if (row >= s.names.length || Math.floor(row / registerPageSize) !== s.page) return false;
    if (s.stage === 'register' && s.marked.has(row) || s.stage === 'absence' && !absence) return false;
    if (s.stage === 'absence' && row === s.absent) s.stage = 'done';
    else if (s.stage === 'register' && !absence && row === s.order[s.completed]) {
      s.marked.add(row);
      s.completed++;
      s.stage = s.completed < s.order.length ? 'pile' : s.absent < 0 ? 'done' : 'absence';
    } else {
      s.wrong = row;
      s.mistakes++;
      return true;
    }
  } else return false;
  s.wrong = -1;
  return true;
}

export function validateAttendance(opts, actions) {
  if (!validOptions(opts) || !Array.isArray(actions)) return null;
  const s = newAttendance(opts);
  for (const action of actions) if (!attendanceInput(s, action)) return null;
  return s.stage === 'done' ? { mistakes: s.mistakes, roster: s.roster } : null;
}

export function newGrading(opts) {
  const count = opts.practice ? 2 : 4 + 2 * opts.tier;
  const names = opts.roster ? [...opts.roster] : students.slice(0, count);
  const pick = javaRandom(opts.seed);
  const missing = names.map((_, i) => {
    if (opts.practice) return i === 0 ? -1 : 1;
    return pick(100) < (opts.hero === 3 ? 35 : 25) ? pick(notes.length) : -1;
  });
  return { names, missing, marks: [], pageCount: opts.practice ? 2 : notes.length, mistakes: 0 };
}

export function gradeInput(s, sign) {
  if ((sign !== 1 && sign !== -1) || s.marks.length >= s.names.length) return false;
  if ((s.missing[s.marks.length] < 0) !== (sign > 0)) s.mistakes++;
  s.marks.push(sign);
  return true;
}

export function validateGrading(opts, actions) {
  if (!validOptions(opts) || !Array.isArray(actions)) return null;
  const count = opts.practice ? 2 : 4 + 2 * opts.tier;
  if (actions.length !== count) return null;
  if (opts.roster != null && (!Array.isArray(opts.roster) || opts.roster.length !== count ||
    new Set(opts.roster).size !== count ||
    !opts.roster.every(name => students.includes(name) || name === 'Tereza Nováková'))) return null;
  const s = newGrading(opts);
  for (const sign of actions) if (!gradeInput(s, sign)) return null;
  return { mistakes: s.mistakes, roster: s.names };
}
