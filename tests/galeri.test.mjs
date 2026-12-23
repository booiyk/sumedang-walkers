import test from 'node:test';
import assert from 'node:assert/strict';
import { arahGeser } from '../js/galeri.js';

// arahGeser(dx, ms, lebar): 1 = foto berikutnya, -1 = foto sebelumnya, 0 = kembali ke tempatnya.
test('geser foto besar: cukup jauh berarti pindah, ke kiri = berikutnya', () => {
  assert.equal(arahGeser(-120, 600, 390), 1);
  assert.equal(arahGeser(120, 600, 390), -1);
});

test('geser foto besar: sentilan cepat juga pindah walau pendek', () => {
  assert.equal(arahGeser(-40, 90, 390), 1);
  assert.equal(arahGeser(40, 90, 390), -1);
});

test('geser foto besar: gerakan kecil atau ragu-ragu tidak memindahkan foto', () => {
  for (const [dx, ms] of [[0, 10], [-8, 30], [12, 400], [-60, 900]]) assert.equal(arahGeser(dx, ms, 390), 0, `${dx}px dalam ${ms}ms`);
});
