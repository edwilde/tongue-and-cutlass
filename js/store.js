const KEY = 'tongue-and-cutlass';
const fresh = { log: {}, sound: true, level: 'sailor', cleared: [] };
export const save = { ...fresh };

try {
  Object.assign(save, JSON.parse(localStorage.getItem(KEY) ?? '{}'));
} catch {
  Object.assign(save, fresh);
}

/** Write progress to this browser, if it allows storage. */
export function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    // Private windows can refuse storage. The game still plays.
  }
}

/** Count the pirates on a roster whose ladder has been finished. */
export const clearedCount = (roster) => roster.filter((p) => save.cleared.includes(p.id)).length;

/** Note an insult in the logbook, with the comeback that beat it when there was one. */
export function logInsult(pirateId, subject, comeback = null) {
  const key = `${pirateId}:${subject}`;
  save.log[key] = comeback ?? save.log[key] ?? '';
  persist();
}
