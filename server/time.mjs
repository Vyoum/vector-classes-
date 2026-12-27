// Times are stored in UTC and shown in whichever zone the reader needs.
export const ZONES = { Sydney: 'Australia/Sydney', Brisbane: 'Australia/Brisbane', India: 'Asia/Kolkata' };

export function show(iso, timeZone) {
  return new Intl.DateTimeFormat(timeZone === ZONES.India ? 'en-IN' : 'en-AU', {
    timeZone, weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short',
  }).format(new Date(iso));
}

const wall = (date, timeZone) => {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
  }).formatToParts(date).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
};

/** '2027-02-03T18:00' on a clock in the given zone, as a UTC ISO string. */
export function toUtc(local, timeZone) {
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(local)) throw new Error('Enter a date and time.');
  const guess = Date.parse(`${local}:00Z`);
  if (Number.isNaN(guess)) throw new Error('Enter a date and time.');
  // Two passes settle the offset on either side of a daylight-saving change.
  let t = guess;
  for (let i = 0; i < 2; i++) t += guess - Date.parse(`${wall(new Date(t), timeZone)}:00Z`);
  if (wall(new Date(t), timeZone) !== local) throw new Error('That time doesn’t exist: the clocks go forward then. Choose another.');
  return new Date(t).toISOString();
}

export const validZone = (tz) => {
  try { new Intl.DateTimeFormat('en-AU', { timeZone: tz }); return typeof tz === 'string' && tz.length > 0; } catch { return false; }
};
