/** Something a person can fix, with the message to show them. */
export class Refused extends Error {}
export const need = (ok, message) => { if (!ok) throw new Refused(message); };
export const text = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
