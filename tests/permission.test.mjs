import test from 'node:test';
import assert from 'node:assert/strict';
import { cameraAccess } from '../src/permission.mjs';

test('first use asks once and subsequent opens check current permission silently', async () => {
  let requests = 0;
  let status = { status: 'undetermined', canAskAgain: true, granted: false };
  const request = async () => {
    requests++;
    return (status = { granted: true, status: 'granted', canAskAgain: true });
  };
  for (let i = 0; i < 4; i++) assert.equal((await cameraAccess(async () => status, request)).granted, true);
  assert.equal(requests, 1);
  status = { status: 'denied', granted: false, canAskAgain: false };
  assert.equal((await cameraAccess(async () => status, request, true)).granted, false);
  assert.equal(requests, 1);
});
test('a recoverable denial never prompts automatically', async () => {
  const read = async () => ({ status: 'denied', granted: false, canAskAgain: true });
  let requests = 0;
  const request = async () => {
    requests++;
    return { granted: true };
  };
  await cameraAccess(read, request);
  assert.equal(requests, 0);
  await cameraAccess(read, request, true);
  assert.equal(requests, 1);
});
