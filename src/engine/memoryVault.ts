import type {
  AskCitation,
  AskTurn,
  BondedPersona,
  ModelProviderId,
  NodeTask,
  OutboxAction,
  ReceiptEntry,
  VaultChunk,
  VaultDocument,
} from '../types/bizra.ts';
import { sha256Digest, sha256HexRaw } from './canonicalCodec.ts';
import { computeDeterministicHash, GENESIS_ZERO_SHA256 } from './fateGate.ts';
import { findModelProfile } from './modelRouter.ts';
import { decomposeAndSynthesizeCompoundAsk } from './raslLifecycle.ts';

const MAX_VAULT_CONTENT_CHARS = 120_000;

function utf8ByteLength(text: string): number {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(text).length;
  }
  return text.length;
}

export function sanitizeVaultFilename(rawName: string): string {
  const cleaned = rawName
    .trim()
    .replace(/[/\\:*?"<>|]+/g, '_')
    .replace(/\s+/g, '-');
  return cleaned.length > 0 ? cleaned.slice(0, 96) : 'untitled-note.md';
}

function normalizeDelimitedTable(rawText: string, delimiter: ',' | '\t'): string {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length <= 1) return rawText;

  const splitRow = (row: string): string[] => {
    if (delimiter === '\t') return row.split('\t').map((cell) => cell.trim());
    const cells: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < row.length; i++) {
      const ch = row[i];
      if (ch === '"') {
        inQuotes = !inQuotes;
      } else if (ch === ',' && !inQuotes) {
        cells.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    cells.push(current.trim());
    return cells;
  };

  const headers = splitRow(lines[0]);
  const formattedRows = lines.slice(1, 400).map((line, idx) => {
    const cols = splitRow(line);
    const pairs = cols
      .map((val, colIdx) => `${headers[colIdx] || `col_${colIdx + 1}`}=${val}`)
      .filter((p) => !p.endsWith('='));
    return `Row ${idx + 1}: ${pairs.join(' | ')}`;
  });

  return [`# Structured Table (${headers.join(', ')})`, ...formattedRows].join('\n');
}

export function extractPdfLiteralText(rawLatin1: string): string {
  const literalRegex = /\(([^()\\]*(?:\\.[^()\\]*)*)\)/g;
  const segments: string[] = [];
  let match: RegExpExecArray | null = null;
  while ((match = literalRegex.exec(rawLatin1)) !== null) {
    const unescaped = match[1]
      .replace(/\\n/g, '\n')
      .replace(/\\r/g, ' ')
      .replace(/\\t/g, ' ')
      .replace(/\\([()\\])/g, '$1')
      .replace(/[^\x20-\x7E\n\u0600-\u06FF]/g, '')
      .trim();
    if (unescaped.length >= 3 && /[A-Za-z\u0600-\u06FF0-9]/.test(unescaped)) {
      segments.push(unescaped);
    }
    if (segments.length >= 1200) break;
  }

  if (segments.length >= 3) {
    return segments.join('\n');
  }

  return 'UNKNOWN / PDF_COMPRESSED_STREAM: Binary or compressed PDF streams detected; export plain .txt/.md or copy text excerpt for deterministic line citations.';
}

export function prepareVaultContent(params: {
  filename: string;
  mimeType?: string;
  rawText: string;
}): string {
  const lowerName = params.filename.toLowerCase();
  const mime = (params.mimeType ?? '').toLowerCase();

  if (lowerName.endsWith('.csv') || mime.includes('text/csv')) {
    return normalizeDelimitedTable(params.rawText, ',');
  }
  if (lowerName.endsWith('.tsv') || mime.includes('tab-separated-values')) {
    return normalizeDelimitedTable(params.rawText, '\t');
  }
  if (
    lowerName.endsWith('.pdf') ||
    mime.includes('application/pdf') ||
    params.rawText.startsWith('%PDF-')
  ) {
    return extractPdfLiteralText(params.rawText);
  }
  return params.rawText;
}

export function tokenizeVaultText(text: string): string[] {
  const matches = text.toLowerCase().match(/[\p{L}\p{N}_.-]{2,}/gu);
  if (!matches) return [];
  return [...new Set(matches)];
}

export function chunkVaultDocument(doc: {
  id: string;
  filename: string;
  contentHash: string;
  content: string;
}): VaultChunk[] {
  const lines = doc.content.split(/\r?\n/);
  const chunks: VaultChunk[] = [];
  const windowSize = 8;
  const stride = 6;

  if (lines.length === 0) return chunks;

  for (let start = 0; start < lines.length; start += stride) {
    const end = Math.min(lines.length, start + windowSize);
    const sliceText = lines.slice(start, end).join('\n').trim();
    if (sliceText.length > 0) {
      chunks.push({
        chunkId: `${doc.id}:L${start + 1}-${end}`,
        docId: doc.id,
        filename: doc.filename,
        docHash: doc.contentHash,
        lineStart: start + 1,
        lineEnd: end,
        text: sliceText,
        tokens: tokenizeVaultText(sliceText),
      });
    }
    if (end >= lines.length) break;
  }

  return chunks;
}

export function ingestUserDocument(params: {
  filename: string;
  content: string;
  mimeType?: string;
  timestamp: string;
}): VaultDocument {
  const filename = sanitizeVaultFilename(params.filename);
  const prepared = prepareVaultContent({
    filename,
    mimeType: params.mimeType,
    rawText: params.content,
  });
  const clippedContent =
    prepared.length > MAX_VAULT_CONTENT_CHARS
      ? prepared.slice(0, MAX_VAULT_CONTENT_CHARS)
      : prepared;
  const contentHash = sha256Digest(clippedContent);
  const docId = `vault-${sha256HexRaw(`${filename}|${contentHash}`).slice(0, 10)}`;
  const lineCount = clippedContent.length === 0 ? 0 : clippedContent.split(/\r?\n/).length;
  const chunks = chunkVaultDocument({
    id: docId,
    filename,
    contentHash,
    content: clippedContent,
  });
  const flatPreview = clippedContent.replace(/\s+/g, ' ').trim();
  const preview =
    flatPreview.length > 220 ? `${flatPreview.slice(0, 217)}...` : flatPreview;

  return {
    id: docId,
    filename,
    mimeType: params.mimeType?.trim() || 'text/plain',
    sizeBytes: utf8ByteLength(clippedContent),
    contentHash,
    addedAt: params.timestamp,
    lineCount,
    chunkCount: chunks.length,
    preview: preview || '(empty document)',
    content: clippedContent,
  };
}

export interface ScoredVaultChunk extends VaultChunk {
  score: number;
  matchedTerms: string[];
}

export function searchVaultChunks(
  docs: VaultDocument[],
  query: string,
  limit = 5
): ScoredVaultChunk[] {
  const queryTokens = tokenizeVaultText(query);
  if (queryTokens.length === 0 || docs.length === 0) return [];

  const normalizedPhrase = query.toLowerCase().trim();
  const allChunks: VaultChunk[] = [];
  for (const doc of docs) {
    allChunks.push(...chunkVaultDocument(doc));
  }
  if (allChunks.length === 0) return [];

  const docFreq = new Map<string, number>();
  for (const qTok of queryTokens) {
    let df = 0;
    for (const ch of allChunks) {
      if (ch.tokens.includes(qTok) || ch.text.toLowerCase().includes(qTok)) df += 1;
    }
    docFreq.set(qTok, df);
  }

  const results: ScoredVaultChunk[] = [];

  for (const chunk of allChunks) {
    const tokenSet = new Set(chunk.tokens);
    const lowerText = chunk.text.toLowerCase();
    const matchedTerms: string[] = [];
    let rawScore = 0;

    for (const qTok of queryTokens) {
      const idf = Math.log(1 + allChunks.length / (1 + (docFreq.get(qTok) ?? 0)));
      const termBoost = 0.8 + Math.min(1.5, idf);
      if (tokenSet.has(qTok)) {
        matchedTerms.push(qTok);
        rawScore += 2.0 * termBoost;
      } else if (lowerText.includes(qTok)) {
        matchedTerms.push(qTok);
        rawScore += 1.0 * termBoost;
      }
    }

    if (normalizedPhrase.length >= 6 && lowerText.includes(normalizedPhrase)) {
      rawScore += 2.4;
    }

    if (chunk.filename.toLowerCase().includes(queryTokens[0])) {
      rawScore += 0.6;
    }

    if (rawScore > 0) {
      const coverage = matchedTerms.length / queryTokens.length;
      const score = Number((coverage * 0.62 + Math.min(1, rawScore / 7.5) * 0.38).toFixed(3));
      results.push({
        ...chunk,
        score,
        matchedTerms: [...new Set(matchedTerms)],
      });
    }
  }

  return results
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (a.docId !== b.docId) return a.docId.localeCompare(b.docId);
      return a.lineStart - b.lineStart;
    })
    .slice(0, limit);
}

export function createStagedOutboxAction(params: {
  title: string;
  kind: OutboxAction['kind'];
  targetPath: string;
  blastRadius: string;
  reversibilityNote: string;
  artifactContent: string;
  sourceAskId?: string;
  timestamp: string;
}): OutboxAction {
  const artifactHash = sha256Digest(params.artifactContent);
  const id = `outbox-${sha256HexRaw(`${params.targetPath}|${artifactHash}|${params.timestamp}`).slice(0, 10)}`;

  return {
    id,
    createdAt: params.timestamp,
    updatedAt: params.timestamp,
    title: params.title,
    kind: params.kind,
    targetPath: params.targetPath,
    blastRadius: params.blastRadius,
    reversibilityNote: params.reversibilityNote,
    artifactContent: params.artifactContent,
    artifactHash,
    status: 'STAGED',
    sourceAskId: params.sourceAskId,
  };
}

export function authorizeOutboxAction(
  action: OutboxAction,
  receipts: ReceiptEntry[],
  timestamp: string,
  diskProof?: {
    realizedPath?: string;
    diskSha256?: string;
    diskBytes?: number;
  }
): {
  updatedAction: OutboxAction;
  newReceipt: ReceiptEntry | null;
} {
  if (action.status === 'EXECUTED') {
    return { updatedAction: action, newReceipt: null };
  }

  const seq = receipts.length + 1;
  const prevHash =
    receipts.length > 0 ? receipts[0].receiptHash : GENESIS_ZERO_SHA256;
  const digestSeed = diskProof?.diskSha256
    ? `${seq}|${action.id}|ACT|PERMIT|${prevHash}|${diskProof.diskSha256}`
    : `${seq}|${action.id}|ACT|PERMIT|${prevHash}|${action.artifactHash}`;
  const receiptHash = computeDeterministicHash(digestSeed);
  const executionMode: OutboxAction['executionMode'] = diskProof?.realizedPath
    ? 'DISK_SANDBOX'
    : 'WAL_ONLY';

  const newReceipt: ReceiptEntry = {
    id: `rcpt-${String(seq).padStart(4, '0')}`,
    sequence: seq,
    timestamp,
    taskId: action.id,
    station: 'ACT',
    verdict: 'PERMIT',
    reflexRule: 'BUILD',
    epistemicState: 'V',
    ihsanScore: 0.99,
    prevHash,
    receiptHash,
    sigAlg: 'ed25519-sim-v0.2',
    privacyClass: 'LOCAL_PROOF',
    evidenceLocality: 'LOCAL',
    blockFamily: 'OUTBOX_EXECUTE',
    summary: diskProof?.realizedPath
      ? `Steward authorized disk sandbox write "${action.title}" -> ${diskProof.realizedPath} (${diskProof.diskSha256?.slice(0, 19) ?? ''}...).`
      : `Steward authorized staged artifact "${action.title}" -> ${action.targetPath} (${action.artifactHash.slice(0, 19)}...).`,
  };

  return {
    updatedAction: {
      ...action,
      status: 'EXECUTED',
      updatedAt: timestamp,
      receiptHash,
      executionMode,
      diskRealizedPath: diskProof?.realizedPath ?? action.diskRealizedPath,
      diskSha256: diskProof?.diskSha256 ?? action.diskSha256,
      diskBytes: diskProof?.diskBytes ?? action.diskBytes,
    },
    newReceipt,
  };
}

export function rollbackOutboxAction(
  action: OutboxAction,
  receipts: ReceiptEntry[],
  timestamp: string
): {
  updatedAction: OutboxAction;
  newReceipt: ReceiptEntry | null;
} {
  if (action.status === 'ROLLED_BACK') {
    return { updatedAction: action, newReceipt: null };
  }

  const seq = receipts.length + 1;
  const prevHash =
    receipts.length > 0 ? receipts[0].receiptHash : GENESIS_ZERO_SHA256;
  const rollbackReceiptHash = computeDeterministicHash(
    `${seq}|${action.id}|GATE_CHECK|STOP|${prevHash}|ROLLBACK|${action.artifactHash}`
  );

  const newReceipt: ReceiptEntry = {
    id: `rcpt-${String(seq).padStart(4, '0')}`,
    sequence: seq,
    timestamp,
    taskId: action.id,
    station: 'GATE_CHECK',
    verdict: 'PERMIT',
    reflexRule: 'STOP',
    epistemicState: 'V',
    ihsanScore: 0.98,
    prevHash,
    receiptHash: rollbackReceiptHash,
    sigAlg: 'ed25519-sim-v0.2',
    privacyClass: 'LOCAL_PROOF',
    evidenceLocality: 'LOCAL',
    blockFamily: 'OUTBOX_ROLLBACK',
    summary: `Steward rolled back "${action.title}" (${action.diskRealizedPath || action.targetPath}) under Rule 04; prior workspace state restored cleanly.`,
  };

  return {
    updatedAction: {
      ...action,
      status: 'ROLLED_BACK',
      updatedAt: timestamp,
      rollbackReceiptHash,
    },
    newReceipt,
  };
}

export function synthesizeGroundedMissionWithVault(params: {
  query: string;
  docs: VaultDocument[];
  persona: BondedPersona;
  tasks: NodeTask[];
  receipts: ReceiptEntry[];
  providerId?: ModelProviderId;
  modelId?: string;
  customProfile?: import('../types/bizra.ts').ModelProfileSpec;
  remoteAnswerText?: string | null;
  piLoopPasses?: number;
  latencyMs?: number;
  timestamp: string;
}): {
  turn: AskTurn;
  vaultMatches: ScoredVaultChunk[];
  stagedAction: OutboxAction;
} {
  const modelProfile =
    params.customProfile ?? findModelProfile(params.modelId ?? 'cold-extractive');
  const providerId = params.providerId ?? modelProfile.providerId;
  const vaultMatches = searchVaultChunks(params.docs, params.query, 4);
  const baseTurn = decomposeAndSynthesizeCompoundAsk({
    query: params.query,
    persona: params.persona,
    tasks: params.tasks,
    receipts: params.receipts,
    timestamp: params.timestamp,
  });

  const vaultCitations: AskCitation[] = vaultMatches.map((chunk) => ({
    id: `cit-${chunk.chunkId}`,
    sourceRef: `vault:${chunk.filename}:L${chunk.lineStart}-${chunk.lineEnd} · ${chunk.docHash.slice(0, 15)}`,
    excerpt: chunk.text.replace(/\s+/g, ' ').slice(0, 180),
    snrScore: chunk.score,
    verified: true,
  }));

  const mergedCitations = [...vaultCitations, ...baseTurn.citations].slice(0, 8);
  const vaultSection =
    vaultMatches.length > 0
      ? `\n[USER VAULT EVIDENCE · ${vaultMatches.length} chunks matched]\n` +
        vaultMatches
          .map(
            (m) =>
              `• ${m.filename} (L${m.lineStart}-${m.lineEnd}, score ${m.score.toFixed(2)}): "${m.text.replace(/\s+/g, ' ').slice(0, 150)}"`
          )
          .join('\n')
      : '';

  const hasRemoteExplanation =
    typeof params.remoteAnswerText === 'string' &&
    params.remoteAnswerText.trim().length > 0;

  const provenanceLine = `[Model: ${modelProfile.label}${
    params.piLoopPasses && params.piLoopPasses > 1
      ? ` · Pi-Loop ${params.piLoopPasses}x Passes`
      : ''
  }${typeof params.latencyMs === 'number' ? ` · ${params.latencyMs}ms` : ''} · Cold Constitution: executedEffect=false]`;

  const combinedAnswer = hasRemoteExplanation
    ? `${provenanceLine}\n\n${params.remoteAnswerText!.trim()}${vaultSection}`
    : `${provenanceLine}\n\n${baseTurn.answer}${vaultSection}`;

  const slug = sha256HexRaw(`${params.query}|${params.timestamp}`).slice(0, 8);
  const artifactContent = [
    `# BIZRA Node0 Mission Action Brief (${slug})`,
    `- Query: ${params.query}`,
    `- Steward: ${params.persona.ownerHandle} (${params.persona.nodeName})`,
    `- Provider / Model: ${providerId} / ${modelProfile.runtimeModelTag}`,
    `- Cold Epistemic Verdict: ${baseTurn.verdict} (${baseTurn.epistemicState})`,
    `- Vault Chunks Cited: ${vaultMatches.length}`,
    '',
    '## Grounded Synthesis',
    hasRemoteExplanation ? params.remoteAnswerText!.trim() : baseTurn.answer,
    ...(vaultMatches.length > 0
      ? [
          '',
          '## Cited Local Vault Excerpts',
          ...vaultMatches.map(
            (m) =>
              `- **${m.filename} L${m.lineStart}-${m.lineEnd}** (${m.docHash}): ${m.text.replace(/\s+/g, ' ').slice(0, 220)}`
          ),
        ]
      : []),
  ].join('\n');

  const stagedAction = createStagedOutboxAction({
    title:
      params.query.trim().length > 52
        ? `${params.query.trim().slice(0, 49)}...`
        : params.query.trim() || 'Grounded Node0 Brief',
    kind: 'ACTION_BRIEF',
    targetPath: `outbox/mission-brief-${slug}.md`,
    blastRadius: 'Confined sandbox file inside workspace/outbox (0 external network calls)',
    reversibilityNote: '1-click Undo restores or removes the written file from disk and seals Rule-04 receipt.',
    artifactContent,
    sourceAskId: baseTurn.id,
    timestamp: params.timestamp,
  });

  const turn: AskTurn = {
    ...baseTurn,
    answer: combinedAnswer,
    citations: mergedCitations,
    epistemicState:
      vaultMatches.length > 0 && baseTurn.epistemicState === 'U'
        ? 'D'
        : baseTurn.epistemicState,
    providerId,
    modelId: modelProfile.id,
    piLoopPasses: params.piLoopPasses ?? 1,
    latencyMs: params.latencyMs,
    stagedOutboxId: stagedAction.id,
  };

  return {
    turn,
    vaultMatches,
    stagedAction,
  };
}
