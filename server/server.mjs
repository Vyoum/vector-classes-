// Serves the website, takes form entries, and runs the coordinator's desk.
//   DESK_KEY        the desk's password, 16 characters or more. Without it the desk stays shut.
//   QUEUE_DB        where to keep the data (default data/queue.db)
//   PORT            default 4173
//   ALLOWED_ORIGIN  only if the website lives on another address, e.g. https://example.com
//   TRUST_PROXY     set to 1 behind a host that sets X-Forwarded-For and X-Forwarded-Proto
//   RETENTION_DAYS  delete enquiries that never became lessons, and applications not taken further, after this many days
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { dirname, extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import facts from '../site.facts.mjs';
import * as desk from './desk.mjs';
import { readParams, teacherLogin } from './calendar.mjs';
import { Classroom, databaseStore } from './classroom.mjs';
import { Portal, again, studentLogin } from './portal.mjs';
import { Queue, Refused } from './queue.mjs';
import { toUtc, validZone } from './time.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.xml': 'text/xml', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' };
const hash = (s) => createHash('sha256').update(String(s)).digest();

export function makeServer({ queue, dist = join(root, 'dist'), deskKey = '', allowedOrigin = '', trustProxy = false, retentionDays = 0, tutors = facts.tutors }) {
  if (deskKey && deskKey.length < 16) throw new Error('DESK_KEY must be at least 16 characters.');
  const sessions = new Map(); // token -> { until, area, who: a tutor's id or a student's }
  const portal = new Portal(new Classroom(databaseStore(queue.db), queue, () => queue.now()), queue, tutors, () => queue.now());
  const newKey = () => randomBytes(16).toString('hex').match(/.{8}/g).join('-');
  const signOut = (area, who) => { for (const [t, s] of sessions) if (s.area === area && s.who === who) sessions.delete(t); };
  const hits = new Map(); // "what ip" -> times

  const limited = (what, ip, max, minutes) => {
    const key = `${what} ${ip}`;
    const since = Date.now() - minutes * 6e4;
    const list = (hits.get(key) ?? []).filter((t) => t > since);
    if (hits.size > 5000) for (const [k, v] of hits) if (v.at(-1) < Date.now() - 36e5) hits.delete(k);
    if (list.length >= max) return true;
    hits.set(key, [...list, Date.now()]);
    return false;
  };
  const body = (req, max) => new Promise((resolve, reject) => {
    let size = 0;
    const parts = [];
    req.on('data', (c) => { size += c.length; if (size > max) { reject(new Refused('That’s too much text.')); req.destroy(); } else parts.push(c); });
    req.on('end', () => resolve(Buffer.concat(parts).toString('utf8')));
    req.on('error', reject);
  });

  return createServer(async (req, res) => {
    const url = new URL(req.url, 'http://local');
    const path = url.pathname;
    const ip = (trustProxy && req.headers['x-forwarded-for']?.split(',').at(-1).trim()) || req.socket.remoteAddress;
    const https = trustProxy && req.headers['x-forwarded-proto'] === 'https';
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-Frame-Options', 'DENY');
    const json = (code, data) => { res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }).end(JSON.stringify(data)); };
    const html = (code, text) => { res.writeHead(code, { 'Content-Type': types['.html'], 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', 'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'none'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'" }).end(text); };
    const go = (to) => res.writeHead(303, { Location: to, 'Cache-Control': 'no-store' }).end();

    try {
      if (path.startsWith('/api/')) {
        if (allowedOrigin) {
          res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
          res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
          res.setHeader('Vary', 'Origin');
          if (req.method === 'OPTIONS') return res.writeHead(204).end();
        }
        if (path === '/api/slots' && req.method === 'GET') return json(200, queue.openSlots(null).map((s) => ({ tutor: s.tutor, starts: s.starts, minutes: s.minutes })));
        if (['/api/requests', '/api/partners'].includes(path) && req.method === 'POST') {
          const partner = path === '/api/partners';
          if (!req.headers['content-type']?.startsWith('application/json')) return json(415, { error: 'Send JSON.' });
          if (limited(partner ? 'partner' : 'request', ip, partner ? 3 : 6, 10)) return json(429, { error: 'Too many requests. Try again in a few minutes.' });
          let data;
          try { data = JSON.parse(await body(req, 10_000)); } catch (e) { if (e instanceof Refused) throw e; return json(400, { error: 'That entry couldn’t be read.' }); }
          if (data?.website) return json(201, { ok: true }); // a hidden box only bots fill in: say yes, keep nothing
          if (partner) queue.addPartner(data); else queue.addRequest(data);
          return json(201, { ok: true });
        }
        return json(404, { error: 'Not found.' });
      }

      const area = ['desk', 'teacher', 'student'].find((a) => path === `/${a}` || path.startsWith(`/${a}/`));
      if (area) {
        const teacher = area === 'teacher';
        const login = { desk: desk.login, teacher: teacherLogin, student: studentLogin }[area];
        if (!deskKey && area === 'desk') return html(503, desk.page('The desk is off', '<p>Set DESK_KEY and restart the server to use it.</p>', { open: false }));
        const token = req.headers.cookie?.match(new RegExp(`(?:^|; )${area}=([a-f0-9]{64})`))?.[1];
        const session = token && sessions.get(token);
        const live = session?.area === area && session.until > Date.now();
        const me = !live || area === 'desk' ? null : teacher ? tutors.find((t) => t.id === session.who) : queue.student(session.who);
        const inside = live && (area === 'desk' || me);
        const cookie = (v, age) => `${area}=${v}; Path=/${area}; HttpOnly; SameSite=Strict; Max-Age=${age}${https ? '; Secure' : ''}`;
        let form = null;
        if (req.method === 'POST') {
          const origin = req.headers.origin;
          if (!origin || new URL(origin).host !== req.headers.host) return html(403, login('That form came from another site.'));
          form = new URLSearchParams(await body(req, 60_000));
        } else if (req.method !== 'GET') return html(405, login());

        if (path === `/${area}/login` && form) {
          if (limited('login', ip, 8, 15)) return html(429, login('Too many tries. Wait 15 minutes.'));
          const key = form.get('key') ?? '';
          const secret = hash(key).toString('hex');
          const who = teacher ? queue.teacherWith(secret)?.id : area === 'student' ? queue.studentWith(secret)?.id : timingSafeEqual(hash(key), hash(deskKey)) && 'desk';
          if (!who) return html(401, login('That key isn’t right.'));
          const fresh = randomBytes(32).toString('hex');
          for (const [t, s] of sessions) if (s.until < Date.now()) sessions.delete(t);
          sessions.set(fresh, { until: Date.now() + 8 * 36e5, area, who });
          res.setHeader('Set-Cookie', cookie(fresh, 8 * 3600));
          return go(`/${area}`);
        }
        if (!inside) return html(401, login());
        if (path === `/${area}/logout` && form) { sessions.delete(token); res.setHeader('Set-Cookie', cookie('', 0)); return go(`/${area}`); }
        if (area !== 'desk') return portalPage(area, me, path.split('/').slice(2).filter(Boolean), form, url, html, go);
        if (path === '/desk/calendar' || path.startsWith('/desk/calendar/')) return deskCalendar(path.split('/')[3], form, url, html, go);
        return deskPage(path, form, url, html, go);
      }

      if (req.method !== 'GET' && req.method !== 'HEAD') return json(405, { error: 'Not allowed.' });
      const file = join(dist, normalize(decodeURIComponent(path.endsWith('/') ? `${path}index.html` : path)));
      const send = async (f, code) => { const data = await readFile(f); res.writeHead(code, { 'Content-Type': types[extname(f)] ?? 'application/octet-stream' }).end(req.method === 'HEAD' ? undefined : data); };
      if (!file.startsWith(dist + sep)) return await send(join(dist, '404.html'), 404);
      try { await send(file, 200); } catch { await send(join(dist, '404.html'), 404); }
    } catch (e) {
      if (res.headersSent) return res.end();
      if (e instanceof Refused) return json(400, { error: e.message });
      if (e instanceof URIError || e.code === 'ERR_INVALID_URL') return json(400, { error: 'Bad address.' });
      console.error(e.message); // never the entry itself
      return json(500, { error: 'Something went wrong here.' });
    }
  });

  /** A teacher's or a student's dashboard. They only ever see and change their own. */
  function portalPage(area, me, path, form, url, html, go) {
    const view = (p, params, opt) => portal[area](me, p, params, opt);
    try {
      if (!form) return html(200, view(path, url.searchParams, { done: url.searchParams.has('saved') ? 'Saved.' : '' }));
      const to = portal[`${area}Does`](me, path, form);
      return go(`${to}${to.includes('?') ? '&' : '?'}saved=1`);
    } catch (e) {
      if (!(e instanceof Refused)) throw e;
      try {
        if (!form) return html(404, view([], new URLSearchParams(), { error: e.message }));
        const back = again(path, form);
        if (back.item) back.params.set('item', back.item);
        return html(409, view(back.path, back.params, { error: e.message, filled: back.filled }));
      } catch { return html(409, view([], new URLSearchParams(), { error: e.message })); }
    }
  }

  function deskCalendar(action, form, url, html, go) {
    const params = form ? new URLSearchParams(form.get('back') ?? '') : url.searchParams;
    const view = (opt, at = readParams(params, queue.now())) => desk.deskCalendar(queue, tutors, at, opt);
    if (!form) return action ? html(404, view({ error: 'That page isn’t here.' })) : html(200, view({ done: url.searchParams.has('saved') ? 'Saved.' : '' }));
    try {
      if (action === 'key') {
        const tutor = tutors.find((t) => t.id === form.get('who'));
        if (!tutor || (queue.hasKey(tutor.id) && form.get('sure') !== 'yes')) throw new Refused('Tick the box to replace the key.');
        const key = newKey();
        queue.setTeacherKey(tutor.id, hash(key).toString('hex'));
        signOut('teacher', tutor.id);
        return html(200, view({ key }, { ...readParams(params, queue.now()), tutor: tutor.id }));
      }
      return go(`${portal.calendarDoes(null, action, form, '/desk/calendar')}&saved=1`);
    } catch (e) {
      if (!(e instanceof Refused)) throw e;
      const back = again(['calendar', action], form);
      if (back.item) params.set('item', back.item);
      return html(409, view({ error: e.message, filled: back.filled }));
    }
  }

  function deskPage(path, form, url, html, go) {
    const [, , area, idText, action] = path.split('/');
    const id = Number(idText);
    const when = (name) => form.getAll(name).map((t) => { const z = form.get('zone'); if (!validZone(z)) throw new Refused('Choose a time zone.'); try { return toUtc(t, z); } catch (e) { throw new Refused(e.message); } });
    const view = (opt) => {
      if (!area) return desk.requests(queue, opt);
      if (area === 'request') return desk.request(queue, id, tutors, retentionDays, opt);
      if (area === 'slots') return desk.slots(queue, tutors, opt);
      if (area === 'groups') return desk.groups(queue, tutors, opt);
      if (area === 'group') return desk.group(queue, id, tutors, opt);
      if (area === 'seat') return desk.group(queue, queue.seat(id).group_id, tutors, opt);
      if (area === 'session') return desk.group(queue, queue.get('SELECT group_id g FROM sessions WHERE id = ?', id)?.g, tutors, opt);
      if (area === 'partners') return desk.partners(queue, opt);
      if (area === 'partner') return desk.partner(queue, id, retentionDays, opt);
      if (area === 'results') return desk.results(queue, opt);
      throw new Refused('That page isn’t here.');
    };
    const yes = (name) => form.get(name) === 'yes';
    const n = (name) => Number(form.get(name));
    const does = {
      request: {
        confirm: () => queue.confirm(id, n('slot'), { checked: yes('checked') }),
        move: () => queue.move(id, n('slot'), { agreed: yes('agreed'), checked: yes('checked') }),
        advance: () => queue.advance(id, form.get('stage'), { advice: form.get('advice') ?? undefined }),
        close: () => queue.close(id, form.get('reason')),
        minutes: () => queue.addMinutes(id, n('minutes')),
        offer: () => { queue.offer(n('group'), id); return `/desk/group/${n('group')}`; },
        key: () => { if (queue.hasStudentKey(id) && !yes('sure')) throw new Refused('Tick the box to replace the key.'); const key = newKey(); queue.setStudentKey(id, hash(key).toString('hex')); signOut('student', id); return { key }; },
        student: () => queue.setStudent(id, form.get('student') ?? ''),
        forget: () => { if (!yes('sure')) throw new Refused('Tick the box to delete.'); queue.forget(id); return '/desk'; },
      },
      slots: { remove: () => queue.removeSlot(id) },
      group: { collect: () => queue.collect(id, when('payBy')[0]), start: () => queue.start(id), cancel: () => { if (!yes('sure')) throw new Refused('Tick the box to cancel.'); queue.cancelGroup(id); } },
      seat: { accept: () => queue.accept(id), paid: () => queue.paid(id), failed: () => queue.paymentFailed(id), promote: () => queue.promote(id), release: () => queue.release(id), refund: () => queue.refund(id), transfer: () => queue.transfer(id, n('group'), { consent: yes('consent') }) },
      partner: {
        stage: () => queue.setPartner(id, form.get('stage')),
        note: () => queue.notePartner(id, form.get('note') ?? ''),
        forget: () => { if (!yes('sure')) throw new Refused('Tick the box to delete.'); queue.forgetPartner(id); return '/desk/partners'; },
      },
      session: { replace: () => queue.cancelSession(id, when('starts')[0]), cancel: () => queue.cancelSession(id) },
    };
    try {
      if (!form) return html(200, view({ done: url.searchParams.has('saved') ? 'Saved.' : '' }));
      let to = null;
      if (area === 'slots' && !idText) queue.addSlot(tutors.find((t) => t.id === form.get('tutor'))?.id, when('starts')[0], n('minutes'));
      else if (area === 'groups' && !idText) to = `/desk/group/${queue.addGroup({ topic: form.get('topic')?.trim().slice(0, 80), course: form.get('course'), year: form.get('year'), tutor: tutors.find((t) => t.id === form.get('tutor'))?.id, price: form.get('price')?.trim().slice(0, 80), starts: when('starts') })}`;
      else if (Object.hasOwn(does, area ?? '') && Object.hasOwn(does[area], action ?? '')) to = does[area][action]();
      else throw new Refused('That page isn’t here.');
      if (to?.key) return html(200, view({ key: to.key }));
      if (typeof to !== 'string') to = { request: `/desk/request/${id}`, partner: `/desk/partner/${id}`, slots: '/desk/slots', group: `/desk/group/${id}` }[area] ?? `/desk/group/${area === 'seat' ? queue.seat(id).group_id : queue.get('SELECT group_id g FROM sessions WHERE id = ?', id).g}`;
      return go(`${to}?saved`);
    } catch (e) {
      if (!(e instanceof Refused) && !/full/.test(e.message)) throw e;
      try { return html(form ? 409 : 404, view({ error: e.message })); } catch { return html(404, desk.page('Not here', '<p><a href="/desk">Back to requests</a></p>', { error: e.message })); }
    }
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const env = process.env;
  const db = env.QUEUE_DB ?? join(root, 'data', 'queue.db');
  mkdirSync(dirname(db), { recursive: true });
  const queue = new Queue(db, { tutors: facts.tutors });
  const days = Number(env.RETENTION_DAYS) || 0;
  if (days) { const tidy = () => { queue.stale(days).forEach((id) => queue.forget(id)); queue.stalePartners(days).forEach((id) => queue.forgetPartner(id)); }; tidy(); setInterval(tidy, 6 * 36e5).unref(); }
  const port = env.PORT ?? 4173;
  makeServer({ queue, deskKey: env.DESK_KEY, allowedOrigin: env.ALLOWED_ORIGIN, trustProxy: env.TRUST_PROXY === '1', retentionDays: days })
    .listen(port, () => console.log(`http://localhost:${port}${env.DESK_KEY ? ', desk at /desk' : ' (desk off: set DESK_KEY)'}`));
}
