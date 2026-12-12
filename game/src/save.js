// localStorage persistence: best run, unlocked achievements, settings.
// Everything degrades quietly when storage is unavailable (file:// in
// some browsers), the game itself never depends on it.

const KEY = 'veinrun-save-v1';

const DEFAULTS = {
  bestScore: 0,
  bestFloor: 0,
  bestTime: null,
  runs: 0,
  escapes: 0,
  achievements: [],
  difficulty: 'standard',
  muted: false,
};

export function loadSave() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULTS };
    return { ...DEFAULTS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULTS };
  }
}

export function storeSave(save) {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    // Storage full or blocked: play on without persisting.
  }
}

export function recordRun(save, run) {
  save.runs += 1;
  if (run.escaped) save.escapes += 1;
  if (run.score > save.bestScore) save.bestScore = run.score;
  if (run.floor > save.bestFloor) save.bestFloor = run.floor;
  if (run.escaped && (save.bestTime === null || run.time < save.bestTime)) {
    save.bestTime = run.time;
  }
  for (const id of run.achievements) {
    if (!save.achievements.includes(id)) save.achievements.push(id);
  }
  storeSave(save);
  return save;
}
