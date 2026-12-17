import test from 'node:test';
import assert from 'node:assert/strict';
import { componentCatalog, conceptualRoutes, verifiedPiFacts } from '../src/catalog.js';

test('component catalogue has unique IDs and labels every generic model', () => {
  const ids = componentCatalog.map(component => component.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(componentCatalog.length >= 14);
  assert.ok(componentCatalog.filter(component => component.id !== 'pi-board').every(component => (
    component.confidence === 'Generic / unverified'
  )));
});

test('verified board facts cite manufacturer references', () => {
  assert.ok(verifiedPiFacts.length >= 3);
  assert.ok(verifiedPiFacts.every(fact => fact.source.startsWith('https://') && fact.sourceLabel));
  assert.match(verifiedPiFacts.find(fact => fact.subject === 'Power input').value, /5 V DC/);
  assert.match(verifiedPiFacts.find(fact => fact.subject === 'USB-C warning').value, /cannot be wired directly/);
});

test('all displayed subsystem routes are explicitly marked unverified or conceptual', () => {
  assert.ok(conceptualRoutes.length >= 10);
  assert.ok(conceptualRoutes.every(route => /unverified|conceptual/i.test(route.status)));
});
