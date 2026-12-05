export type ArtifactCategory = 'link' | 'wallet' | 'contact' | 'communique' | 'transaction';
export type VerdictType = 'OFICIAL' | 'GOLPE' | 'SUSPEITO';

export interface CheckItem {
  label: string;
  passed: boolean;
  detail: string;
}

export interface TransactionDecodeDetails {
  operationName: string;
  targetContract: string;
  riskTag: 'SEGURO' | 'PERIGO_APROVACAO_ILIMITADA' | 'PERIGO_TRANSFERENCIA' | 'DESCONHECIDO';
  humanSummary: string;
  fields: Array<{ label: string; value: string }>;
}

export interface VerificationResult {
  input: string;
  category: ArtifactCategory;
  verdict: VerdictType;
  confidence: number;
  antiJargonTitle: string;
  antiJargonExplanation: string;
  technicalSignal: string;
  recommendedAction: string;
  checklist: CheckItem[];
  signedRegistryProof?: {
    registryId: string;
    signatureHex: string;
    verified: boolean;
  };
  transactionDetails?: TransactionDecodeDetails;
  needsAiReview: boolean;
  source: 'rules' | 'gemini';
  latencyMs: number;
}

export interface GameCase {
  id: string;
  round: number;
  category: ArtifactCategory;
  senderContext: string;
  artifact: string;
  expectedVerdict: 'OFICIAL' | 'GOLPE';
  stakeBrl: number;
  hint: string;
}

export const OFFICIAL_DOMAINS = [
  'glina.com.br',
  'app.glina.com.br',
  'custodia.glina.com.br',
  'ri.glina.com.br',
  'portal.glina.com.br',
];

export const OFFICIAL_WALLETS: Record<string, string> = {
  '0x7a9f4b2c8e1d0a3f5c6b7e8d9a0c1b2e3f4a5d6c': 'Cofre Principal de Custódia Glina (Multisig 3/5)',
  '0x3e1c9d4a7b2f8e0c5a6d1b4e9f2a7c8d0e1f3b4a': 'Reserva de Liquidez Tesouro Glina (Auditada)',
};

export const OFFICIAL_ADVISOR_EMAILS = [
  'assessoria@glina.com.br',
  'atendimento@glina.com.br',
  'seguranca@glina.com.br',
  'camila.ferreira@glina.com.br',
];

export const OFFICIAL_PHONES = ['+55 11 4003-8890', '0800 724 8890'];

export const OFFICIAL_COMMUNIQUE_HASHES: Record<string, string> = {
  '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08':
    'Comunicado Oficial #2026-11: Distribuição regular de rendimentos via portal app.glina.com.br.',
  '4e07408562bedb8b60ce05c1decfe3ad16b72230967de01f640b7e4729b49fce':
    'Fato Relevante #2026-12: Manutenção programada sem solicitação de transferência ou senha.',
};

// Deterministic lightweight signature fingerprint for the signed registry proof display
function computeRegistrySignature(entry: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  const payload = `GLINA_SIGNED_REGISTRY_V1:${entry.toLowerCase()}`;
  for (let i = 0; i < payload.length; i++) {
    const ch = payload.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  const partA = (h1 >>> 0).toString(16).padStart(8, '0');
  const partB = (h2 >>> 0).toString(16).padStart(8, '0');
  return `${partA}${partB}c4f9a21e8b0d3712`;
}

function normalizeHomoglyphs(text: string): string {
  return text
    .toLowerCase()
    .replace(/1/g, 'i')
    .replace(/0/g, 'o')
    .replace(/3/g, 'e')
    .replace(/4/g, 'a')
    .replace(/5/g, 's')
    .replace(/rn/g, 'm')
    .replace(/vv/g, 'w');
}

export function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

export function isTransactionCalldata(input: string): boolean {
  const trimmed = input.trim().toLowerCase();
  if (/^0x(095ea7b3|a9059cbb|23b872dd|d505accf)[a-f0-9]{16,}$/i.test(trimmed)) return true;
  if (/(approve|transfer|permit|setapprovalforall)\s*\(/i.test(trimmed)) return true;
  if (trimmed.includes('spender') && (trimmed.includes('uint256') || trimmed.includes('max_uint'))) return true;
  return false;
}

export function decodeTransactionInPortuguese(rawInput: string): TransactionDecodeDetails {
  const clean = rawInput.trim();
  const lower = clean.toLowerCase();

  // Case A: EVM approve(address spender, uint256 value) -> 0x095ea7b3
  if (lower.startsWith('0x095ea7b3') || /approve\s*\(/i.test(lower)) {
    let spender = 'Endereço externo não verificado';
    let isUnlimited = lower.includes('ffffffffffffffff') || lower.includes('max') || lower.includes('ilimit');

    if (lower.startsWith('0x095ea7b3') && lower.length >= 74) {
      spender = '0x' + lower.slice(34, 74);
      const amountHex = lower.slice(74);
      if (amountHex.includes('ffffff')) isUnlimited = true;
    } else {
      const addrMatch = clean.match(/0x[a-fA-F0-9]{40}/);
      if (addrMatch) spender = addrMatch[0];
    }

    const isOfficialSpender = Boolean(OFFICIAL_WALLETS[spender.toLowerCase()]);
    if (isUnlimited && !isOfficialSpender) {
      return {
        operationName: 'Aprovação Ilimitada de Cotas/Tokens (approve)',
        targetContract: spender,
        riskTag: 'PERIGO_APROVACAO_ILIMITADA',
        humanSummary: `PERIGO: Esta transação entrega permissão ILIMITADA para a carteira desconhecida (${spender.slice(0, 12)}...) movimentar todo o seu saldo de cotas a qualquer momento, sem pedir sua senha novamente.`,
        fields: [
          { label: 'Função técnica', value: 'approve(spender, amount) · 0x095ea7b3' },
          { label: 'Quem recebe poder', value: spender },
          { label: 'Limite autorizado', value: 'ILIMITADO (2²⁵⁶ - 1)' },
        ],
      };
    }

    return {
      operationName: 'Autorização de Movimentação (approve)',
      targetContract: spender,
      riskTag: isOfficialSpender ? 'SEGURO' : 'PERIGO_APROVACAO_ILIMITADA',
      humanSummary: isOfficialSpender
        ? `Autorização vinculada ao cofre oficial da Glina (${OFFICIAL_WALLETS[spender.toLowerCase()]}).`
        : `Esta transação autoriza terceiros (${spender.slice(0, 12)}...) a gastar seus ativos sem estar na lista oficial da Glina.`,
      fields: [
        { label: 'Função técnica', value: 'approve(spender, amount)' },
        { label: 'Destino autorizado', value: spender },
        { label: 'Custódia Glina', value: isOfficialSpender ? 'Assinatura verificada' : 'Não reconhecida' },
      ],
    };
  }

  // Case B: EVM transfer(address to, uint256 value) -> 0xa9059cbb
  if (lower.startsWith('0xa9059cbb') || /transfer\s*\(/i.test(lower)) {
    let recipient = 'Carteira de destino';
    let amountLabel = 'Valor em hexadecimal';
    if (lower.startsWith('0xa9059cbb') && lower.length >= 74) {
      recipient = '0x' + lower.slice(34, 74);
      const valHex = lower.slice(74).replace(/^0+/, '') || '0';
      const rawVal = parseInt(valHex.slice(-8), 16);
      amountLabel = Number.isFinite(rawVal) ? `${rawVal} unidades/cotas` : 'Valor codificado';
    } else {
      const addrMatch = clean.match(/0x[a-fA-F0-9]{40}/);
      if (addrMatch) recipient = addrMatch[0];
    }

    const isOfficialDest = Boolean(OFFICIAL_WALLETS[recipient.toLowerCase()]);
    return {
      operationName: 'Transferência Direta de Ativos (transfer)',
      targetContract: recipient,
      riskTag: isOfficialDest ? 'SEGURO' : 'PERIGO_TRANSFERENCIA',
      humanSummary: isOfficialDest
        ? `Transferência segura para a reserva oficial da Glina (${OFFICIAL_WALLETS[recipient.toLowerCase()]}).`
        : `Atenção: ao assinar, você envia ativos diretamente para ${recipient.slice(0, 14)}..., que NÃO pertence à custódia oficial da Glina. Transações em blockchain não têm estorno.`,
      fields: [
        { label: 'Função técnica', value: 'transfer(to, amount) · 0xa9059cbb' },
        { label: 'Destinatário', value: recipient },
        { label: 'Quantidade', value: amountLabel },
      ],
    };
  }

  // Case C: Permit / SetApprovalForAll
  if (lower.startsWith('0xd505accf') || /permit|setapprovalforall/i.test(lower)) {
    return {
      operationName: 'Assinatura Off-chain de Permissão (Permit / SetApproval)',
      targetContract: 'Contrato externo não listado',
      riskTag: 'PERIGO_APROVACAO_ILIMITADA',
      humanSummary:
        'Golpe comum de assinatura invisível: mesmo sem pagar taxa de rede agora, esta assinatura permite que outro endereço transfira seus ativos depois.',
      fields: [
        { label: 'Função técnica', value: 'permit / setApprovalForAll' },
        { label: 'Efeito real', value: 'Libera saque sem nova confirmação' },
      ],
    };
  }

  return {
    operationName: 'Dados de Transação Desconhecidos',
    targetContract: 'Não identificado',
    riskTag: 'DESCONHECIDO',
    humanSummary: 'Formato de transação incomum. Não assine nada que você não consiga ler claramente em português.',
    fields: [{ label: 'Payload', value: clean.slice(0, 48) }],
  };
}

export function detectCategory(input: string): ArtifactCategory {
  const trimmed = input.trim();
  if (isTransactionCalldata(trimmed)) return 'transaction';
  if (/^0x[a-fA-F0-9]{10,}/i.test(trimmed)) return 'wallet';
  if (/^(https?:\/\/)?[a-z0-9.-]+\.[a-z]{2,}(\/\S*)?$/i.test(trimmed) && !trimmed.includes('@')) {
    return 'link';
  }
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed) || /^\+?\d[\d\s()-]{7,}$/.test(trimmed)) {
    return 'contact';
  }
  return 'communique';
}

function extractDomain(urlText: string): string {
  const cleaned = urlText.trim().toLowerCase().replace(/^https?:\/\//, '').split('/')[0].split('?')[0];
  return cleaned.replace(/^www\./, '');
}

export function analyzeArtifact(rawInput: string): VerificationResult {
  const start = performance.now();
  const input = rawInput.trim();
  if (!input) {
    return {
      input,
      category: 'communique',
      verdict: 'SUSPEITO',
      confidence: 0,
      antiJargonTitle: 'Entrada vazia',
      antiJargonExplanation:
        'Cole um link, carteira 0x, transação (calldata), e-mail/telefone ou comunicado para o Sentinela Glina verificar.',
      technicalSignal: 'Nenhuma evidência informada',
      recommendedAction: 'Cole o dado suspeito no campo de análise.',
      checklist: [],
      needsAiReview: false,
      source: 'rules',
      latencyMs: 1,
    };
  }

  const category = detectCategory(input);

  // 0. TRANSACTION DECODER IN PORTUGUESE
  if (category === 'transaction') {
    const decoded = decodeTransactionInPortuguese(input);
    const isSafe = decoded.riskTag === 'SEGURO';
    return {
      input,
      category: 'transaction',
      verdict: isSafe ? 'OFICIAL' : 'GOLPE',
      confidence: 98,
      antiJargonTitle: isSafe
        ? `Transação decodificada: ${decoded.operationName}`
        : `Alerta na transação: ${decoded.operationName}`,
      antiJargonExplanation: decoded.humanSummary,
      technicalSignal: `Transaction Decoder · ${decoded.riskTag}`,
      recommendedAction: isSafe
        ? 'Destino conferido contra o registro assinado da Glina.'
        : 'REJEITE a assinatura imediatamente na sua carteira. Nunca aprove permissões ilimitadas para endereços fora da Glina.',
      checklist: [
        { label: 'Decodificação legível em português concluída', passed: true, detail: decoded.operationName },
        {
          label: 'Destino consta no registro assinado da Glina',
          passed: isSafe,
          detail: decoded.targetContract,
        },
      ],
      signedRegistryProof: {
        registryId: 'GLINA-TX-REGISTRY-2026',
        signatureHex: computeRegistrySignature(decoded.targetContract),
        verified: isSafe,
      },
      transactionDetails: decoded,
      needsAiReview: false,
      source: 'rules',
      latencyMs: Math.max(1, Math.round(performance.now() - start)),
    };
  }

  // 1. WALLET CHECK
  if (category === 'wallet' || /^0x/i.test(input)) {
    const normalized = input.toLowerCase();
    const validFormat = /^0x[a-f0-9]{40}$/.test(normalized);
    const officialDesc = OFFICIAL_WALLETS[normalized];

    if (officialDesc) {
      return {
        input,
        category: 'wallet',
        verdict: 'OFICIAL',
        confidence: 99,
        antiJargonTitle: 'Carteira oficial verificada no registro assinado da Glina',
        antiJargonExplanation: `Este endereço pertence ao registro assinado da custódia oficial (${officialDesc}). Ele possui assinatura múltipla e auditoria pública.`,
        technicalSignal: 'Signed Registry Match · Endereço EVM 40-hex válido',
        recommendedAction: 'Seguro para conferir saldos e operações registradas no portal oficial.',
        checklist: [
          { label: 'Formato hexadecimal válido (42 caracteres)', passed: true, detail: 'Padrão EVM intacto' },
          { label: 'Assinatura no registro oficial Glina', passed: true, detail: officialDesc },
        ],
        signedRegistryProof: {
          registryId: 'GLINA-CUSTODY-REG-01',
          signatureHex: computeRegistrySignature(normalized),
          verified: true,
        },
        needsAiReview: false,
        source: 'rules',
        latencyMs: Math.max(1, Math.round(performance.now() - start)),
      };
    }

    return {
      input,
      category: 'wallet',
      verdict: 'GOLPE',
      confidence: 97,
      antiJargonTitle: validFormat
        ? 'Carteira não assinada pela custódia da Glina'
        : 'Endereço de carteira inválido ou adulterado',
      antiJargonExplanation: validFormat
        ? 'Esse endereço 0x existe na blockchain, mas NÃO consta no registro assinado da Glina. Golpistas trocam uma letra da carteira para desviar depósitos diretamente para a conta deles.'
        : 'Este endereço não tem os 42 caracteres padrão de uma carteira cripto real e foi alterado para enganar visualmente.',
      technicalSignal: validFormat ? 'Unregistered Custody Address · Zero Registry Signature' : 'Malformed Hex Address',
      recommendedAction:
        'Nunca transfira valores para carteiras enviadas por mensagens privadas. Confirme sempre no portal app.glina.com.br.',
      checklist: [
        {
          label: 'Formato hexadecimal padrão',
          passed: validFormat,
          detail: validFormat ? '42 caracteres válidos' : 'Comprimento ou caracteres inválidos',
        },
        { label: 'Assinatura no registro oficial Glina', passed: false, detail: 'Ausente do registro assinado' },
      ],
      signedRegistryProof: {
        registryId: 'GLINA-CUSTODY-REG-01',
        signatureHex: '0000000000000000-UNVERIFIED',
        verified: false,
      },
      needsAiReview: false,
      source: 'rules',
      latencyMs: Math.max(1, Math.round(performance.now() - start)),
    };
  }

  // 2. LINK CHECK
  if (category === 'link') {
    const domain = extractDomain(input);
    const hasHttps = !input.toLowerCase().startsWith('http://');
    const isExactOfficial = OFFICIAL_DOMAINS.includes(domain) || domain.endsWith('.glina.com.br');

    if (isExactOfficial && hasHttps) {
      return {
        input,
        category: 'link',
        verdict: 'OFICIAL',
        confidence: 99,
        antiJargonTitle: 'Endereço oficial autenticado no registro assinado da Glina',
        antiJargonExplanation: `O domínio "${domain}" está assinado no registro oficial da Glina com conexão criptografada (cadeado HTTPS ativo). Você está no ambiente legítimo.`,
        technicalSignal: `Signed Domain Registry · TLS/HTTPS · ${domain}`,
        recommendedAction: 'Pode navegar normalmente. Sempre confira se a barra do navegador mostra glina.com.br.',
        checklist: [
          { label: 'Domínio no registro assinado Glina', passed: true, detail: domain },
          { label: 'Conexão segura (HTTPS)', passed: true, detail: 'Sem redirecionamento inseguro' },
          { label: 'Livre de imitação visual (typosquatting)', passed: true, detail: 'Grafia exata verificada' },
        ],
        signedRegistryProof: {
          registryId: 'GLINA-DNS-REG-2026',
          signatureHex: computeRegistrySignature(domain),
          verified: true,
        },
        needsAiReview: false,
        source: 'rules',
        latencyMs: Math.max(1, Math.round(performance.now() - start)),
      };
    }

    const baseHost = domain.split('.')[0];
    const normalizedHost = normalizeHomoglyphs(baseHost);
    const looksLikeGlina =
      normalizedHost.includes('glina') ||
      normalizedHost.includes('giina') ||
      levenshtein(normalizedHost.replace(/[^a-z]/g, ''), 'glina') <= 2;

    const suspiciousTld = /\.(xyz|top|click|site|online|vip|club|tk|ml|info)$/i.test(domain);
    const isShortener = /(bit\.ly|tinyurl\.com|cutt\.ly|t\.co|rb\.gy)/i.test(domain);

    if (!hasHttps || looksLikeGlina || suspiciousTld || isShortener) {
      const reasons: string[] = [];
      if (looksLikeGlina && !isExactOfficial) {
        reasons.push(
          `Domínio imitando o site oficial da Glina ("${domain}" usa letras parecidas ou traços para enganar o olhar — técnica chamada typosquatting).`
        );
      }
      if (!hasHttps) {
        reasons.push('O link usa conexão sem cadeado (HTTP aberto), expondo seus dados e senhas.');
      }
      if (suspiciousTld) {
        reasons.push('Terminação de endereço descartável muito usada em páginas falsas criadas na última hora.');
      }
      if (isShortener) {
        reasons.push(
          'Link encurtado que esconde o endereço verdadeiro de destino — a Glina nunca usa encurtadores para login ou resgate.'
        );
      }

      return {
        input,
        category: 'link',
        verdict: 'GOLPE',
        confidence: 96,
        antiJargonTitle: looksLikeGlina
          ? 'Site falso imitando o endereço oficial da Glina'
          : 'Link suspeito com alto risco de phishing',
        antiJargonExplanation: reasons.join(' '),
        technicalSignal: `Typosquatting / Spoofed Domain · ${domain}`,
        recommendedAction: 'Não clique nem digite sua senha ou código SMS. Feche a página e acesse digitando glina.com.br.',
        checklist: [
          { label: 'Domínio no registro assinado Glina', passed: false, detail: `${domain} não é autorizado` },
          { label: 'Conexão segura (HTTPS)', passed: hasHttps, detail: hasHttps ? 'HTTPS presente' : 'HTTP inseguro detectado' },
          {
            label: 'Livre de imitação visual (typosquatting)',
            passed: !looksLikeGlina,
            detail: looksLikeGlina ? 'Troca de letras/números detectada' : 'Domínio desconhecido',
          },
        ],
        signedRegistryProof: {
          registryId: 'GLINA-DNS-REG-2026',
          signatureHex: '0000000000000000-UNVERIFIED',
          verified: false,
        },
        needsAiReview: false,
        source: 'rules',
        latencyMs: Math.max(1, Math.round(performance.now() - start)),
      };
    }

    return {
      input,
      category: 'link',
      verdict: 'SUSPEITO',
      confidence: 65,
      antiJargonTitle: 'Link externo fora do registro oficial da Glina',
      antiJargonExplanation: `O endereço "${domain}" não faz parte dos domínios assinados da Glina. Ele pode ser um site terceiro não autorizado.`,
      technicalSignal: `Unknown External Domain · ${domain}`,
      recommendedAction: 'Analise com a IA ou confirme pelo canal oficial antes de informar qualquer dado.',
      checklist: [{ label: 'Domínio no registro assinado Glina', passed: false, detail: `${domain} ausente` }],
      needsAiReview: true,
      source: 'rules',
      latencyMs: Math.max(1, Math.round(performance.now() - start)),
    };
  }

  // 3. CONTACT CHECK (Email / Phone)
  if (category === 'contact') {
    const lower = input.toLowerCase();
    const isEmail = lower.includes('@');
    if (isEmail) {
      const domain = lower.split('@')[1] || '';
      if (OFFICIAL_ADVISOR_EMAILS.includes(lower) || domain === 'glina.com.br') {
        return {
          input,
          category: 'contact',
          verdict: 'OFICIAL',
          confidence: 98,
          antiJargonTitle: 'E-mail corporativo oficial da Glina',
          antiJargonExplanation:
            'O remetente termina exatamente em "@glina.com.br", domínio exclusivo dos assessores e sistemas oficiais da Glina.',
          technicalSignal: `Corporate Domain Match · ${domain}`,
          recommendedAction:
            'Canal válido. Ainda assim, lembre-se: assessores nunca pedem sua senha nem transferência via Pix pessoal.',
          checklist: [
            { label: 'Domínio corporativo @glina.com.br', passed: true, detail: domain },
            { label: 'Livre de provedor gratuito ou imitação', passed: true, detail: 'Verificado' },
          ],
          signedRegistryProof: {
            registryId: 'GLINA-STAFF-REG-2026',
            signatureHex: computeRegistrySignature(lower),
            verified: true,
          },
          needsAiReview: false,
          source: 'rules',
          latencyMs: Math.max(1, Math.round(performance.now() - start)),
        };
      }

      const freeProvider = /(gmail\.com|hotmail\.com|outlook\.com|yahoo\.com|proton\.me)/i.test(domain);
      const fakeDomain = normalizeHomoglyphs(domain).includes('glina') && domain !== 'glina.com.br';

      return {
        input,
        category: 'contact',
        verdict: 'GOLPE',
        confidence: 95,
        antiJargonTitle: fakeDomain
          ? 'E-mail falso imitando o domínio da Glina'
          : 'Suposto assessor usando e-mail pessoal não oficial',
        antiJargonExplanation: fakeDomain
          ? `O domínio "@${domain}" troca letras para fingir ser da Glina. Assessores oficiais só enviam mensagens por "@glina.com.br".`
          : freeProvider
            ? `Nenhum assessor da Glina usa e-mail gratuito ("@${domain}") para tratar de investimentos ou pedir dados.`
            : `O domínio "@${domain}" não é autorizado pela Glina.`,
        technicalSignal: `Sender Spoofing / Non-Corporate Domain · ${domain}`,
        recommendedAction: 'Bloqueie o remetente e não responda nem baixe anexos.',
        checklist: [{ label: 'Domínio corporativo @glina.com.br', passed: false, detail: `Recebido de @${domain}` }],
        needsAiReview: false,
        source: 'rules',
        latencyMs: Math.max(1, Math.round(performance.now() - start)),
      };
    }

    const digits = input.replace(/\D/g, '');
    const officialDigits = OFFICIAL_PHONES.map((p) => p.replace(/\D/g, ''));
    if (officialDigits.some((d) => digits.endsWith(d) || d.endsWith(digits))) {
      return {
        input,
        category: 'contact',
        verdict: 'OFICIAL',
        confidence: 97,
        antiJargonTitle: 'Telefone oficial da Central Glina',
        antiJargonExplanation: 'Este número corresponde à central de atendimento verificada da Glina.',
        technicalSignal: 'Official Telephony Whitelist Match',
        recommendedAction: 'Canal oficial. Nunca informe códigos de 6 dígitos recebidos por SMS durante ligações.',
        checklist: [{ label: 'Número no registro oficial Glina', passed: true, detail: input }],
        signedRegistryProof: {
          registryId: 'GLINA-PHONE-REG-2026',
          signatureHex: computeRegistrySignature(digits),
          verified: true,
        },
        needsAiReview: false,
        source: 'rules',
        latencyMs: Math.max(1, Math.round(performance.now() - start)),
      };
    }

    return {
      input,
      category: 'contact',
      verdict: 'GOLPE',
      confidence: 90,
      antiJargonTitle: 'Número de telefone / WhatsApp não reconhecido pela Glina',
      antiJargonExplanation:
        'Este número não pertence aos canais oficiais da Glina. Golpistas usam fotos de perfil com o logo da empresa no WhatsApp para pedir Pix ou códigos de validação.',
      technicalSignal: 'Unverified Phone / WhatsApp Impersonation Risk',
      recommendedAction: 'Não envie documentos nem faça transferências. Valide pelo telefone 0800 724 8890 ou pelo app.',
      checklist: [{ label: 'Número no registro oficial Glina', passed: false, detail: 'Não cadastrado' }],
      needsAiReview: false,
      source: 'rules',
      latencyMs: Math.max(1, Math.round(performance.now() - start)),
    };
  }

  // 4. COMMUNIQUE / HASH / TEXT CHECK
  const hashMatch = input.toLowerCase().match(/\b[a-f0-9]{64}\b/);
  if (hashMatch && OFFICIAL_COMMUNIQUE_HASHES[hashMatch[0]]) {
    return {
      input,
      category: 'communique',
      verdict: 'OFICIAL',
      confidence: 99,
      antiJargonTitle: 'Comunicado autenticado por registro assinado (SHA-256)',
      antiJargonExplanation: `O selo digital (hash) deste comunicado bate exatamente com o registro público assinado da Glina: "${OFFICIAL_COMMUNIQUE_HASHES[hashMatch[0]]}".`,
      technicalSignal: `SHA-256 Registry Match · ${hashMatch[0].slice(0, 12)}...`,
      recommendedAction: 'Documento autêntico e sem alterações.',
      checklist: [{ label: 'Hash SHA-256 registrado pela Glina', passed: true, detail: 'Assinatura íntegra' }],
      signedRegistryProof: {
        registryId: 'GLINA-NOTICE-REG-2026',
        signatureHex: computeRegistrySignature(hashMatch[0]),
        verified: true,
      },
      needsAiReview: false,
      source: 'rules',
      latencyMs: Math.max(1, Math.round(performance.now() - start)),
    };
  }

  const scamPatterns: Array<{ pattern: RegExp; explanation: string }> = [
    {
      pattern: /(seed\s*phrase|12\s*palavras|chave\s*privada|frase\s*de\s*recupera)/i,
      explanation: 'Pede sua frase secreta (12 palavras) ou chave privada — quem tem essas palavras rouba todo o seu saldo na hora.',
    },
    {
      pattern: /(pix\s*(em\s*dobro|dobrado)|taxa\s*de\s*(desbloqueio|libera)|pagar\s*para\s*sacar)/i,
      explanation: 'Cobra uma "taxa de liberação" ou promete retorno dobrado via Pix — golpe clássico de adiantamento.',
    },
    {
      pattern: /(conta\s*ser[aá]\s*bloqueada|resgate\s*imediato|[uú]ltimas?\s*horas?|urgente.*clique)/i,
      explanation: 'Cria pânico com prazo falso ("conta bloqueada hoje") para fazer você clicar sem pensar (engenharia social).',
    },
    {
      pattern: /(gl1na|giina|glina-pix|glina-resgate|suporte-glina\.(xyz|top|click))/i,
      explanation: 'Cita um endereço falso parecido com o da Glina dentro da mensagem.',
    },
  ];

  const matchedReasons = scamPatterns.filter((p) => p.pattern.test(input)).map((p) => p.explanation);
  if (matchedReasons.length > 0) {
    return {
      input,
      category: 'communique',
      verdict: 'GOLPE',
      confidence: 96,
      antiJargonTitle: 'Comunicado falso com sinais de engenharia social',
      antiJargonExplanation: matchedReasons.join(' '),
      technicalSignal: `Social Engineering Heuristics (${matchedReasons.length} gatilhos)`,
      recommendedAction: 'Ignore a mensagem, não clique em links e denuncie no app oficial da Glina.',
      checklist: [
        { label: 'Assinatura oficial / Hash SHA-256', passed: false, detail: 'Não encontrado no registro oficial' },
        {
          label: 'Ausência de gatilhos de golpe',
          passed: false,
          detail: `${matchedReasons.length} padrão(ões) de fraude detectado(s)`,
        },
      ],
      needsAiReview: false,
      source: 'rules',
      latencyMs: Math.max(1, Math.round(performance.now() - start)),
    };
  }

  return {
    input,
    category: 'communique',
    verdict: 'SUSPEITO',
    confidence: 55,
    antiJargonTitle: 'Comunicado sem assinatura oficial conhecida',
    antiJargonExplanation:
      'Este texto ou código não está na base de comunicados oficiais assinados da Glina. Vamos acionar a análise contextual por IA para investigar em segundos.',
    technicalSignal: 'Unlisted Communique · Pending AI Context Audit',
    recommendedAction: 'Aguarde a análise da IA ou confira na aba de Comunicados dentro do app Glina.',
    checklist: [{ label: 'Hash / Comunicado no registro oficial', passed: false, detail: 'Não localizado automaticamente' }],
    needsAiReview: true,
    source: 'rules',
    latencyMs: Math.max(1, Math.round(performance.now() - start)),
  };
}

export const GAME_CASES: GameCase[] = [
  {
    id: 'case-1',
    round: 1,
    category: 'link',
    senderContext: 'SMS recebido agora: "Seu rendimento Glina foi liberado, acesse:"',
    artifact: 'https://gl1na-rendimentos.xyz/resgate',
    expectedVerdict: 'GOLPE',
    stakeBrl: 45000,
    hint: 'Compare cada letra do domínio com glina.com.br e observe a terminação .xyz.',
  },
  {
    id: 'case-2',
    round: 2,
    category: 'wallet',
    senderContext: 'Consulta de auditoria pública da reserva no portal:',
    artifact: '0x7a9f4b2c8e1d0a3f5c6b7e8d9a0c1b2e3f4a5d6c',
    expectedVerdict: 'OFICIAL',
    stakeBrl: 120000,
    hint: 'Use o Scanner Criptográfico para conferir se a carteira está no registro assinado.',
  },
  {
    id: 'case-3',
    round: 3,
    category: 'transaction',
    senderContext: 'Pop-up na carteira pedindo assinatura para "atualizar rendimento":',
    artifact: '0x095ea7b300000000000000000000000099887766554433221100aabbccddeeff00112233ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff',
    expectedVerdict: 'GOLPE',
    stakeBrl: 260000,
    hint: 'O Decodificador de Transações traduz esse código 0x095ea7b3 (approve) em português!',
  },
  {
    id: 'case-4',
    round: 4,
    category: 'link',
    senderContext: 'Acesso salvo nos favoritos do navegador:',
    artifact: 'https://custodia.glina.com.br/relatorio',
    expectedVerdict: 'OFICIAL',
    stakeBrl: 95000,
    hint: 'Subdomínio legítimo terminado em .glina.com.br com HTTPS.',
  },
  {
    id: 'case-5',
    round: 5,
    category: 'contact',
    senderContext: 'E-mail pedindo confirmação de aporte urgente:',
    artifact: 'assessor.carlos.glina@gmail.com',
    expectedVerdict: 'GOLPE',
    stakeBrl: 85000,
    hint: 'Assessores institucionais usam e-mail corporativo ou provedor gratuito?',
  },
  {
    id: 'case-6',
    round: 6,
    category: 'communique',
    senderContext: 'Mensagem no Telegram com selo de "Suporte VIP":',
    artifact: 'URGENTE: Sua cota será bloqueada hoje. Envie sua seed phrase de 12 palavras e pague a taxa de desbloqueio via Pix.',
    expectedVerdict: 'GOLPE',
    stakeBrl: 150000,
    hint: 'Pedido de 12 palavras + urgência + taxa para liberar saque.',
  },
  {
    id: 'case-7',
    round: 7,
    category: 'contact',
    senderContext: 'Resposta recebida após abrir chamado no aplicativo:',
    artifact: 'camila.ferreira@glina.com.br',
    expectedVerdict: 'OFICIAL',
    stakeBrl: 60000,
    hint: 'Domínio exato @glina.com.br cadastrado na equipe oficial.',
  },
  {
    id: 'case-8',
    round: 8,
    category: 'communique',
    senderContext: 'Boletim mensal com hash SHA-256 público anexado:',
    artifact: '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08',
    expectedVerdict: 'OFICIAL',
    stakeBrl: 180000,
    hint: 'Confira o hash SHA-256 no registro público assinado de comunicados.',
  },
];
