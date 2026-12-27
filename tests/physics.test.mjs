// The numbers printed on the site. Run with: node --test tests/physics.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { projectile, transmission, orbit } from '../public/js/diagrams.js';

const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);

test('home: 15 m/s at 55 degrees', () => {
  const p = projectile(15, 55);
  near(p.vx, 8.6, 0.05); near(p.range, 21.6, 0.05); near(p.height, 7.7, 0.05); near(p.time, 2.5, 0.05);
  near(p.range, (15 * 15 * Math.sin((110 * Math.PI) / 180)) / 9.8, 1e-9); // the range formula, worked separately
});
test('VCE: 4.0 kW through 1.5 ohms', () => {
  const low = transmission(250);
  assert.equal(low.current, 16); assert.equal(low.drop, 24); assert.equal(low.loss, 384); near(low.share, 0.096, 1e-9);
  near(low.drop * low.current, low.loss, 1e-9);
  near(low.loss / transmission(2500).loss, 100, 1e-9);
  near(250 ** 2 / 1.5, 42000, 500);
});
test('HSC: orbit at 400 km', () => {
  const o = orbit(400);
  near(o.field, 8.7, 0.05); near(o.v, 7.7e3, 50); near(o.minutes, 92, 0.5); near(o.field / 9.8, 0.89, 0.005);
  near((o.v * o.v) / o.r, o.field, 1e-9); // gravity supplies the centripetal acceleration
});
