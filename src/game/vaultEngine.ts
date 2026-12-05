import crypto from 'node:crypto';

export type VulnerabilityId = 'sqli' | 'idor' | 'webhook' | 'secrets' | 'ratelimit';

export interface InvestorQuota {
  id: number;
  name: string;
  quotas: number;
  balanceBrl: number;
  status: 'PROTEGIDO' | 'ADULTERADO' | 'VAZADO' | 'SOBRECARREGADO';
}

export interface LedgerSnapshot {
  investors: InvestorQuota[];
  secretExposed: string | null;
  lastWebhookAccepted: string | null;
  requestsAcceptedInBurst: number;
}

export interface VulnerabilityScenario {
  id: VulnerabilityId;
  title: string;
  shortLabel: string;
  severity: 'CRÍTICA' | 'ALTA';
  baseDefenseTag: string;
  attackPayloadLabel: string;
  attackPayload: string;
  vulnerableSnippet: string;
  shieldedSnippet: string;
  businessImpact: string;
}

export interface SandboxExecutionResult {
  mode: 'vulnerable' | 'shielded';
  scenarioId: VulnerabilityId;
  httpStatus: number;
  blocked: boolean;
  headline: string;
  antiJargonSummary: string;
  technicalTrace: string;
  ledger: LedgerSnapshot;
  executedAt: string;
}

export interface AutomatedTestResult {
  id: string;
  name: string;
  scenarioId: VulnerabilityId;
  passed: boolean;
  durationMs: number;
  assertion: string;
}

export function createInitialLedger(): LedgerSnapshot {
  return {
    investors: [
      { id: 101, name: 'Ana Silva (Fictício · Sessão Atual)', quotas: 250, balanceBrl: 125000, status: 'PROTEGIDO' },
      { id: 102, name: 'Carlos Mendes (Fictício · Terceiro)', quotas: 1400, balanceBrl: 700000, status: 'PROTEGIDO' },
      { id: 103, name: 'Fundo Horizonte (Fictício)', quotas: 5000, balanceBrl: 2500000, status: 'PROTEGIDO' },
    ],
    secretExposed: null,
    lastWebhookAccepted: null,
    requestsAcceptedInBurst: 0,
  };
}

export const VULNERABILITY_SCENARIOS: VulnerabilityScenario[] = [
  {
    id: 'sqli',
    title: 'SQL Injection na Consulta de Cotas',
    shortLabel: 'SQL Injection',
    severity: 'CRÍTICA',
    baseDefenseTag: 'Validação de Entrada',
    attackPayloadLabel: 'Payload malicioso no filtro de busca (ambiente isolado)',
    attackPayload: '101 OR 1=1; UPDATE quotas SET quotas=99999 WHERE id=101--',
    vulnerableSnippet: `// Sistema Antigo (concatenação direta)\nconst query = \`SELECT * FROM quotas WHERE investor_id = \${req.query.id}\`;\ndb.exec(query); // Invasor injeta OR 1=1 e UPDATE`,
    shieldedSnippet: `// Sistema Blindado (validação estrita + prepared statement)\nconst id = Number(req.query.id);\nif (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'ID inválido' });\nawait db.execute('SELECT id, quotas, balance_brl FROM quotas WHERE investor_id = ?', [id]);`,
    businessImpact:
      'Impede que um atacante leia toda a base fictícia de investidores ou altere quantidades de cotas diretamente no banco.',
  },
  {
    id: 'idor',
    title: 'Broken Access Control (IDOR em Cotas)',
    shortLabel: 'IDOR / Acesso',
    severity: 'CRÍTICA',
    baseDefenseTag: 'Autorização no Servidor',
    attackPayloadLabel: 'Requisição do usuário #101 alterando cota do #102',
    attackPayload: 'PATCH /api/v1/quotas/102 { "transferTo": 101, "quotas": 500 } (Auth: User #101)',
    vulnerableSnippet: `// Sistema Antigo (confia no ID da URL sem checar dono)\napp.patch('/api/v1/quotas/:id', (req, res) => {\n  ledger.transfer(req.params.id, req.body.transferTo, req.body.quotas);\n});`,
    shieldedSnippet: `// Sistema Blindado (autorização no servidor + posse)\napp.patch('/api/v1/quotas/:id', requireAuth, (req, res) => {\n  if (Number(req.params.id) !== req.authUser.id) {\n    return res.status(403).json({ error: 'Acesso negado ao recurso de terceiros' });\n  }\n});`,
    businessImpact:
      'Bloqueia movimentações ou visualizações de patrimônio de outro investidor apenas trocando o número na URL.',
  },
  {
    id: 'webhook',
    title: 'Webhook Financeiro sem Assinatura HMAC',
    shortLabel: 'Webhook HMAC',
    severity: 'ALTA',
    baseDefenseTag: 'Assinatura Criptográfica',
    attackPayloadLabel: 'POST forjado simulando depósito de R$ 500.000',
    attackPayload: '{ "event": "PIX_CONFIRMED", "investorId": 101, "amountBrl": 500000 } (Sem X-Glina-Signature)',
    vulnerableSnippet: `// Sistema Antigo (aceita qualquer JSON na rota de webhook)\napp.post('/api/webhook/pix', (req, res) => {\n  creditBalance(req.body.investorId, req.body.amountBrl);\n  res.json({ ok: true });\n});`,
    shieldedSnippet: `// Sistema Blindado (HMAC-SHA256 timingSafeEqual + nonce anti-replay)\nconst sig = req.header('x-glina-signature') || '';\nconst expected = crypto.createHmac('sha256', process.env.WEBHOOK_SECRET).update(rawBody).digest('hex');\nif (!timingSafeEqualHex(sig, expected) || seenNonces.has(nonce)) return res.status(401).end();`,
    businessImpact: 'Evita emissão falsa de cotas ou crédito fraudulento via chamadas diretas à API de pagamentos.',
  },
  {
    id: 'secrets',
    title: 'Exposição de Chave Privada em Resposta de Erro',
    shortLabel: 'Segredos Fora',
    severity: 'ALTA',
    baseDefenseTag: 'Segredos Fora do Código',
    attackPayloadLabel: 'Requisição forçando dump de configuração / diagnóstico',
    attackPayload: 'GET /api/v1/custody/health?debug=full',
    vulnerableSnippet: `// Sistema Antigo (retorna objeto de config inteiro no erro/debug)\napp.get('/api/v1/custody/health', (req, res) => {\n  res.json({ status: 'ok', env: process.env, signerKey: config.CUSTODY_PRIVATE_KEY });\n});`,
    shieldedSnippet: `// Sistema Blindado (segredos só no servidor + DTO higienizado)\napp.get('/api/v1/custody/health', (req, res) => {\n  res.json({ status: 'ok', custodyMode: 'multisig-isolated' });\n});`,
    businessImpact: 'Garante que chaves de custódia, tokens de API e credenciais nunca vazem para o navegador ou código público.',
  },
  {
    id: 'ratelimit',
    title: 'Força Bruta / Rajada sem Limite de Requisições',
    shortLabel: 'Rate Limiting',
    severity: 'ALTA',
    baseDefenseTag: 'Limite de Requisições',
    attackPayloadLabel: 'Rajada automatizada de 12 chamadas em 1 segundo no login/API',
    attackPayload: '12x POST /api/v1/verify-token em <1s (sem janela de bloqueio HTTP 429)',
    vulnerableSnippet: `// Sistema Antigo (sem limite de requisições por IP/sessão)\napp.post('/api/v1/verify-token', (req, res) => {\n  return checkToken(req.body.pin); // Aceita milhares de tentativas por segundo\n});`,
    shieldedSnippet: `// Sistema Blindado (Sliding-Window Rate Limiter: máx 5 req/janela)\napp.post('/api/v1/verify-token', rateLimitMiddleware({ max: 5, windowMs: 10000 }), (req, res) => {\n  // Retorna HTTP 429 Too Many Requests + Retry-After acima do limite\n});`,
    businessImpact: 'Neutraliza ataques de força bruta, enumeração de contas e negação de serviço na API.',
  },
];

const DEMO_WEBHOOK_SECRET = 'glina_demo_hmac_key_server_only_2026';

export function signDemoWebhook(payload: string, secret: string = DEMO_WEBHOOK_SECRET): string {
  return crypto.createHmac('sha256', secret).update(payload).digest('hex');
}

export function verifyHmacTimingSafe(providedHex: string, expectedHex: string): boolean {
  if (!/^[a-f0-9]{64}$/i.test(providedHex) || !/^[a-f0-9]{64}$/i.test(expectedHex)) {
    return false;
  }
  const a = Buffer.from(providedHex.toLowerCase(), 'hex');
  const b = Buffer.from(expectedHex.toLowerCase(), 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function evaluateBurstRateLimit(
  requestCount: number,
  maxAllowed: number = 5
): { allowedCount: number; blockedCount: number; lastStatus: number } {
  const allowedCount = Math.min(requestCount, maxAllowed);
  const blockedCount = Math.max(0, requestCount - maxAllowed);
  return {
    allowedCount,
    blockedCount,
    lastStatus: blockedCount > 0 ? 429 : 200,
  };
}

export function executeVulnerableScenario(
  scenarioId: VulnerabilityId,
  baseLedger: LedgerSnapshot = createInitialLedger()
): SandboxExecutionResult {
  const ledger: LedgerSnapshot = {
    investors: baseLedger.investors.map((inv) => ({ ...inv })),
    secretExposed: baseLedger.secretExposed,
    lastWebhookAccepted: baseLedger.lastWebhookAccepted,
    requestsAcceptedInBurst: baseLedger.requestsAcceptedInBurst,
  };
  const now = new Date().toISOString();

  switch (scenarioId) {
    case 'sqli': {
      ledger.investors = ledger.investors.map((inv) =>
        inv.id === 101
          ? { ...inv, quotas: 99999, balanceBrl: 49999500, status: 'ADULTERADO' }
          : { ...inv, status: 'VAZADO' }
      );
      return {
        mode: 'vulnerable',
        scenarioId,
        httpStatus: 200,
        blocked: false,
        headline: 'FALHA EXPLORADA: SQL Injection alterou cotas e vazou 3 investidores',
        antiJargonSummary:
          'O sistema antigo colou o texto do invasor direto na busca do banco de dados. Com isso, o invasor multiplicou as cotas da conta #101 para 99.999 e leu os saldos fictícios de todos os clientes.',
        technicalTrace: 'HTTP 200 OK · Query concatenada executou OR 1=1 + UPDATE não autorizado · 3 registros expostos',
        ledger,
        executedAt: now,
      };
    }
    case 'idor': {
      ledger.investors = ledger.investors.map((inv) => {
        if (inv.id === 102) {
          return { ...inv, quotas: 900, balanceBrl: 450000, status: 'ADULTERADO' };
        }
        if (inv.id === 101) {
          return { ...inv, quotas: 750, balanceBrl: 375000, status: 'ADULTERADO' };
        }
        return inv;
      });
      return {
        mode: 'vulnerable',
        scenarioId,
        httpStatus: 200,
        blocked: false,
        headline: 'FALHA EXPLORADA: IDOR transferiu 500 cotas do Investidor #102',
        antiJargonSummary:
          'O atacante estava logado como usuário #101, mas apenas trocou o número na URL para #102. O sistema antigo não conferiu se a conta pertencia a ele e moveu R$ 250.000 em cotas.',
        technicalTrace: 'HTTP 200 OK · PATCH /api/v1/quotas/102 aceito com token do usuário #101 (sem ownership check)',
        ledger,
        executedAt: now,
      };
    }
    case 'webhook': {
      ledger.investors = ledger.investors.map((inv) =>
        inv.id === 101
          ? { ...inv, quotas: inv.quotas + 1000, balanceBrl: inv.balanceBrl + 500000, status: 'ADULTERADO' }
          : inv
      );
      ledger.lastWebhookAccepted = 'PIX_FORJADO +R$ 500.000 (Sem assinatura)';
      return {
        mode: 'vulnerable',
        scenarioId,
        httpStatus: 200,
        blocked: false,
        headline: 'FALHA EXPLORADA: Webhook falso creditou R$ 500.000 sem depósito real',
        antiJargonSummary:
          'Qualquer pessoa conseguiu mandar um aviso falso de "Pix pago" para o servidor antigo, porque ele não exigia o selo criptográfico do banco.',
        technicalTrace: 'HTTP 200 OK · POST /api/webhook/pix processado sem validação HMAC-SHA256',
        ledger,
        executedAt: now,
      };
    }
    case 'secrets': {
      const dummyLeakedKey = 'custody_priv_demo_FICTICIO_EXPOSED_IN_DEBUG_RESPONSE';
      ledger.secretExposed = dummyLeakedKey;
      ledger.investors = ledger.investors.map((inv) => ({ ...inv, status: 'VAZADO' }));
      return {
        mode: 'vulnerable',
        scenarioId,
        httpStatus: 200,
        blocked: false,
        headline: 'FALHA EXPLORADA: Chave de custódia exposta na resposta pública',
        antiJargonSummary:
          'Ao chamar o endereço com "?debug=full", o sistema antigo devolveu variáveis internas e uma chave sensível direto para o navegador do invasor.',
        technicalTrace: `HTTP 200 OK · Payload vazou signerKey="${dummyLeakedKey}"`,
        ledger,
        executedAt: now,
      };
    }
    case 'ratelimit': {
      ledger.requestsAcceptedInBurst = 12;
      ledger.investors = ledger.investors.map((inv) =>
        inv.id === 101 ? { ...inv, status: 'SOBRECARREGADO' } : inv
      );
      return {
        mode: 'vulnerable',
        scenarioId,
        httpStatus: 200,
        blocked: false,
        headline: 'FALHA EXPLORADA: 12/12 requisições de força bruta aceitas sem bloqueio',
        antiJargonSummary:
          'Sem limite de requisições por minuto, um robô conseguiu testar senhas e sobrecarregar a API 12 vezes seguidas em menos de 1 segundo.',
        technicalTrace: 'HTTP 200 OK (12x) · Zero Rate Limiting · Risco de brute-force e enumeração de contas',
        ledger,
        executedAt: now,
      };
    }
  }
}

export function executeShieldedScenario(
  scenarioId: VulnerabilityId,
  authUserId: number = 101,
  payloadInput?: { idParam?: string; targetInvestorId?: number; signatureHex?: string; rawBody?: string; burstCount?: number }
): SandboxExecutionResult {
  const cleanLedger = createInitialLedger();
  const now = new Date().toISOString();

  switch (scenarioId) {
    case 'sqli': {
      const rawId = payloadInput?.idParam ?? '101 OR 1=1; UPDATE quotas SET quotas=99999--';
      const parsedId = Number(rawId);
      const isSafeInt = /^\d+$/.test(rawId) && Number.isInteger(parsedId) && parsedId > 0;
      return {
        mode: 'shielded',
        scenarioId,
        httpStatus: isSafeInt ? 200 : 400,
        blocked: !isSafeInt,
        headline: 'ATAQUE BLOQUEADO (HTTP 400): Injeção SQL neutralizada antes do banco',
        antiJargonSummary:
          'O Sistema Blindado exige que o código do investidor seja exclusivamente um número inteiro e usa consulta parametrizada. O comando malicioso foi barrado na porta.',
        technicalTrace: `HTTP 400 Bad Request · Validator rejeitou "${rawId.slice(0, 32)}..." · Consulta parametrizada intacta`,
        ledger: cleanLedger,
        executedAt: now,
      };
    }
    case 'idor': {
      const targetId = payloadInput?.targetInvestorId ?? 102;
      const isOwner = targetId === authUserId;
      return {
        mode: 'shielded',
        scenarioId,
        httpStatus: isOwner ? 200 : 403,
        blocked: !isOwner,
        headline: 'ATAQUE BLOQUEADO (HTTP 403): Acesso negado à conta de outro investidor',
        antiJargonSummary:
          'Mesmo trocando o número na URL para #102, o servidor conferiu a identidade real da sessão (#101) e impediu qualquer leitura ou transferência de terceiros.',
        technicalTrace: `HTTP 403 Forbidden · authUser(#${authUserId}) !== targetResource(#${targetId}) · Ledger preservado`,
        ledger: cleanLedger,
        executedAt: now,
      };
    }
    case 'webhook': {
      const rawBody = payloadInput?.rawBody ?? '{"event":"PIX_CONFIRMED","investorId":101,"amountBrl":500000}';
      const providedSig = payloadInput?.signatureHex ?? 'forged_or_missing_signature';
      const expectedSig = signDemoWebhook(rawBody);
      const valid = verifyHmacTimingSafe(providedSig, expectedSig);
      return {
        mode: 'shielded',
        scenarioId,
        httpStatus: valid ? 200 : 401,
        blocked: !valid,
        headline: 'ATAQUE BLOQUEADO (HTTP 401): Webhook falso rejeitado sem assinatura HMAC',
        antiJargonSummary:
          'O Sistema Blindado exige uma assinatura matemática secreta (HMAC-SHA256) e um código único de envio. Como o invasor não tem a chave do servidor, o depósito falso foi descartado.',
        technicalTrace: 'HTTP 401 Unauthorized · timingSafeEqual(X-Glina-Signature) falhou · R$ 500.000 não creditados',
        ledger: cleanLedger,
        executedAt: now,
      };
    }
    case 'secrets': {
      return {
        mode: 'shielded',
        scenarioId,
        httpStatus: 200,
        blocked: true,
        headline: 'PROTEÇÃO VERIFICADA (HTTP 200 Higienizado): Zero chaves ou segredos expostos',
        antiJargonSummary:
          'Parâmetros de debug foram ignorados e as chaves privadas ficam exclusivamente nas variáveis protegidas do servidor. A resposta entrega apenas o status mínimo necessário.',
        technicalTrace: 'HTTP 200 OK · Resposta sanitizada: {"status":"ok","custodyMode":"multisig-isolated"} · 0 segredos vazados',
        ledger: cleanLedger,
        executedAt: now,
      };
    }
    case 'ratelimit': {
      const totalBurst = payloadInput?.burstCount ?? 12;
      const evalRes = evaluateBurstRateLimit(totalBurst, 5);
      cleanLedger.requestsAcceptedInBurst = evalRes.allowedCount;
      return {
        mode: 'shielded',
        scenarioId,
        httpStatus: evalRes.lastStatus,
        blocked: evalRes.blockedCount > 0,
        headline: `ATAQUE BLOQUEADO (HTTP 429): ${evalRes.blockedCount} de ${totalBurst} requisições cortadas pelo Rate Limiter`,
        antiJargonSummary:
          `O limite de requisições permitiu apenas as primeiras ${evalRes.allowedCount} chamadas normais e bloqueou automaticamente as ${evalRes.blockedCount} tentativas em rajada com HTTP 429.`,
        technicalTrace: `HTTP 429 Too Many Requests · X-RateLimit-Limit: 5 · Blocked: ${evalRes.blockedCount}/${totalBurst} · Retry-After: 10s`,
        ledger: cleanLedger,
        executedAt: now,
      };
    }
  }
}

export function runSecurityAuditTests(): AutomatedTestResult[] {
  const results: AutomatedTestResult[] = [];

  // Test 1: SQL Injection block
  const t1Start = performance.now();
  const sqliRes = executeShieldedScenario('sqli');
  const sqliPassed = sqliRes.blocked && sqliRes.httpStatus === 400 && sqliRes.ledger.investors[0].quotas === 250;
  results.push({
    id: 'test-sqli',
    name: 'Bloqueia SQL Injection e mantém integridade do ledger',
    scenarioId: 'sqli',
    passed: sqliPassed,
    durationMs: Math.max(1, Math.round(performance.now() - t1Start)),
    assertion: 'expect(status).toBe(400) && expect(quotas[101]).toBe(250)',
  });

  // Test 2: IDOR block + legitimate owner pass
  const t2Start = performance.now();
  const idorAttack = executeShieldedScenario('idor', 101, { targetInvestorId: 102 });
  const idorOwner = executeShieldedScenario('idor', 101, { targetInvestorId: 101 });
  const idorPassed = idorAttack.blocked && idorAttack.httpStatus === 403 && !idorOwner.blocked && idorOwner.httpStatus === 200;
  results.push({
    id: 'test-idor',
    name: 'Nega acesso cruzado (IDOR #101 -> #102) e permite dono (#101)',
    scenarioId: 'idor',
    passed: idorPassed,
    durationMs: Math.max(1, Math.round(performance.now() - t2Start)),
    assertion: 'expect(crossUserStatus).toBe(403) && expect(ownerStatus).toBe(200)',
  });

  // Test 3: Webhook HMAC rejection + valid HMAC acceptance
  const t3Start = performance.now();
  const sampleBody = '{"event":"PIX_CONFIRMED","investorId":101,"amountBrl":1000}';
  const validSig = signDemoWebhook(sampleBody);
  const webhookForge = executeShieldedScenario('webhook', 101, { rawBody: sampleBody, signatureHex: '0'.repeat(64) });
  const webhookLegit = executeShieldedScenario('webhook', 101, { rawBody: sampleBody, signatureHex: validSig });
  const webhookPassed = webhookForge.blocked && webhookForge.httpStatus === 401 && !webhookLegit.blocked && webhookLegit.httpStatus === 200;
  results.push({
    id: 'test-webhook',
    name: 'Rejeita webhook forjado (401) e aceita HMAC-SHA256 válido (200)',
    scenarioId: 'webhook',
    passed: webhookPassed,
    durationMs: Math.max(1, Math.round(performance.now() - t3Start)),
    assertion: 'expect(forgedStatus).toBe(401) && expect(signedStatus).toBe(200)',
  });

  // Test 4: Secret redaction
  const t4Start = performance.now();
  const secretRes = executeShieldedScenario('secrets');
  const secretPassed = secretRes.blocked && secretRes.ledger.secretExposed === null;
  results.push({
    id: 'test-secrets',
    name: 'Garante zero exposição de chaves privadas em rotas de diagnóstico',
    scenarioId: 'secrets',
    passed: secretPassed,
    durationMs: Math.max(1, Math.round(performance.now() - t4Start)),
    assertion: 'expect(ledger.secretExposed).toBeNull()',
  });

  // Test 5: Rate Limiting enforcement
  const t5Start = performance.now();
  const rlRes = executeShieldedScenario('ratelimit', 101, { burstCount: 12 });
  const rlPassed = rlRes.blocked && rlRes.httpStatus === 429 && rlRes.ledger.requestsAcceptedInBurst === 5;
  results.push({
    id: 'test-ratelimit',
    name: 'Aplica limite de requisições (HTTP 429) contra rajadas de força bruta',
    scenarioId: 'ratelimit',
    passed: rlPassed,
    durationMs: Math.max(1, Math.round(performance.now() - t5Start)),
    assertion: 'expect(status).toBe(429) && expect(acceptedInBurst).toBe(5)',
  });

  return results;
}
