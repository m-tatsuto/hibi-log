import test from 'node:test';
import assert from 'node:assert/strict';
import { countries, regions, profile } from '../server/atlas.mjs';

test('offline place catalogue covers the full country table with distinct, stable subdivision keys', () => {
  assert.equal(new Set(countries.map((entry) => entry.code)).size, 249);
  let total = 0;
  let withSubdivisions = 0;
  for (const { code, name, english } of countries) {
    assert.match(code, /^[A-Z]{2}$/);
    assert.ok(name && english);
    const items = regions(code);
    assert.equal(new Set(items.map((r) => r.code)).size, items.length, code);
    assert.equal(new Set(items.map((r) => r.name)).size, items.length, code);
    if (items.length) withSubdivisions++;
    for (const item of items) {
      assert.match(item.code, /^[A-Z0-9]{1,3}$/);
      assert.ok(item.name);
      total++;
    }
  }
  assert.equal(withSubdivisions, 200);
  assert.equal(total, 5070);
  assert.deepEqual(regions('constructor'), []);
  assert.deepEqual(regions('AQ'), []);
});

test('prefectures use Japanese names and two-digit codes; profiles can vary within a country', () => {
  const jp = regions('JP');
  assert.equal(jp.length, 47);
  assert.deepEqual(jp[0], { code: '01', name: '北海道' });
  assert.deepEqual(jp[12], { code: '13', name: '東京都' });
  assert.deepEqual(jp[46], { code: '47', name: '沖縄県' });
  assert.deepEqual(profile('JP', '13'), { scene: 'city', climate: 'north' });
  assert.deepEqual(profile('JP', '47'), { scene: 'island', climate: 'monsoon-north' });
  assert.equal(profile('JP', '25').scene, 'lake');
  assert.equal(profile('JP', '20').scene, 'mountain');
  assert.equal(profile('US', 'AZ').scene, 'desert');
  assert.equal(profile('AU', 'NSW').climate, 'south');
  assert.equal(profile('AU', 'NT').climate, 'monsoon-south');
  assert.equal(profile('SG').climate, 'equatorial');
  assert.equal(profile('AQ').scene, 'polar');
});
