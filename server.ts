import 'dotenv/config';
import { GoogleGenAI } from '@google/genai';
import express, { type Request, type Response } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  runMultiLensAudit,
  runRedTeamBattery,
  verifyReceiptWalChain,
} from './src/engine/auditHarness';
import { buildInitialFullState, upgradeNode0SeasonRelease } from './src/engine/demaLifecycle';
import { findModelProfile } from './src/engine/modelRouter';
import {
  buildGenesisRootEnvelope,
  CANON_TRUTH_LEDGER,
  CROSS_REPO_AUTHORITY_MAP,
  evaluateFlagshipGates,
  GALAXY_ZFOLD6_COMPANION,
  P0_TO_P11_ROADMAP,
  sealGenesisBlockZero,
} from './src/engine/genesisCanon';
import {
  evaluateMicroPermitSequence,
  reconcileCrashRecovery,
} from './src/engine/raslLifecycle';
import {
  CANDIDATE_RELEASE,
  INSTALL_TARGETS,
  type InstallTargetId,
  evaluateHostPreflight,
  generateInstallerScript,
  generateSha256SumsManifest,
  sanitizePosixToken,
} from './src/engine/installManifest';
import type { GenesisRootStateSnapshot, Node0FullState } from './src/types/bizra';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const STATE_DIR = path.resolve(__dirname, '.bizra-node0-state');
const STATE_FILE = path.join(STATE_DIR, 'node0-state.json');

interface PersistedEnvelope {
  version: number;
  updatedAt: string;
  state: Record<string, unknown> | null;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    Object.getPrototypeOf(value) === Object.prototype
  );
}

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function sanitizePlainValue(value: unknown, depth = 0): unknown {
  if (depth > 8) return null;
  if (value === null || typeof value === 'boolean' || typeof value === 'string') {
    return typeof value === 'string' && value.length > 65536
      ? value.slice(0, 65536)
      : value;
  }
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : 0;
  }
  if (Array.isArray(value)) {
    return value.slice(0, 500).map((item) => sanitizePlainValue(item, depth + 1));
  }
  if (typeof value === 'object') {
    const clean: Record<string, unknown> = Object.create(null);
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (FORBIDDEN_KEYS.has(key)) continue;
      clean[key] = sanitizePlainValue(val, depth + 1);
    }
    return clean;
  }
  return null;
}

function ensureStateDir(): void {
  if (!fs.existsSync(STATE_DIR)) {
    fs.mkdirSync(STATE_DIR, { recursive: true });
  }
}

function readPersistedState(): PersistedEnvelope {
  try {
    if (fs.existsSync(STATE_FILE)) {
      const raw = fs.readFileSync(STATE_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as PersistedEnvelope;
      if (parsed && isPlainObject(parsed)) {
        return parsed;
      }
    }
  } catch {
    // Recover cleanly if state file was partially written
  }
  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    state: null,
  };
}

function atomicWriteState(state: Record<string, unknown> | null): PersistedEnvelope {
  ensureStateDir();
  const safeState =
    state === null ? null : (sanitizePlainValue(state) as Record<string, unknown>);
  const envelope: PersistedEnvelope = {
    version: 1,
    updatedAt: new Date().toISOString(),
    state: safeState,
  };
  const nonce = crypto.randomBytes(6).toString('hex');
  const tmpFile = `${STATE_FILE}.tmp.${process.pid}.${nonce}`;
  fs.writeFileSync(tmpFile, JSON.stringify(envelope, null, 2), 'utf-8');
  fs.renameSync(tmpFile, STATE_FILE);
  return envelope;
}

function resolveEffectiveState(raw: Record<string, unknown> | null): Node0FullState {
  const baseline = buildInitialFullState();
  if (!raw || !isPlainObject(raw)) {
    return baseline;
  }
  const candidate = raw as Partial<Node0FullState>;
  const onboarding = candidate.onboarding ?? baseline.onboarding;
  const persona = candidate.persona ?? baseline.persona;
  const genesisRoot: GenesisRootStateSnapshot =
    candidate.genesisRoot && isPlainObject(candidate.genesisRoot)
      ? (candidate.genesisRoot as GenesisRootStateSnapshot)
      : buildGenesisRootEnvelope({
          ownerHandle: persona.ownerHandle,
          nodeName: persona.nodeName,
          hardwareLabel: persona.hostHardware,
          companionModel: persona.companionDevice ?? GALAXY_ZFOLD6_COMPANION.model,
          consumed: Boolean(onboarding.checklist?.genesisSealed),
          sealedAt: onboarding.completedAt ?? null,
        });

  return {
    version: 1,
    onboarding,
    persona,
    tasks:
      Array.isArray(candidate.tasks) && candidate.tasks.length > 0
        ? candidate.tasks
        : baseline.tasks,
    receipts: Array.isArray(candidate.receipts)
      ? candidate.receipts
      : baseline.receipts,
    gateInput: candidate.gateInput ?? baseline.gateInput,
    model: candidate.model ?? baseline.model,
    askHistory: Array.isArray(candidate.askHistory)
      ? candidate.askHistory
      : baseline.askHistory,
    genesisRoot,
    vaultDocuments: Array.isArray(candidate.vaultDocuments)
      ? candidate.vaultDocuments
      : baseline.vaultDocuments,
    outboxActions: Array.isArray(candidate.outboxActions)
      ? candidate.outboxActions
      : baseline.outboxActions,
    selectedModelId:
      typeof candidate.selectedModelId === 'string' && candidate.selectedModelId.trim()
        ? candidate.selectedModelId
        : baseline.selectedModelId,
  };
}

function computeServerHash(payload: string): string {
  const digest = crypto.createHash('sha256').update(payload, 'utf8').digest('hex');
  return `sha256:${digest}`;
}

function getFixedOllamaBaseUrl(): string {
  const raw = process.env.OLLAMA_BASE_URL?.trim();
  return raw && /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/i.test(raw)
    ? raw.replace(/\/+$/, '')
    : 'http://127.0.0.1:11434';
}

function getFixedLlamaCppBaseUrl(): string {
  const raw = process.env.LLAMACPP_BASE_URL?.trim();
  return raw && /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/i.test(raw)
    ? raw.replace(/\/+$/, '')
    : 'http://127.0.0.1:8080';
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number
): Promise<globalThis.Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    const envelope = readPersistedState();
    const effective = resolveEffectiveState(envelope.state);

    res.json({
      status: 'healthy',
      service: 'bizra-node0-dema',
      storage: 'atomic-wal-json',
      uptimeSec: Math.round(process.uptime()),
      updatedAt: envelope.updatedAt,
      onboardingCompleted: Boolean(effective.onboarding?.completed),
      genesisSealed: Boolean(effective.genesisRoot?.genesis_authority?.consumed),
      personaName: effective.persona?.name ?? 'DEMA',
      bondStatus: effective.persona?.bondStatus ?? 'PROVISIONAL',
      temperament: effective.persona?.temperament ?? 'CONSTITUTIONAL',
      receiptCount: effective.receipts.length,
      receiptHead: effective.receipts[0]?.receiptHash ?? 'sha256:seed',
      verifiedTaskCount: effective.tasks.filter((t) => t.status === 'VERIFIED').length,
      totalTaskCount: effective.tasks.length,
    });
  });

  app.get('/api/audit/self-check', (_req: Request, res: Response) => {
    const envelope = readPersistedState();
    const effective = resolveEffectiveState(envelope.state);
    const report = runMultiLensAudit({
      model: effective.model,
      tasks: effective.tasks,
      receipts: effective.receipts,
      gateInput: effective.gateInput,
      persona: effective.persona,
      onboarding: effective.onboarding,
    });

    ensureStateDir();
    let storageHealthy = false;
    try {
      fs.accessSync(STATE_DIR, fs.constants.W_OK);
      storageHealthy = true;
    } catch {
      storageHealthy = false;
    }

    const bunLockPresent = fs.existsSync(path.resolve(__dirname, 'bun.lock'));

    res.json({
      checkedAt: new Date().toISOString(),
      storageHealthy,
      bunLockPresent,
      nodeName: effective.persona.nodeName,
      bondStatus: effective.persona.bondStatus,
      report,
    });
  });

  app.get('/api/node0/state', (_req: Request, res: Response) => {
    const envelope = readPersistedState();
    res.json(envelope);
  });

  app.post('/api/node0/state', (req: Request, res: Response) => {
    const body = req.body as { state?: unknown } | undefined;
    if (!body || !isPlainObject(body.state)) {
      res.status(400).json({ error: 'Invalid state payload: expected plain object.' });
      return;
    }
    const saved = atomicWriteState(body.state);
    res.json(saved);
  });

  app.post('/api/node0/onboarding', (req: Request, res: Response) => {
    const body = (isPlainObject(req.body) ? req.body : {}) as {
      ownerHandle?: unknown;
      nodeName?: unknown;
      personaName?: unknown;
      temperament?: unknown;
      voiceMode?: unknown;
      covenantSigned?: unknown;
      state?: unknown;
    };

    const ownerHandle =
      typeof body.ownerHandle === 'string' ? body.ownerHandle.trim() : '';
    const nodeName =
      typeof body.nodeName === 'string' ? body.nodeName.trim() : '';
    const personaName =
      typeof body.personaName === 'string' ? body.personaName.trim() : '';

    if (
      !ownerHandle ||
      !nodeName ||
      !personaName ||
      ownerHandle.length > 80 ||
      nodeName.length > 80 ||
      personaName.length > 80 ||
      body.covenantSigned !== true
    ) {
      res.status(400).json({
        error:
          'Onboarding requires bounded ownerHandle, nodeName, personaName (<= 80 chars), and signed covenant.',
      });
      return;
    }

    const bondDigest = computeServerHash(
      `SERVER_BOND|${ownerHandle}|${nodeName}|${personaName}`
    );

    if (isPlainObject(body.state)) {
      const saved = atomicWriteState(body.state);
      res.json({ ok: true, bondDigest, envelope: saved });
      return;
    }

    res.json({ ok: true, bondDigest });
  });

  app.post('/api/node0/reset', (_req: Request, res: Response) => {
    const saved = atomicWriteState(null);
    res.json({ ok: true, envelope: saved });
  });

  app.get('/api/canon/reference', (_req: Request, res: Response) => {
    const envelope = readPersistedState();
    const effective = resolveEffectiveState(envelope.state);
    const wal = verifyReceiptWalChain(effective.receipts);
    const rt = runRedTeamBattery(effective.tasks);
    const genesisRoot =
      effective.genesisRoot ??
      buildGenesisRootEnvelope({
        ownerHandle: effective.persona.ownerHandle,
        nodeName: effective.persona.nodeName,
        hardwareLabel: effective.persona.hostHardware,
        companionModel: GALAXY_ZFOLD6_COMPANION.model,
        consumed: Boolean(effective.onboarding.checklist.genesisSealed),
        sealedAt: effective.onboarding.completedAt,
      });

    const flagshipGates = evaluateFlagshipGates({
      tasks: effective.tasks,
      onboardingCompleted: effective.onboarding.completed,
      genesisSealed: Boolean(genesisRoot.genesis_authority.consumed),
      walIntact: wal.intact,
      redTeamAllPassed: rt.every((item) => item.defended),
    });

    res.json({
      schema: 'bizra.master_reference.v1',
      crossRepoAuthorityMap: CROSS_REPO_AUTHORITY_MAP,
      truthLedger: CANON_TRUTH_LEDGER,
      roadmap: P0_TO_P11_ROADMAP,
      genesisRoot,
      flagshipGates,
      companionDevice: GALAXY_ZFOLD6_COMPANION,
    });
  });

  app.post('/api/genesis/seal', (req: Request, res: Response) => {
    const envelope = readPersistedState();
    const effective = resolveEffectiveState(envelope.state);
    const existingEnvelope =
      effective.genesisRoot ??
      buildGenesisRootEnvelope({
        ownerHandle: effective.persona.ownerHandle,
        nodeName: effective.persona.nodeName,
        hardwareLabel: effective.persona.hostHardware,
        companionModel: effective.persona.companionDevice ?? GALAXY_ZFOLD6_COMPANION.model,
        consumed: false,
        sealedAt: null,
      });

    const rawBody = isPlainObject(req.body) ? req.body : {};
    const requestedTimestamp =
      typeof rawBody.timestamp === 'string' && rawBody.timestamp.trim().length > 0 && rawBody.timestamp.length <= 64
        ? rawBody.timestamp.trim()
        : new Date().toISOString();

    const sealResult = sealGenesisBlockZero({
      existingEnvelope,
      timestamp: requestedTimestamp,
    });

    if (!sealResult.ok) {
      res.status(sealResult.errorCode === 'GENESIS_AUTHORITY_CONSUMED' ? 409 : 400).json(sealResult);
      return;
    }

    const updatedState: Node0FullState = {
      ...effective,
      onboarding: {
        ...effective.onboarding,
        checklist: {
          ...effective.onboarding.checklist,
          genesisSealed: true,
        },
      },
      genesisRoot: sealResult.envelope,
    };

    const saved = atomicWriteState(updatedState as unknown as Record<string, unknown>);
    res.json({
      ok: true,
      result: sealResult,
      envelope: saved,
    });
  });

  app.post('/api/rasl/k7-reserve', (req: Request, res: Response) => {
    const body = isPlainObject(req.body) ? req.body : {};
    const targetSubjectId =
      typeof body.targetSubjectId === 'string' && body.targetSubjectId.trim()
        ? body.targetSubjectId.trim().slice(0, 64)
        : 'CUTOVER-118';
    const observedSubjectId =
      typeof body.observedSubjectId === 'string'
        ? body.observedSubjectId.trim().slice(0, 64)
        : targetSubjectId;
    const contenderCount =
      typeof body.contenderCount === 'number' && Number.isFinite(body.contenderCount)
        ? Math.max(1, Math.min(16, Math.round(body.contenderCount)))
        : 8;

    const evalResult = evaluateMicroPermitSequence({
      targetSubjectId,
      observedSubjectId,
      sourceCommit: CANDIDATE_RELEASE.candidateSha,
      contentHash:
        typeof body.contentHash === 'string' || body.contentHash === null
          ? (body.contentHash as string | null)
          : 'sha256:8f619f7e8f619f7e8f619f7e8f619f7e8f619f7e8f619f7e8f619f7e8f619f7e',
      observationTimestamp:
        typeof body.observationTimestamp === 'string' || body.observationTimestamp === null
          ? (body.observationTimestamp as string | null)
          : new Date().toISOString(),
      nowTimestamp: new Date().toISOString(),
      ttlHours: 24,
      observationPassed: body.observationPassed !== false,
      contradictorySignals: Boolean(body.contradictorySignals),
      consentGranted: body.consentGranted !== false,
      grantRevoked: Boolean(body.grantRevoked),
      externalWriteLeakDetected: Boolean(body.externalWriteLeakDetected),
      requestedCostUsd:
        typeof body.requestedCostUsd === 'number' ? body.requestedCostUsd : 1,
      budgetCapUsd:
        typeof body.budgetCapUsd === 'number' ? body.budgetCapUsd : 10,
      incidentActive: Boolean(body.incidentActive),
      gpuTempCelsius:
        body.gpuTempCelsius === null
          ? null
          : typeof body.gpuTempCelsius === 'number'
            ? body.gpuTempCelsius
            : 68,
      contenderIds: Array.from(
        { length: contenderCount },
        (_, idx) => `contender-${String(idx + 1).padStart(2, '0')}`
      ),
    });

    const recovery = reconcileCrashRecovery({
      phase: body.crashPhase === 'PRE_EFFECT' ? 'PRE_EFFECT' : 'POST_EFFECT',
      expectedArtifactHash:
        'sha256:8f619f7e8f619f7e8f619f7e8f619f7e8f619f7e8f619f7e8f619f7e8f619f7e',
      observedArtifactHash:
        body.crashHashMismatch === true
          ? 'sha256:0000mismatch'
          : 'sha256:8f619f7e8f619f7e8f619f7e8f619f7e8f619f7e8f619f7e8f619f7e8f619f7e',
    });

    res.json({
      evaluatedAt: new Date().toISOString(),
      evalResult,
      recovery,
    });
  });

  app.post('/api/rasl/season-migrate', (req: Request, res: Response) => {
    const body = isPlainObject(req.body) ? req.body : {};
    const envelope = readPersistedState();
    const effective = resolveEffectiveState(envelope.state);

    const fromCommit =
      typeof body.fromCommit === 'string' && body.fromCommit.trim()
        ? sanitizePosixToken(body.fromCommit.trim(), CANDIDATE_RELEASE.previousSha)
        : CANDIDATE_RELEASE.previousSha;
    const toCommit =
      typeof body.toCommit === 'string' && body.toCommit.trim()
        ? sanitizePosixToken(body.toCommit.trim(), CANDIDATE_RELEASE.candidateSha)
        : CANDIDATE_RELEASE.candidateSha;

    const migrated = upgradeNode0SeasonRelease({
      persona: effective.persona,
      onboarding: effective.onboarding,
      askHistory: effective.askHistory,
      fromCommit,
      toCommit,
      timestamp: new Date().toISOString(),
    });

    const updatedState: Node0FullState = {
      ...effective,
      persona: migrated.revalidationPersona,
      onboarding: migrated.revalidationOnboarding,
      askHistory: migrated.preservedAskHistory,
      seasonMigration: migrated.migration,
    };
    const saved = atomicWriteState(updatedState as unknown as Record<string, unknown>);

    res.json({
      ok: true,
      migration: migrated.migration,
      envelope: saved,
    });
  });

  app.get('/api/releases', (_req: Request, res: Response) => {
    const envelope = readPersistedState();
    const bundleDigest = computeServerHash(
      JSON.stringify({ updatedAt: envelope.updatedAt, hasState: Boolean(envelope.state) })
    );
    res.json({
      release: CANDIDATE_RELEASE,
      targets: INSTALL_TARGETS,
      downloads: [
        {
          id: 'installer',
          filename: 'bizra-node0-install.sh',
          url: '/api/download/installer.sh',
          sizeLabel: '2.1 KB',
          digest: 'sha256:8f619f7e-bootstrap',
        },
        {
          id: 'sha256sums',
          filename: 'SHA256SUMS-8f619f7e.txt',
          url: '/api/download/SHA256SUMS',
          sizeLabel: '1.2 KB',
          digest: CANDIDATE_RELEASE.manifestDigest,
        },
        {
          id: 'spec-bundle',
          filename: 'bizra-node0-bundle-8f619f7e.json',
          url: '/api/download/spec-bundle.json',
          sizeLabel: 'Live WAL + Spec',
          digest: `${bundleDigest.slice(0, 23)}...`,
        },
      ],
      persistedUpdatedAt: envelope.updatedAt,
    });
  });

  app.post('/api/install/verify-host', (req: Request, res: Response) => {
    const body = (isPlainObject(req.body) ? req.body : {}) as {
      ramGb?: unknown;
      vramGb?: unknown;
      freeDiskGb?: unknown;
      enableHaru4b?: unknown;
      currentBinary?: unknown;
    };

    const safeBinary = sanitizePosixToken(
      typeof body.currentBinary === 'string' ? body.currentBinary : undefined,
      CANDIDATE_RELEASE.previousSha
    );

    const result = evaluateHostPreflight({
      ramGb:
        typeof body.ramGb === 'number' && Number.isFinite(body.ramGb)
          ? body.ramGb
          : 128,
      vramGb:
        typeof body.vramGb === 'number' && Number.isFinite(body.vramGb)
          ? body.vramGb
          : 16,
      freeDiskGb:
        typeof body.freeDiskGb === 'number' && Number.isFinite(body.freeDiskGb)
          ? body.freeDiskGb
          : 412,
      enableHaru4b: Boolean(body.enableHaru4b ?? true),
      currentBinary: safeBinary,
    });

    res.json(result);
  });

  app.get('/api/download/installer.sh', (req: Request, res: Response) => {
    const targetParam = String(req.query.target ?? 'linux-titan') as InstallTargetId;
    const validTarget = INSTALL_TARGETS.some((t) => t.id === targetParam)
      ? targetParam
      : 'linux-titan';
    const haru = req.query.haru !== 'false';
    const envelope = readPersistedState();
    const state = envelope.state as { persona?: { nodeName?: string } } | null;

    const script = generateInstallerScript({
      targetId: validTarget,
      nodeName: sanitizePosixToken(state?.persona?.nodeName, 'Bizra-Node0'),
      enableHaru4b: haru,
    });

    res.setHeader('Content-Type', 'text/x-shellscript; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="bizra-node0-install.sh"'
    );
    res.send(script);
  });

  app.get('/api/download/SHA256SUMS', (_req: Request, res: Response) => {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="SHA256SUMS-8f619f7e.txt"'
    );
    res.send(generateSha256SumsManifest());
  });

  app.get('/api/download/spec-bundle.json', (_req: Request, res: Response) => {
    const envelope = readPersistedState();
    const bundle = {
      release: CANDIDATE_RELEASE,
      targets: INSTALL_TARGETS,
      exportedAt: new Date().toISOString(),
      node0State: envelope.state,
    };
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="bizra-node0-bundle-8f619f7e.json"'
    );
    res.send(JSON.stringify(bundle, null, 2));
  });

  app.get('/api/providers/status', async (_req: Request, res: Response) => {
    const ollamaEndpoint = getFixedOllamaBaseUrl();
    const llamacppEndpoint = getFixedLlamaCppBaseUrl();

    let localOllamaReachable = false;
    let localOllamaModels: string[] = [];
    try {
      const tagRes = await fetchWithTimeout(
        `${ollamaEndpoint}/api/tags`,
        { method: 'GET' },
        700
      );
      if (tagRes.ok) {
        const parsed = (await tagRes.json()) as { models?: { name?: string }[] };
        localOllamaReachable = true;
        if (Array.isArray(parsed.models)) {
          localOllamaModels = parsed.models
            .map((m) => (typeof m.name === 'string' ? m.name : ''))
            .filter(Boolean)
            .slice(0, 16);
        }
      }
    } catch {
      localOllamaReachable = false;
    }

    let localLlamaCppReachable = false;
    try {
      const healthRes = await fetchWithTimeout(
        `${llamacppEndpoint}/health`,
        { method: 'GET' },
        700
      );
      localLlamaCppReachable = healthRes.ok;
    } catch {
      localLlamaCppReachable = false;
    }

    res.json({
      checkedAt: new Date().toISOString(),
      localOllamaReachable,
      localOllamaEndpoint: ollamaEndpoint,
      localOllamaModels,
      localLlamaCppReachable,
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      openaiConfigured: Boolean(process.env.OPENAI_API_KEY?.trim()),
      anthropicConfigured: Boolean(process.env.ANTHROPIC_API_KEY?.trim()),
      openrouterConfigured: Boolean(process.env.OPENROUTER_API_KEY?.trim()),
    });
  });

  app.post('/api/mission/synthesize', async (req: Request, res: Response) => {
    const body = (isPlainObject(req.body) ? req.body : {}) as {
      query?: unknown;
      modelId?: unknown;
      usePiLoop?: unknown;
      language?: unknown;
      vaultChunks?: unknown;
    };

    const query = typeof body.query === 'string' ? body.query.trim() : '';
    if (!query || query.length > 2000) {
      res.status(400).json({
        ok: false,
        code: 'INVALID_QUERY',
        detail: 'Query must be between 1 and 2000 characters.',
      });
      return;
    }

    const requestedModelId =
      typeof body.modelId === 'string' && body.modelId.trim()
        ? body.modelId.trim()
        : 'cold-extractive';
    const profile = findModelProfile(requestedModelId);
    const usePiLoop = Boolean(body.usePiLoop) && profile.supportsPiLoopAdapter;
    const replyLang = body.language === 'ar' ? 'Arabic (Modern Standard Arabic)' : 'English';

    const safeChunks = Array.isArray(body.vaultChunks)
      ? body.vaultChunks
          .slice(0, 6)
          .map((item) => {
            if (!isPlainObject(item)) return null;
            const filename =
              typeof item.filename === 'string' ? item.filename.slice(0, 80) : 'doc';
            const lineStart =
              typeof item.lineStart === 'number' ? item.lineStart : 1;
            const lineEnd = typeof item.lineEnd === 'number' ? item.lineEnd : 1;
            const text =
              typeof item.text === 'string' ? item.text.slice(0, 1200) : '';
            return `[${filename} L${lineStart}-${lineEnd}] ${text}`;
          })
          .filter((x): x is string => Boolean(x))
      : [];

    if (profile.providerId === 'cold-extractive') {
      res.json({
        ok: true,
        providerId: profile.providerId,
        modelId: profile.id,
        modelTag: profile.runtimeModelTag,
        piLoopPasses: 1,
        answerText: null,
      });
      return;
    }

    const systemInstruction = [
      'You are DEMA, Sovereign Node0 Guardian Assistant on MSI Titan 18 HX.',
      'CONSTITUTIONAL RULE (Cold Constitution decides, Warm Model explains):',
      '- Never claim any external side effect occurred (executedEffect is always false until the human clicks Authorize in Staged Outbox).',
      '- Ground every technical or factual statement strictly in the user Vault excerpts supplied below or clearly label gaps as UNKNOWN.',
      `- Respond clearly in ${replyLang}, concise and structured with concrete next steps.`,
    ].join('\n');

    const groundedUserPrompt = [
      `User Request: ${query}`,
      '',
      safeChunks.length > 0
        ? `User Local Vault Excerpts (${safeChunks.length} matched chunks):\n${safeChunks.join('\n\n')}`
        : 'User Local Vault Excerpts: No matching document chunks uploaded yet.',
    ].join('\n');

    try {
      if (profile.providerId === 'local-ollama') {
        const endpoint = getFixedOllamaBaseUrl();
        const pass1Res = await fetchWithTimeout(
          `${endpoint}/api/chat`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              model: profile.runtimeModelTag,
              stream: false,
              messages: [
                { role: 'system', content: systemInstruction },
                { role: 'user', content: groundedUserPrompt },
              ],
            }),
          },
          25000
        );

        if (!pass1Res.ok) {
          const errText = await pass1Res.text();
          res.status(502).json({
            ok: false,
            code: 'OLLAMA_MODEL_ERROR',
            detail: `Ollama returned ${pass1Res.status}: ${errText.slice(0, 220)}`,
            pullCommand: profile.pullCommand,
          });
          return;
        }

        const pass1Json = (await pass1Res.json()) as {
          message?: { content?: string };
        };
        let answerText = pass1Json.message?.content?.trim() ?? '';
        let piLoopPasses = 1;

        if (usePiLoop && answerText) {
          const pass2Res = await fetchWithTimeout(
            `${endpoint}/api/chat`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                model: profile.runtimeModelTag,
                stream: false,
                messages: [
                  { role: 'system', content: systemInstruction },
                  { role: 'user', content: groundedUserPrompt },
                  { role: 'assistant', content: answerText },
                  {
                    role: 'user',
                    content:
                      'Pi-Loop Pass 2 (Recursive Self-Critique): Verify every claim against the Vault excerpts above, strip any unsupported speculation under ZANN_ZERO, and refine into a sharper final brief.',
                  },
                ],
              }),
            },
            25000
          );
          if (pass2Res.ok) {
            const pass2Json = (await pass2Res.json()) as {
              message?: { content?: string };
            };
            if (pass2Json.message?.content?.trim()) {
              answerText = pass2Json.message.content.trim();
              piLoopPasses = 2;
            }
          }
        }

        res.json({
          ok: true,
          providerId: profile.providerId,
          modelId: profile.id,
          modelTag: profile.runtimeModelTag,
          piLoopPasses,
          answerText,
        });
        return;
      }

      if (profile.providerId === 'local-llamacpp') {
        const endpoint = getFixedLlamaCppBaseUrl();
        const llamaRes = await fetchWithTimeout(
          `${endpoint}/v1/chat/completions`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              model: profile.runtimeModelTag,
              messages: [
                { role: 'system', content: systemInstruction },
                { role: 'user', content: groundedUserPrompt },
              ],
            }),
          },
          25000
        );

        if (!llamaRes.ok) {
          const errText = await llamaRes.text();
          res.status(502).json({
            ok: false,
            code: 'LLAMACPP_MODEL_ERROR',
            detail: `llama.cpp returned ${llamaRes.status}: ${errText.slice(0, 220)}`,
            pullCommand: profile.pullCommand,
          });
          return;
        }

        const parsed = (await llamaRes.json()) as {
          choices?: { message?: { content?: string } }[];
        };
        res.json({
          ok: true,
          providerId: profile.providerId,
          modelId: profile.id,
          modelTag: profile.runtimeModelTag,
          piLoopPasses: 1,
          answerText: parsed.choices?.[0]?.message?.content?.trim() ?? '',
        });
        return;
      }

      if (profile.providerId === 'gemini') {
        const apiKey = process.env.GEMINI_API_KEY?.trim();
        if (!apiKey) {
          res.status(400).json({
            ok: false,
            code: 'MISSING_ENV_KEY',
            envVar: 'GEMINI_API_KEY',
            detail:
              'GEMINI_API_KEY is not configured in server environment secrets (Settings > Secrets). Choose a local model or Cold Extractive Engine, or configure GEMINI_API_KEY.',
          });
          return;
        }

        const ai = new GoogleGenAI({
          apiKey,
          httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
        });
        const response = await ai.models.generateContent({
          model: profile.runtimeModelTag || 'gemini-4-hydrogen',
          contents: groundedUserPrompt,
          config: { systemInstruction },
        });

        res.json({
          ok: true,
          providerId: 'gemini',
          modelId: profile.id,
          modelTag: profile.runtimeModelTag,
          piLoopPasses: 1,
          answerText: (response.text ?? '').trim(),
        });
        return;
      }

      if (profile.providerId === 'openai' || profile.providerId === 'openrouter') {
        const envName =
          profile.providerId === 'openai' ? 'OPENAI_API_KEY' : 'OPENROUTER_API_KEY';
        const apiKey = process.env[envName]?.trim();
        if (!apiKey) {
          res.status(400).json({
            ok: false,
            code: 'MISSING_ENV_KEY',
            envVar: envName,
            detail: `${envName} is not configured on the server.`,
          });
          return;
        }
        const apiUrl =
          profile.providerId === 'openai'
            ? 'https://api.openai.com/v1/chat/completions'
            : 'https://openrouter.ai/api/v1/chat/completions';

        const upstream = await fetchWithTimeout(
          apiUrl,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${apiKey}`,
            },
            body: JSON.stringify({
              model: profile.runtimeModelTag,
              messages: [
                { role: 'system', content: systemInstruction },
                { role: 'user', content: groundedUserPrompt },
              ],
            }),
          },
          25000
        );
        if (!upstream.ok) {
          const errText = await upstream.text();
          res.status(502).json({
            ok: false,
            code: 'FRONTIER_UPSTREAM_ERROR',
            detail: `${profile.providerId} returned ${upstream.status}: ${errText.slice(0, 220)}`,
          });
          return;
        }
        const parsed = (await upstream.json()) as {
          choices?: { message?: { content?: string } }[];
        };
        res.json({
          ok: true,
          providerId: profile.providerId,
          modelId: profile.id,
          modelTag: profile.runtimeModelTag,
          piLoopPasses: 1,
          answerText: parsed.choices?.[0]?.message?.content?.trim() ?? '',
        });
        return;
      }

      if (profile.providerId === 'anthropic') {
        const apiKey = process.env.ANTHROPIC_API_KEY?.trim();
        if (!apiKey) {
          res.status(400).json({
            ok: false,
            code: 'MISSING_ENV_KEY',
            envVar: 'ANTHROPIC_API_KEY',
            detail: 'ANTHROPIC_API_KEY is not configured on the server.',
          });
          return;
        }
        const upstream = await fetchWithTimeout(
          'https://api.anthropic.com/v1/messages',
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-api-key': apiKey,
              'anthropic-version': '2023-06-01',
            },
            body: JSON.stringify({
              model: profile.runtimeModelTag,
              max_tokens: 1024,
              system: systemInstruction,
              messages: [{ role: 'user', content: groundedUserPrompt }],
            }),
          },
          25000
        );
        if (!upstream.ok) {
          const errText = await upstream.text();
          res.status(502).json({
            ok: false,
            code: 'FRONTIER_UPSTREAM_ERROR',
            detail: `anthropic returned ${upstream.status}: ${errText.slice(0, 220)}`,
          });
          return;
        }
        const parsed = (await upstream.json()) as {
          content?: { text?: string }[];
        };
        res.json({
          ok: true,
          providerId: 'anthropic',
          modelId: profile.id,
          modelTag: profile.runtimeModelTag,
          piLoopPasses: 1,
          answerText: parsed.content?.[0]?.text?.trim() ?? '',
        });
        return;
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Local or upstream runtime unavailable';
      res.status(503).json({
        ok: false,
        code:
          profile.locality === 'LOCAL_EDGE'
            ? 'LOCAL_DAEMON_UNREACHABLE'
            : 'FRONTIER_UPSTREAM_ERROR',
        detail: `${profile.label} unreachable (${message}). Ensure Ollama / llama.cpp is running locally or switch to Cold Extractive Engine.`,
        pullCommand: profile.pullCommand,
      });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BIZRA Node0 + DEMA server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start BIZRA Node0 server:', err);
  process.exit(1);
});
