import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import { TextEncoder } from 'node:util';

const source = await readFile(new URL('../credential-verifier.js', import.meta.url), 'utf8');
function loadHelpers() {
  const window = {};
  runInNewContext(source, { window, TextEncoder, structuredClone });
  return window;
}

test('credential-free backup snapshot removes verifier and lockout secrets while preserving business data', () => {
  const input = {
    session: { userId: 'owner', shiftUserId: 'owner', shiftStart: 123, locked: false },
    users: [{ id: 'owner', name: 'Synthetic Owner', role: 'owner', active: true, pinHash: 'legacy', legacyPinHash: 'old', credential: { version: 1, verifier: 'synthetic' }, recoveryVerifier: { verifier: 'synthetic' }, authFailures: 2, authLockLevel: 1, authLockedUntil: 456 }],
    transactions: [{ id: 'synthetic-order', total: 210, payments: [{ method: 'Cash', amount: 210 }] }],
    inventoryCore: { balances: { 'synthetic-product': { looseTicks: 17 } } }
  };
  const copy = JSON.parse(JSON.stringify(loadHelpers().lndCredentialFreeState(input)));
  assert.deepEqual(copy.session, { userId: null, shiftUserId: null, shiftStart: null, locked: true });
  assert.deepEqual(copy.users[0], { id: 'owner', name: 'Synthetic Owner', role: 'owner', active: true, pinSetupRequired: true, mustChangePin: true });
  assert.deepEqual(copy.transactions, input.transactions);
  assert.deepEqual(copy.inventoryCore, input.inventoryCore);
  assert.equal(input.users[0].pinHash, 'legacy');
  assert.equal(input.session.userId, 'owner');
});

test('credential-free backup snapshot fails closed for data that cannot be cloned', () => {
  const helper = loadHelpers().lndCredentialFreeState;
  assert.throws(() => helper({ users: [{ bad: () => {} }] }));
});
