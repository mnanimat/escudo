import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialLedger,
  evaluateBurstRateLimit,
  executeVulnerableScenario,
  executeShieldedScenario,
  runSecurityAuditTests,
  signDemoWebhook,
} from './vaultEngine';

test('vulnerable scenarios reproduce concrete data corruption, key exposure, and unbounded burst', () => {
  const sqli = executeVulnerableScenario('sqli');
  assert.equal(sqli.blocked, false);
  assert.equal(sqli.ledger.investors[0].quotas, 99999);

  const idor = executeVulnerableScenario('idor');
  assert.equal(idor.blocked, false);
  assert.equal(idor.ledger.investors[1].quotas, 900);

  const webhook = executeVulnerableScenario('webhook');
  assert.equal(webhook.blocked, false);
  assert.equal(webhook.ledger.investors[0].balanceBrl, 625000);

  const secrets = executeVulnerableScenario('secrets');
  assert.equal(secrets.blocked, false);
  assert.ok(secrets.ledger.secretExposed !== null);

  const ratelimit = executeVulnerableScenario('ratelimit');
  assert.equal(ratelimit.blocked, false);
  assert.equal(ratelimit.ledger.requestsAcceptedInBurst, 12);
});

test('shielded scenarios block every attack including HTTP 429 rate limiting', () => {
  const baseline = createInitialLedger();

  const sqli = executeShieldedScenario('sqli');
  assert.equal(sqli.blocked, true);
  assert.equal(sqli.httpStatus, 400);
  assert.deepEqual(sqli.ledger, baseline);

  const idor = executeShieldedScenario('idor', 101, { targetInvestorId: 102 });
  assert.equal(idor.blocked, true);
  assert.equal(idor.httpStatus, 403);

  const webhook = executeShieldedScenario('webhook');
  assert.equal(webhook.blocked, true);
  assert.equal(webhook.httpStatus, 401);

  const secrets = executeShieldedScenario('secrets');
  assert.equal(secrets.blocked, true);
  assert.equal(secrets.ledger.secretExposed, null);

  const rl = executeShieldedScenario('ratelimit', 101, { burstCount: 12 });
  assert.equal(rl.blocked, true);
  assert.equal(rl.httpStatus, 429);
  assert.equal(rl.ledger.requestsAcceptedInBurst, 5);
});

test('evaluateBurstRateLimit enforces max window accurately', () => {
  assert.deepEqual(evaluateBurstRateLimit(3, 5), { allowedCount: 3, blockedCount: 0, lastStatus: 200 });
  assert.deepEqual(evaluateBurstRateLimit(12, 5), { allowedCount: 5, blockedCount: 7, lastStatus: 429 });
});

test('shielded routes still allow legitimate authenticated & HMAC-signed requests', () => {
  const ownIdor = executeShieldedScenario('idor', 101, { targetInvestorId: 101 });
  assert.equal(ownIdor.blocked, false);
  assert.equal(ownIdor.httpStatus, 200);

  const body = '{"event":"PIX_CONFIRMED","investorId":101,"amountBrl":5000}';
  const sig = signDemoWebhook(body);
  const validWebhook = executeShieldedScenario('webhook', 101, { rawBody: body, signatureHex: sig });
  assert.equal(validWebhook.blocked, false);
  assert.equal(validWebhook.httpStatus, 200);
});

test('runSecurityAuditTests returns 5 passing tests', () => {
  const results = runSecurityAuditTests();
  assert.equal(results.length, 5);
  assert.ok(results.every((r) => r.passed));
});
