import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeArtifact,
  decodeTransactionInPortuguese,
  detectCategory,
  GAME_CASES,
} from './verifierEngine';

test('detectCategory identifies links, 0x wallets, transactions, emails/phones, and communiques', () => {
  assert.equal(detectCategory('https://glina.com.br/login'), 'link');
  assert.equal(detectCategory('0x7a9f4b2c8e1d0a3f5c6b7e8d9a0c1b2e3f4a5d6c'), 'wallet');
  assert.equal(
    detectCategory('0x095ea7b300000000000000000000000099887766554433221100aabbccddeeff00112233ffffffffffffffff'),
    'transaction'
  );
  assert.equal(detectCategory('assessoria@glina.com.br'), 'contact');
  assert.equal(detectCategory('+55 11 4003-8890'), 'contact');
  assert.equal(detectCategory('URGENTE: envie sua seed phrase agora'), 'communique');
});

test('decodeTransactionInPortuguese translates unlimited approve calldata into clear Portuguese', () => {
  const tx =
    '0x095ea7b300000000000000000000000099887766554433221100aabbccddeeff00112233ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff';
  const decoded = decodeTransactionInPortuguese(tx);
  assert.equal(decoded.riskTag, 'PERIGO_APROVACAO_ILIMITADA');
  assert.match(decoded.humanSummary, /ILIMITADA/i);

  const res = analyzeArtifact(tx);
  assert.equal(res.verdict, 'GOLPE');
  assert.equal(res.category, 'transaction');
  assert.ok(res.transactionDetails);
  assert.equal(res.signedRegistryProof?.verified, false);
});

test('analyzeArtifact marks official Glina domains and custody wallets as OFICIAL with signed registry proof', () => {
  const domainRes = analyzeArtifact('https://custodia.glina.com.br/relatorio');
  assert.equal(domainRes.verdict, 'OFICIAL');
  assert.equal(domainRes.signedRegistryProof?.verified, true);

  const walletRes = analyzeArtifact('0x7a9f4b2c8e1d0a3f5c6b7e8d9a0c1b2e3f4a5d6c');
  assert.equal(walletRes.verdict, 'OFICIAL');
  assert.equal(walletRes.signedRegistryProof?.verified, true);
});

test('analyzeArtifact catches typosquatting links and unsigned wallets with anti-jargon explanation', () => {
  const typoRes = analyzeArtifact('https://gl1na-saque.xyz/bonus');
  assert.equal(typoRes.verdict, 'GOLPE');
  assert.match(typoRes.antiJargonExplanation, /typosquatting|imitando|letras/i);

  const fakeWallet = analyzeArtifact('0x99887766554433221100aabbccddeeff00112233');
  assert.equal(fakeWallet.verdict, 'GOLPE');
  assert.match(fakeWallet.antiJargonTitle, /não assinada/i);
});

test('all 8 GAME_CASES resolve to their expectedVerdict deterministically', () => {
  assert.equal(GAME_CASES.length, 8);
  for (const item of GAME_CASES) {
    const res = analyzeArtifact(item.artifact);
    assert.equal(res.verdict, item.expectedVerdict, `Failed on ${item.id}: ${item.artifact}`);
  }
});
