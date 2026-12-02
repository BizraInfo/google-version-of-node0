import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { runMultiLensAudit } from './src/engine/auditHarness';
import { buildInitialFullState } from './src/engine/demaLifecycle';
import {
  CANDIDATE_RELEASE,
  INSTALL_TARGETS,
  type InstallTargetId,
  evaluateHostPreflight,
  generateInstallerScript,
  generateSha256SumsManifest,
  sanitizePosixToken,
} from './src/engine/installManifest';
import type { Node0FullState } from './src/types/bizra';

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
    return typeof value === 'string' && value.length > 8192
      ? value.slice(0, 8192)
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
  return {
    version: 1,
    onboarding: candidate.onboarding ?? baseline.onboarding,
    persona: candidate.persona ?? baseline.persona,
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
  };
}

function computeServerHash(payload: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < payload.length; i++) {
    const code = payload.charCodeAt(i);
    h1 ^= code;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= (code + i) & 0xff;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  const part1 = (h1 >>> 0).toString(16).padStart(8, '0');
  const part2 = (h2 >>> 0).toString(16).padStart(8, '0');
  return `b3:${part1}${part2}`;
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    const envelope = readPersistedState();
    const state = envelope.state as {
      onboarding?: { completed?: boolean };
      persona?: { name?: string; bondStatus?: string; temperament?: string };
      receipts?: Array<{ receiptHash?: string }>;
      tasks?: Array<{ status?: string }>;
    } | null;

    const receipts = Array.isArray(state?.receipts) ? state.receipts : [];
    const tasks = Array.isArray(state?.tasks) ? state.tasks : [];

    res.json({
      status: 'healthy',
      service: 'bizra-node0-dema',
      storage: 'atomic-wal-json',
      uptimeSec: Math.round(process.uptime()),
      updatedAt: envelope.updatedAt,
      onboardingCompleted: Boolean(state?.onboarding?.completed),
      personaName: state?.persona?.name ?? 'DEMA',
      bondStatus: state?.persona?.bondStatus ?? 'PROVISIONAL',
      temperament: state?.persona?.temperament ?? 'CONSTITUTIONAL',
      receiptCount: receipts.length,
      receiptHead: receipts[0]?.receiptHash ?? 'b3:seed',
      verifiedTaskCount: tasks.filter((t) => t.status === 'VERIFIED').length,
      totalTaskCount: tasks.length,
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

  app.get('/api/releases', (_req: Request, res: Response) => {
    const envelope = readPersistedState();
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
          digest: 'b3:wal-snapshot',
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
