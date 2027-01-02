import test from 'node:test';
import assert from 'node:assert/strict';
import { WEBSITE_SESSION_MS,makeWebsiteSession,validWebsiteSession } from '../src/lib/websiteSession.js';
const t=Date.UTC(2027,0,2,0,0,0);
test('Website session expires exactly ten hours after login',()=>{
  const record=makeWebsiteSession('valid-test-token',t);
  assert.equal(WEBSITE_SESSION_MS,36000000);
  assert.equal(record.expiresAt,t+36000000);
  assert.equal(validWebsiteSession(record,t+35999999),true);
  assert.equal(validWebsiteSession(record,t+36000000),false);
});
test('Website session cannot be extended by changing the expiry',()=>{
  const record=makeWebsiteSession('valid-test-token',t);
  assert.equal(validWebsiteSession({...record,expiresAt:record.expiresAt+1},t),false);
  assert.equal(validWebsiteSession({...record,issuedAt:t-1000},t),false);
  assert.equal(validWebsiteSession({...record,token:null},t),false);
  assert.equal(validWebsiteSession({...record,issuedAt:t+120000},t),false);
});
