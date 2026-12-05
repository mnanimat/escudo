import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { analyzeArtifact, type VerificationResult } from './src/game/verifierEngine.js';
import {
  executeShieldedScenario,
  executeVulnerableScenario,
  runSecurityAuditTests,
  VULNERABILITY_SCENARIOS,
  type VulnerabilityId,
} from './src/game/vaultEngine.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_SCENARIOS = new Set<VulnerabilityId>(['sqli', 'idor', 'webhook', 'secrets', 'ratelimit']);

function createRateLimiter(maxRequests: number, windowMs: number) {
  const hits = new Map<string, number[]>();
  return (req: Request, res: Response, next: NextFunction) => {
    const key = req.ip || 'local';
    const now = Date.now();
    const recent = (hits.get(key) || []).filter((ts) => now - ts < windowMs);
    recent.push(now);
    hits.set(key, recent);

    res.setHeader('X-RateLimit-Limit', String(maxRequests));
    res.setHeader('X-RateLimit-Remaining', String(Math.max(0, maxRequests - recent.length)));

    if (recent.length > maxRequests) {
      res.setHeader('Retry-After', String(Math.ceil(windowMs / 1000)));
      return res.status(429).json({
        error: 'Limite de requisições excedido (HTTP 429). Aguarde alguns segundos antes de tentar novamente.',
      });
    }
    return next();
  };
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function createApp() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  const verifyRateLimit = createRateLimiter(30, 60_000);

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'sentinela-glina' });
  });

  app.post('/api/verify', verifyRateLimit, async (req, res) => {
    const start = performance.now();
    const rawInput = typeof req.body?.input === 'string' ? req.body.input.trim() : '';
    if (!rawInput) {
      return res
        .status(400)
        .json({ error: 'Informe um link, carteira 0x, transação, contato ou comunicado para verificar.' });
    }
    if (rawInput.length > 2000) {
      return res.status(400).json({ error: 'O texto excede o limite de 2.000 caracteres.' });
    }

    const baseResult = analyzeArtifact(rawInput);

    // Fast path: deterministic signed-registry / transaction decoder / clear scam signature (<10ms)
    if (!baseResult.needsAiReview && req.body?.forceAi !== true) {
      return res.json(baseResult);
    }

    const ai = getGeminiClient();
    if (!ai) {
      if (baseResult.needsAiReview) {
        return res.status(503).json({
          error: 'Análise contextual por IA indisponível: configure GEMINI_API_KEY nos segredos do ambiente.',
          fallbackRules: baseResult,
        });
      }
      return res.json(baseResult);
    }

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Analise o seguinte artefato recebido por um investidor da Glina (plataforma de investimentos e ativos digitais cujo único domínio oficial é glina.com.br e subdomínios *.glina.com.br):

Artefato:
"""
${rawInput}
"""

Classifique como OFICIAL (apenas se corresponder claramente aos canais oficiais da Glina), GOLPE (se houver engenharia social, phishing, urgência artificial, promessa irreal ou imitação) ou SUSPEITO (se for externo e não verificável).
Use o "Decodificador Anti-Jargão": explique em português claro, acessível e direto para qualquer investidor leigo o porquê da classificação.`,
        config: {
          systemInstruction:
            'Você é Lina, especialista em segurança antifraude do Sentinela Glina. Responda sempre em português do Brasil claro, objetivo e sem jargão técnico excessivo no campo de explicação.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              verdict: {
                type: Type.STRING,
                description: 'Deve ser exatamente OFICIAL, GOLPE ou SUSPEITO.',
              },
              confidence: {
                type: Type.INTEGER,
                description: 'Confiança de 0 a 100.',
              },
              antiJargonTitle: {
                type: Type.STRING,
                description: 'Título curto em português claro (máx 10 palavras).',
              },
              antiJargonExplanation: {
                type: Type.STRING,
                description: 'Explicação clara sem jargões dizendo por que é golpe, suspeito ou oficial (2 frases).',
              },
              technicalSignal: {
                type: Type.STRING,
                description: 'Sinal técnico resumido (ex: Engenharia Social / Domínio não listado).',
              },
              recommendedAction: {
                type: Type.STRING,
                description: 'Ação prática imediata para o investidor.',
              },
            },
            required: [
              'verdict',
              'confidence',
              'antiJargonTitle',
              'antiJargonExplanation',
              'technicalSignal',
              'recommendedAction',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim()) as {
        verdict?: string;
        confidence?: number;
        antiJargonTitle?: string;
        antiJargonExplanation?: string;
        technicalSignal?: string;
        recommendedAction?: string;
      };

      const normalizedVerdict =
        parsed.verdict === 'OFICIAL' || parsed.verdict === 'GOLPE' || parsed.verdict === 'SUSPEITO'
          ? parsed.verdict
          : baseResult.verdict;

      const aiResult: VerificationResult = {
        ...baseResult,
        verdict: normalizedVerdict,
        confidence: typeof parsed.confidence === 'number' ? Math.min(100, Math.max(10, parsed.confidence)) : 88,
        antiJargonTitle: parsed.antiJargonTitle || baseResult.antiJargonTitle,
        antiJargonExplanation: parsed.antiJargonExplanation || baseResult.antiJargonExplanation,
        technicalSignal: parsed.technicalSignal || baseResult.technicalSignal,
        recommendedAction: parsed.recommendedAction || baseResult.recommendedAction,
        needsAiReview: false,
        source: 'gemini',
        latencyMs: Math.max(1, Math.round(performance.now() - start)),
      };

      return res.json(aiResult);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao consultar Gemini API.';
      return res.status(502).json({
        error: `Falha na análise por IA: ${message}`,
        fallbackRules: baseResult,
      });
    }
  });

  app.post('/api/sandbox/vulnerable/:scenario', (req, res) => {
    const scenario = req.params.scenario as VulnerabilityId;
    if (!ALLOWED_SCENARIOS.has(scenario)) {
      return res.status(400).json({ error: 'Cenário inválido.' });
    }
    const result = executeVulnerableScenario(scenario);
    return res.json(result);
  });

  app.post('/api/sandbox/shielded/:scenario', (req, res) => {
    const scenario = req.params.scenario as VulnerabilityId;
    if (!ALLOWED_SCENARIOS.has(scenario)) {
      return res.status(400).json({ error: 'Cenário inválido.' });
    }
    const result = executeShieldedScenario(scenario, 101);
    return res.json(result);
  });

  app.post('/api/tests/run', (_req, res) => {
    const tests = runSecurityAuditTests();
    const passedCount = tests.filter((t) => t.passed).length;
    return res.json({
      total: tests.length,
      passed: passedCount,
      allPassed: passedCount === tests.length,
      results: tests,
      ranAt: new Date().toISOString(),
    });
  });

  app.get('/api/audit-report', (_req, res) => {
    const tests = runSecurityAuditTests();
    res.json({
      project: 'Sentinela Glina — Desafio D-10 (Hacklab Glina 2026)',
      environmentNotice:
        'Laboratório isolado montado pela equipe exclusivamente com dados fictícios de teste (conforme itens 4.4 e 4.5 do Edital nº 01/2026).',
      baseDefenses: [
        'Limite de requisições (Rate Limiting com HTTP 429 e headers X-RateLimit-*)',
        'Validação estrita de entrada (tipo inteiro, tamanho de payload 64kb e sanitização)',
        'Segredos fora do código (GEMINI_API_KEY e chaves isoladas em process.env no servidor)',
      ],
      findings: VULNERABILITY_SCENARIOS.map((s) => ({
        id: s.id,
        title: s.title,
        severity: s.severity,
        baseDefense: s.baseDefenseTag,
        impact: s.businessImpact,
        testPassed: tests.find((t) => t.scenarioId === s.id)?.passed ?? false,
      })),
      generatedAt: new Date().toISOString(),
    });
  });

  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(path.join(__dirname, 'dist', 'index.html'));
  if (isProd) {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Sentinela Glina server running on http://0.0.0.0:${port}`);
  });
}

void createApp();
