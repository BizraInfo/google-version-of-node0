import 'dotenv/config';
import { GoogleGenAI } from '@google/genai';
import express, { type NextFunction, type Request, type Response } from 'express';
import { execFile } from 'child_process';
import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { promisify } from 'util';
import {
  runMultiLensAudit,
  runRedTeamBattery,
  verifyReceiptWalChain,
} from './src/engine/auditHarness.ts';
import { buildInitialFullState, upgradeNode0SeasonRelease } from './src/engine/demaLifecycle.ts';
import {
  evaluateSubscriptionQuota,
  findModelProfile,
  sanitizeLoopbackBridgeUrl,
} from './src/engine/modelRouter.ts';
import {
  buildGenesisRootEnvelope,
  CANON_TRUTH_LEDGER,
  CROSS_REPO_AUTHORITY_MAP,
  evaluateFlagshipGates,
  GALAXY_ZFOLD6_COMPANION,
  P0_TO_P11_ROADMAP,
  sealGenesisBlockZero,
} from './src/engine/genesisCanon.ts';
import {
  evaluateMicroPermitSequence,
  reconcileCrashRecovery,
} from './src/engine/raslLifecycle.ts';
import {
  CANDIDATE_RELEASE,
  INSTALL_TARGETS,
  type InstallTargetId,
  evaluateHostPreflight,
  generateInstallerScript,
  generateSha256SumsManifest,
  sanitizePosixToken,
} from './src/engine/installManifest.ts';
import type {
  GenesisRootStateSnapshot,
  HostTelemetrySnapshot,
  ModelProfileSpec,
  Node0FullState,
  SubscriptionCliBinary,
  SubscriptionCliBridgeStatus,
  SubscriptionUsageRecord,
} from './src/types/bizra.ts';

const execFileAsync = promisify(execFile);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const STATE_DIR = path.resolve(__dirname, '.bizra-node0-state');
const WORKSPACES_ROOT = path.join(STATE_DIR, 'workspaces');
const DEFAULT_WORKSPACE_ID = 'node0-default';
const COOKIE_SECRET =
  process.env.BIZRA_SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');

interface PersistedEnvelope {
  version: number;
  workspaceId: string;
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
    return typeof value === 'string' && value.length > 131072
      ? value.slice(0, 131072)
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

function ensureDir(dirPath: string): void {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

function signWorkspaceId(wsId: string): string {
  const sig = crypto
    .createHmac('sha256', COOKIE_SECRET)
    .update(wsId)
    .digest('hex')
    .slice(0, 24);
  return `${wsId}.${sig}`;
}

function verifySignedWorkspaceToken(rawToken: string): string | null {
  const idx = rawToken.lastIndexOf('.');
  if (idx <= 0) return null;
  const wsId = rawToken.slice(0, idx);
  const sig = rawToken.slice(idx + 1);
  if (!/^[A-Za-z0-9_-]{6,48}$/.test(wsId) || !/^[a-f0-9]{24}$/.test(sig)) {
    return null;
  }
  const expected = signWorkspaceId(wsId).slice(wsId.length + 1);
  if (crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) {
    return wsId;
  }
  return null;
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = Object.create(null);
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const eq = part.indexOf('=');
    if (eq <= 0) continue;
    const key = part.slice(0, eq).trim();
    const val = decodeURIComponent(part.slice(eq + 1).trim());
    if (!FORBIDDEN_KEYS.has(key)) {
      out[key] = val;
    }
  }
  return out;
}

function resolveWorkspaceId(req: Request, res: Response): string {
  const headerWs = req.header('x-bizra-workspace');
  if (headerWs && /^[A-Za-z0-9_-]{6,48}$/.test(headerWs)) {
    return headerWs;
  }

  const cookies = parseCookies(req.header('cookie'));
  const token = cookies.bizra_ws;
  if (token) {
    const verified = verifySignedWorkspaceToken(token);
    if (verified) return verified;
  }

  // Browser visitors get an isolated workspace cookie automatically so public visits don't collide
  const ua = req.header('user-agent') ?? '';
  const looksLikeBrowser =
    Boolean(req.header('sec-fetch-site')) ||
    ua.includes('Mozilla/') ||
    ua.includes('Chrome/') ||
    ua.includes('Safari/');

  if (looksLikeBrowser) {
    const newWsId = `ws-${crypto.randomBytes(6).toString('hex')}`;
    const signed = signWorkspaceId(newWsId);
    res.setHeader(
      'Set-Cookie',
      `bizra_ws=${encodeURIComponent(signed)}; Path=/; Max-Age=2592000; HttpOnly; Secure; SameSite=None; Partitioned`
    );
    return newWsId;
  }

  return DEFAULT_WORKSPACE_ID;
}

function getWorkspacePaths(workspaceId: string): {
  rootDir: string;
  stateFile: string;
  oauthSecretFile: string;
  filesRoot: string;
  backupsRoot: string;
} {
  ensureDir(WORKSPACES_ROOT);
  const safeId = /^[A-Za-z0-9_-]{6,48}$/.test(workspaceId)
    ? workspaceId
    : DEFAULT_WORKSPACE_ID;
  const rootDir = path.resolve(WORKSPACES_ROOT, safeId);
  if (!rootDir.startsWith(WORKSPACES_ROOT + path.sep)) {
    throw new Error('Invalid workspace boundary');
  }
  const filesRoot = path.resolve(rootDir, 'files');
  const backupsRoot = path.resolve(rootDir, 'backups');
  return {
    rootDir,
    stateFile: path.join(rootDir, 'node0-state.json'),
    oauthSecretFile: path.join(rootDir, 'oauth-secrets.json'),
    filesRoot,
    backupsRoot,
  };
}

const ALLOWED_CLI_BINARIES = new Set<SubscriptionCliBinary>([
  'claude',
  'codex',
  'gemini',
]);

interface PendingPkceSession {
  workspaceId: string;
  codeVerifier: string;
  createdAtMs: number;
}

const pendingOAuthPkce = new Map<string, PendingPkceSession>();

function readWorkspaceOAuthKey(workspaceId: string, provider: 'openrouter'): string | null {
  try {
    const { oauthSecretFile } = getWorkspacePaths(workspaceId);
    if (!fs.existsSync(oauthSecretFile)) return null;
    const raw = JSON.parse(fs.readFileSync(oauthSecretFile, 'utf-8')) as Record<string, unknown>;
    const token = raw?.[provider];
    return typeof token === 'string' && token.trim().length > 8 ? token.trim() : null;
  } catch {
    return null;
  }
}

function writeWorkspaceOAuthKey(
  workspaceId: string,
  provider: 'openrouter',
  keyValue: string
): void {
  const { rootDir, oauthSecretFile } = getWorkspacePaths(workspaceId);
  ensureDir(rootDir);
  let current: Record<string, string> = {};
  try {
    if (fs.existsSync(oauthSecretFile)) {
      const parsed = JSON.parse(fs.readFileSync(oauthSecretFile, 'utf-8'));
      if (isPlainObject(parsed)) current = parsed as Record<string, string>;
    }
  } catch {
    current = {};
  }
  current[provider] = keyValue.trim();
  writeFileAtomically(oauthSecretFile, JSON.stringify(current, null, 2));
  try {
    fs.chmodSync(oauthSecretFile, 0o600);
  } catch {
    // Best-effort POSIX permission lock
  }
}

function clearWorkspaceOAuthKey(workspaceId: string, provider: 'openrouter'): void {
  try {
    const { oauthSecretFile } = getWorkspacePaths(workspaceId);
    if (!fs.existsSync(oauthSecretFile)) return;
    const parsed = JSON.parse(fs.readFileSync(oauthSecretFile, 'utf-8')) as Record<string, unknown>;
    if (isPlainObject(parsed)) {
      delete parsed[provider];
      writeFileAtomically(oauthSecretFile, JSON.stringify(parsed, null, 2));
    }
  } catch {
    // Ignore missing/corrupt secret store on clear
  }
}

function getAppBaseUrl(): string {
  const envUrl = process.env.APP_URL?.trim();
  if (envUrl && /^https?:\/\//i.test(envUrl)) {
    return envUrl.replace(/\/+$/, '');
  }
  return `http://localhost:${PORT}`;
}

async function probeSingleCliBinary(
  binary: SubscriptionCliBinary
): Promise<SubscriptionCliBridgeStatus> {
  if (!ALLOWED_CLI_BINARIES.has(binary)) {
    return { installed: false, version: null };
  }
  try {
    const { stdout } = await execFileAsync(binary, ['--version'], {
      timeout: 450,
    });
    const firstLine = stdout.trim().split(/\r?\n/)[0]?.slice(0, 64) || 'installed';
    return { installed: true, version: firstLine };
  } catch {
    return { installed: false, version: null };
  }
}

async function probeCliBridges(): Promise<{
  claude: SubscriptionCliBridgeStatus;
  codex: SubscriptionCliBridgeStatus;
  gemini: SubscriptionCliBridgeStatus;
}> {
  const [claude, codex, gemini] = await Promise.all([
    probeSingleCliBinary('claude'),
    probeSingleCliBinary('codex'),
    probeSingleCliBinary('gemini'),
  ]);
  return { claude, codex, gemini };
}

function resolveConfinedPath(baseDir: string, relativePath: string): string {
  const cleaned = relativePath.replace(/^[/\\]+/, '').replace(/\\/g, '/').trim();
  if (!cleaned || cleaned.includes('\0') || cleaned.length > 180) {
    throw new Error('Invalid target path.');
  }
  const normalizedBase = path.resolve(baseDir);
  const resolved = path.resolve(normalizedBase, cleaned);
  if (!resolved.startsWith(normalizedBase + path.sep)) {
    throw new Error('Path traversal outside workspace sandbox blocked.');
  }
  return resolved;
}

function readPersistedState(workspaceId: string): PersistedEnvelope {
  const { stateFile } = getWorkspacePaths(workspaceId);
  try {
    if (fs.existsSync(stateFile)) {
      const raw = fs.readFileSync(stateFile, 'utf-8');
      const parsed = JSON.parse(raw) as PersistedEnvelope;
      if (parsed && isPlainObject(parsed)) {
        return {
          version: 1,
          workspaceId,
          updatedAt:
            typeof parsed.updatedAt === 'string'
              ? parsed.updatedAt
              : new Date().toISOString(),
          state: isPlainObject(parsed.state) ? parsed.state : null,
        };
      }
    }
  } catch {
    // Recover cleanly if state file was partially written
  }
  return {
    version: 1,
    workspaceId,
    updatedAt: new Date().toISOString(),
    state: null,
  };
}

function writeFileAtomically(filePath: string, content: string): void {
  ensureDir(path.dirname(filePath));
  const nonce = crypto.randomBytes(6).toString('hex');
  const tmpFile = `${filePath}.tmp.${process.pid}.${nonce}`;
  fs.writeFileSync(tmpFile, content, 'utf-8');
  fs.renameSync(tmpFile, filePath);
}

function atomicWriteState(
  workspaceId: string,
  state: Record<string, unknown> | null
): PersistedEnvelope {
  const { rootDir, stateFile } = getWorkspacePaths(workspaceId);
  ensureDir(rootDir);
  const safeState =
    state === null ? null : (sanitizePlainValue(state) as Record<string, unknown>);
  const envelope: PersistedEnvelope = {
    version: 1,
    workspaceId,
    updatedAt: new Date().toISOString(),
    state: safeState,
  };
  writeFileAtomically(stateFile, JSON.stringify(envelope, null, 2));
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
    customModels: Array.isArray(candidate.customModels)
      ? (candidate.customModels as ModelProfileSpec[]).slice(0, 32)
      : [],
    subscriptionUsage:
      candidate.subscriptionUsage && isPlainObject(candidate.subscriptionUsage)
        ? (candidate.subscriptionUsage as Record<string, SubscriptionUsageRecord>)
        : {},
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

function createRateLimiter(maxHits: number, windowMs: number) {
  const hits = new Map<string, number[]>();
  return (req: Request, res: Response, next: NextFunction) => {
    const key = req.ip || 'unknown';
    const now = Date.now();
    const recent = (hits.get(key) ?? []).filter((ts) => now - ts < windowMs);
    if (recent.length >= maxHits) {
      res.setHeader('Retry-After', String(Math.ceil(windowMs / 1000)));
      res.status(429).json({
        ok: false,
        code: 'RATE_LIMIT_EXCEEDED',
        detail: `Rate limit reached (${maxHits} requests per ${Math.round(windowMs / 1000)}s). Try again shortly.`,
      });
      return;
    }
    recent.push(now);
    hits.set(key, recent);
    if (hits.size > 500) {
      for (const [ip, arr] of hits.entries()) {
        if (arr.every((ts) => now - ts >= windowMs)) hits.delete(ip);
      }
    }
    next();
  };
}

function enforceMutationSecurity(req: Request, res: Response, next: NextFunction): void {
  const configuredPasscode = process.env.BIZRA_ADMIN_PASSCODE?.trim();
  if (configuredPasscode) {
    const supplied = req.header('x-bizra-passcode')?.trim() ?? '';
    const ok =
      supplied.length === configuredPasscode.length &&
      crypto.timingSafeEqual(Buffer.from(supplied), Buffer.from(configuredPasscode));
    if (!ok) {
      res.status(401).json({
        ok: false,
        code: 'STEWARD_PASSCODE_REQUIRED',
        detail: 'Valid X-Bizra-Passcode required when BIZRA_ADMIN_PASSCODE is configured.',
      });
      return;
    }
  }

  // Same-origin / CSRF defense when cookie-backed requests arrive from a browser
  if (req.header('cookie')) {
    const origin = req.header('origin');
    const host = req.header('x-forwarded-host') || req.header('host');
    const customHeader = req.header('x-requested-with');
    if (origin && host) {
      try {
        const originHost = new URL(origin).host;
        if (originHost !== host && customHeader !== 'bizra-node0-client') {
          res.status(403).json({
            ok: false,
            code: 'CSRF_ORIGIN_MISMATCH',
            detail: 'Cross-origin mutation rejected.',
          });
          return;
        }
      } catch {
        res.status(403).json({ ok: false, code: 'CSRF_INVALID_ORIGIN', detail: 'Invalid Origin header.' });
        return;
      }
    }
  }

  next();
}

async function probeHostTelemetry(): Promise<HostTelemetrySnapshot> {
  const cpus = os.cpus();
  const cpuModel = cpus[0]?.model?.trim() || os.arch();
  const totalRamGb = Number((os.totalmem() / (1024 ** 3)).toFixed(1));
  const freeRamGb = Number((os.freemem() / (1024 ** 3)).toFixed(1));

  try {
    const { stdout } = await execFileAsync(
      'nvidia-smi',
      [
        '--query-gpu=name,memory.total,memory.used,temperature.gpu',
        '--format=csv,noheader,nounits',
      ],
      { timeout: 600 }
    );
    const firstLine = stdout.trim().split(/\r?\n/)[0];
    if (firstLine) {
      const [name, totalMb, usedMb, tempC] = firstLine.split(',').map((s) => s.trim());
      const vTotal = Number(totalMb);
      const vUsed = Number(usedMb);
      const temp = Number(tempC);
      if (name && Number.isFinite(vTotal)) {
        return {
          cpuModel,
          cpuCores: cpus.length,
          totalRamGb,
          freeRamGb,
          gpuName: name,
          gpuVramTotalGb: Number((vTotal / 1024).toFixed(1)),
          gpuVramUsedGb: Number.isFinite(vUsed) ? Number((vUsed / 1024).toFixed(1)) : null,
          gpuTempCelsius: Number.isFinite(temp) ? temp : null,
          source: 'nvidia-smi',
        };
      }
    }
  } catch {
    // nvidia-smi unavailable on CPU/cloud container -> honest OS-only telemetry
  }

  return {
    cpuModel,
    cpuCores: cpus.length,
    totalRamGb,
    freeRamGb,
    gpuName: null,
    gpuVramTotalGb: null,
    gpuVramUsedGb: null,
    gpuTempCelsius: null,
    source: 'os-only',
  };
}

function listWorkspaceFiles(filesRoot: string): {
  path: string;
  sizeBytes: number;
  sha256: string;
  updatedAt: string;
}[] {
  if (!fs.existsSync(filesRoot)) return [];
  const entries: {
    path: string;
    sizeBytes: number;
    sha256: string;
    updatedAt: string;
  }[] = [];

  const walk = (dir: string) => {
    for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, item.name);
      if (item.isDirectory()) {
        walk(full);
      } else if (item.isFile() && entries.length < 100) {
        const buf = fs.readFileSync(full);
        const stat = fs.statSync(full);
        entries.push({
          path: path.relative(filesRoot, full).replace(/\\/g, '/'),
          sizeBytes: stat.size,
          sha256: `sha256:${crypto.createHash('sha256').update(buf).digest('hex')}`,
          updatedAt: stat.mtime.toISOString(),
        });
      }
    }
  };
  walk(filesRoot);
  return entries.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '4mb' }));

  const llmRateLimit = createRateLimiter(30, 60_000);
  const mutationRateLimit = createRateLimiter(120, 60_000);

  app.get('/api/health', (req: Request, res: Response) => {
    const wsId = resolveWorkspaceId(req, res);
    const envelope = readPersistedState(wsId);
    const effective = resolveEffectiveState(envelope.state);

    res.json({
      status: 'healthy',
      service: 'bizra-node0-dema',
      storage: 'workspace-isolated-atomic-wal',
      workspaceId: wsId,
      passcodeLocked: Boolean(process.env.BIZRA_ADMIN_PASSCODE?.trim()),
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

  app.get('/api/audit/self-check', (req: Request, res: Response) => {
    const wsId = resolveWorkspaceId(req, res);
    const envelope = readPersistedState(wsId);
    const effective = resolveEffectiveState(envelope.state);
    const report = runMultiLensAudit({
      model: effective.model,
      tasks: effective.tasks,
      receipts: effective.receipts,
      gateInput: effective.gateInput,
      persona: effective.persona,
      onboarding: effective.onboarding,
    });

    ensureDir(STATE_DIR);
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
      workspaceId: wsId,
      storageHealthy,
      bunLockPresent,
      nodeName: effective.persona.nodeName,
      bondStatus: effective.persona.bondStatus,
      report,
    });
  });

  app.get('/api/node0/state', (req: Request, res: Response) => {
    const wsId = resolveWorkspaceId(req, res);
    const envelope = readPersistedState(wsId);
    res.json(envelope);
  });

  app.post(
    '/api/node0/state',
    mutationRateLimit,
    enforceMutationSecurity,
    (req: Request, res: Response) => {
      const wsId = resolveWorkspaceId(req, res);
      const body = req.body as { state?: unknown } | undefined;
      if (!body || !isPlainObject(body.state)) {
        res.status(400).json({ error: 'Invalid state payload: expected plain object.' });
        return;
      }
      const saved = atomicWriteState(wsId, body.state);
      res.json(saved);
    }
  );

  app.post(
    '/api/node0/onboarding',
    mutationRateLimit,
    enforceMutationSecurity,
    (req: Request, res: Response) => {
      const wsId = resolveWorkspaceId(req, res);
      const body = (isPlainObject(req.body) ? req.body : {}) as {
        ownerHandle?: unknown;
        nodeName?: unknown;
        personaName?: unknown;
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
        `SERVER_BOND|${wsId}|${ownerHandle}|${nodeName}|${personaName}`
      );

      if (isPlainObject(body.state)) {
        const saved = atomicWriteState(wsId, body.state);
        res.json({ ok: true, bondDigest, envelope: saved });
        return;
      }

      res.json({ ok: true, bondDigest });
    }
  );

  app.post(
    '/api/node0/reset',
    mutationRateLimit,
    enforceMutationSecurity,
    (req: Request, res: Response) => {
      const wsId = resolveWorkspaceId(req, res);
      const saved = atomicWriteState(wsId, null);
      res.json({ ok: true, envelope: saved });
    }
  );

  // Real Disk-Sandboxed Outbox Executor + 1-Click Rollback
  app.get('/api/outbox/workspace', (req: Request, res: Response) => {
    const wsId = resolveWorkspaceId(req, res);
    const { filesRoot } = getWorkspacePaths(wsId);
    res.json({
      workspaceId: wsId,
      sandboxRoot: `.bizra-node0-state/workspaces/${wsId}/files`,
      files: listWorkspaceFiles(filesRoot),
    });
  });

  app.post(
    '/api/outbox/execute',
    mutationRateLimit,
    enforceMutationSecurity,
    (req: Request, res: Response) => {
      const wsId = resolveWorkspaceId(req, res);
      const body = (isPlainObject(req.body) ? req.body : {}) as {
        actionId?: unknown;
        targetPath?: unknown;
        artifactContent?: unknown;
      };

      const actionId = typeof body.actionId === 'string' ? body.actionId.trim() : '';
      const targetPath = typeof body.targetPath === 'string' ? body.targetPath.trim() : '';
      const artifactContent =
        typeof body.artifactContent === 'string' ? body.artifactContent : '';

      if (!actionId || !targetPath || artifactContent.length === 0) {
        res.status(400).json({
          ok: false,
          code: 'INVALID_OUTBOX_PAYLOAD',
          detail: 'actionId, confined targetPath, and non-empty artifactContent are required.',
        });
        return;
      }

      try {
        const { filesRoot, backupsRoot } = getWorkspacePaths(wsId);
        ensureDir(filesRoot);
        ensureDir(backupsRoot);

        const resolvedTarget = resolveConfinedPath(filesRoot, targetPath);
        const safeActionSlug = sanitizePosixToken(actionId, 'outbox-item');
        const backupMetaFile = resolveConfinedPath(
          backupsRoot,
          `${safeActionSlug}.backup.json`
        );

        const existedBefore = fs.existsSync(resolvedTarget);
        const priorContent = existedBefore ? fs.readFileSync(resolvedTarget, 'utf-8') : null;
        writeFileAtomically(
          backupMetaFile,
          JSON.stringify({
            actionId,
            relativeTargetPath: path.relative(filesRoot, resolvedTarget).replace(/\\/g, '/'),
            existedBefore,
            priorContent,
            backedUpAt: new Date().toISOString(),
          })
        );

        writeFileAtomically(resolvedTarget, artifactContent);
        const realizedBytes = fs.readFileSync(resolvedTarget);
        const diskSha256 = `sha256:${crypto
          .createHash('sha256')
          .update(realizedBytes)
          .digest('hex')}`;
        const realizedPath = path.relative(filesRoot, resolvedTarget).replace(/\\/g, '/');

        res.json({
          ok: true,
          executionMode: 'DISK_SANDBOX',
          realizedPath,
          diskSha256,
          diskBytes: realizedBytes.length,
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Outbox sandbox write failed';
        res.status(400).json({ ok: false, code: 'OUTBOX_SANDBOX_ERROR', detail: msg });
      }
    }
  );

  app.post(
    '/api/outbox/rollback',
    mutationRateLimit,
    enforceMutationSecurity,
    (req: Request, res: Response) => {
      const wsId = resolveWorkspaceId(req, res);
      const body = (isPlainObject(req.body) ? req.body : {}) as {
        actionId?: unknown;
        targetPath?: unknown;
      };
      const actionId = typeof body.actionId === 'string' ? body.actionId.trim() : '';
      const targetPath = typeof body.targetPath === 'string' ? body.targetPath.trim() : '';
      if (!actionId || !targetPath) {
        res.status(400).json({
          ok: false,
          code: 'INVALID_ROLLBACK_PAYLOAD',
          detail: 'actionId and targetPath are required.',
        });
        return;
      }

      try {
        const { filesRoot, backupsRoot } = getWorkspacePaths(wsId);
        const safeActionSlug = sanitizePosixToken(actionId, 'outbox-item');
        const backupMetaFile = resolveConfinedPath(
          backupsRoot,
          `${safeActionSlug}.backup.json`
        );
        const resolvedTarget = resolveConfinedPath(filesRoot, targetPath);

        if (fs.existsSync(backupMetaFile)) {
          const backup = JSON.parse(fs.readFileSync(backupMetaFile, 'utf-8')) as {
            existedBefore?: boolean;
            priorContent?: string | null;
          };
          if (backup.existedBefore && typeof backup.priorContent === 'string') {
            writeFileAtomically(resolvedTarget, backup.priorContent);
          } else if (fs.existsSync(resolvedTarget)) {
            fs.unlinkSync(resolvedTarget);
          }
          fs.unlinkSync(backupMetaFile);
        } else if (fs.existsSync(resolvedTarget)) {
          fs.unlinkSync(resolvedTarget);
        }

        res.json({
          ok: true,
          restored: true,
          targetPath,
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Outbox rollback failed';
        res.status(400).json({ ok: false, code: 'OUTBOX_ROLLBACK_ERROR', detail: msg });
      }
    }
  );

  app.get('/api/canon/reference', (req: Request, res: Response) => {
    const wsId = resolveWorkspaceId(req, res);
    const envelope = readPersistedState(wsId);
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

  app.post(
    '/api/genesis/seal',
    mutationRateLimit,
    enforceMutationSecurity,
    (req: Request, res: Response) => {
      const wsId = resolveWorkspaceId(req, res);
      const envelope = readPersistedState(wsId);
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
        typeof rawBody.timestamp === 'string' &&
        rawBody.timestamp.trim().length > 0 &&
        rawBody.timestamp.length <= 64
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

      const saved = atomicWriteState(wsId, updatedState as unknown as Record<string, unknown>);
      res.json({
        ok: true,
        result: sealResult,
        envelope: saved,
      });
    }
  );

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

  app.post(
    '/api/rasl/season-migrate',
    mutationRateLimit,
    enforceMutationSecurity,
    (req: Request, res: Response) => {
      const wsId = resolveWorkspaceId(req, res);
      const body = isPlainObject(req.body) ? req.body : {};
      const envelope = readPersistedState(wsId);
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
      const saved = atomicWriteState(wsId, updatedState as unknown as Record<string, unknown>);

      res.json({
        ok: true,
        migration: migrated.migration,
        envelope: saved,
      });
    }
  );

  app.get('/api/releases', (req: Request, res: Response) => {
    const wsId = resolveWorkspaceId(req, res);
    const envelope = readPersistedState(wsId);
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
    const wsId = resolveWorkspaceId(req, res);
    const targetParam = String(req.query.target ?? 'linux-titan') as InstallTargetId;
    const validTarget = INSTALL_TARGETS.some((t) => t.id === targetParam)
      ? targetParam
      : 'linux-titan';
    const haru = req.query.haru !== 'false';
    const envelope = readPersistedState(wsId);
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

  app.get('/api/download/spec-bundle.json', (req: Request, res: Response) => {
    const wsId = resolveWorkspaceId(req, res);
    const envelope = readPersistedState(wsId);
    const bundle = {
      release: CANDIDATE_RELEASE,
      targets: INSTALL_TARGETS,
      exportedAt: new Date().toISOString(),
      workspaceId: wsId,
      node0State: envelope.state,
    };
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="bizra-node0-bundle-8f619f7e.json"'
    );
    res.send(JSON.stringify(bundle, null, 2));
  });

  // OAuth PKCE Flow for Connecting App/Account Providers (OpenRouter Popup + Server Secret Custody)
  app.get('/api/oauth/openrouter/url', (req: Request, res: Response) => {
    const wsId = resolveWorkspaceId(req, res);
    const now = Date.now();
    for (const [key, sess] of pendingOAuthPkce.entries()) {
      if (now - sess.createdAtMs > 10 * 60_000) {
        pendingOAuthPkce.delete(key);
      }
    }

    const oauthState = crypto.randomBytes(16).toString('hex');
    const codeVerifier = crypto.randomBytes(32).toString('base64url');
    const codeChallenge = crypto
      .createHash('sha256')
      .update(codeVerifier)
      .digest('base64url');

    pendingOAuthPkce.set(oauthState, {
      workspaceId: wsId,
      codeVerifier,
      createdAtMs: now,
    });

    const appBase = getAppBaseUrl();
    const callbackUrl = `${appBase}/api/oauth/openrouter/callback?state=${encodeURIComponent(oauthState)}`;
    const authUrl = `https://openrouter.ai/auth?callback_url=${encodeURIComponent(callbackUrl)}&code_challenge=${encodeURIComponent(codeChallenge)}&code_challenge_method=S256`;

    res.json({
      ok: true,
      url: authUrl,
      callbackUrl: `${appBase}/api/oauth/openrouter/callback`,
    });
  });

  const handleOpenRouterCallback = async (req: Request, res: Response) => {
    const code = typeof req.query.code === 'string' ? req.query.code.trim() : '';
    const oauthState = typeof req.query.state === 'string' ? req.query.state.trim() : '';
    const session = oauthState ? pendingOAuthPkce.get(oauthState) : undefined;

    if (!code || !session || Date.now() - session.createdAtMs > 10 * 60_000) {
      res.status(400).send(`
        <html><body style="background:#020408;color:#F4EFE3;font-family:sans-serif;padding:24px;">
          <h3>OAuth Session Expired or Invalid</h3>
          <p>Close this window and click Connect OpenRouter Account inside BIZRA Node0 again.</p>
        </body></html>
      `);
      return;
    }
    pendingOAuthPkce.delete(oauthState);

    try {
      const exchangeRes = await fetchWithTimeout(
        'https://openrouter.ai/api/v1/auth/keys',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            code,
            code_verifier: session.codeVerifier,
            code_challenge_method: 'S256',
          }),
        },
        10_000
      );

      if (!exchangeRes.ok) {
        const errText = await exchangeRes.text();
        res.status(502).send(`
          <html><body style="background:#020408;color:#C38787;font-family:sans-serif;padding:24px;">
            <h3>Account Token Exchange Failed (${exchangeRes.status})</h3>
            <p>${errText.slice(0, 180).replace(/[<>&]/g, '')}</p>
          </body></html>
        `);
        return;
      }

      const tokenPayload = (await exchangeRes.json()) as { key?: string };
      if (!tokenPayload.key || typeof tokenPayload.key !== 'string') {
        res.status(502).send('No credential returned from OpenRouter.');
        return;
      }

      writeWorkspaceOAuthKey(session.workspaceId, 'openrouter', tokenPayload.key);

      res.send(`
        <html>
          <body style="background:#020408;color:#F4EFE3;font-family:sans-serif;padding:24px;">
            <script>
              if (window.opener) {
                window.opener.postMessage({ type: 'OAUTH_AUTH_SUCCESS', provider: 'openrouter' }, '*');
                window.close();
              } else {
                window.location.href = '/';
              }
            </script>
            <p>Connected cleanly. Returning to BIZRA Node0…</p>
          </body>
        </html>
      `);
    } catch {
      res.status(500).send('OAuth callback network error.');
    }
  };

  app.get(
    ['/api/oauth/openrouter/callback', '/api/oauth/openrouter/callback/'],
    handleOpenRouterCallback
  );

  app.post(
    '/api/oauth/openrouter/disconnect',
    mutationRateLimit,
    enforceMutationSecurity,
    (req: Request, res: Response) => {
      const wsId = resolveWorkspaceId(req, res);
      clearWorkspaceOAuthKey(wsId, 'openrouter');
      res.json({ ok: true, disconnected: true });
    }
  );

  app.get('/api/providers/status', async (req: Request, res: Response) => {
    const wsId = resolveWorkspaceId(req, res);
    const envelope = readPersistedState(wsId);
    const effective = resolveEffectiveState(envelope.state);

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
      const contentType = tagRes.headers.get('content-type') ?? '';
      if (tagRes.ok && contentType.includes('application/json')) {
        const parsed = (await tagRes.json()) as { models?: { name?: string }[] };
        if (Array.isArray(parsed.models)) {
          localOllamaReachable = true;
          localOllamaModels = parsed.models
            .map((m) => (typeof m.name === 'string' ? m.name : ''))
            .filter(Boolean)
            .slice(0, 16);
        }
      }
    } catch {
      localOllamaReachable = false;
    }

    // Strict JSON schema check on llama.cpp so unrelated HTML services on port 8080 never false-positive
    let localLlamaCppReachable = false;
    try {
      const healthRes = await fetchWithTimeout(
        `${llamacppEndpoint}/health`,
        { method: 'GET' },
        700
      );
      const ct = healthRes.headers.get('content-type') ?? '';
      if (healthRes.ok && ct.includes('application/json')) {
        const body = (await healthRes.json()) as { status?: string; slots_idle?: number };
        localLlamaCppReachable =
          body?.status === 'ok' || typeof body?.slots_idle === 'number';
      }
      if (!localLlamaCppReachable) {
        const modelsRes = await fetchWithTimeout(
          `${llamacppEndpoint}/v1/models`,
          { method: 'GET' },
          700
        );
        const mct = modelsRes.headers.get('content-type') ?? '';
        if (modelsRes.ok && mct.includes('application/json')) {
          const mjson = (await modelsRes.json()) as { object?: string; data?: unknown[] };
          localLlamaCppReachable =
            mjson?.object === 'list' || Array.isArray(mjson?.data);
        }
      }
    } catch {
      localLlamaCppReachable = false;
    }

    // Probe any user-configured loopback subscription bridges safely (127.0.0.1/localhost only)
    const loopbackBridgeReachable: Record<string, boolean> = {};
    for (const custom of effective.customModels ?? []) {
      if (custom.connectionMode === 'APP_LOOPBACK_BRIDGE' && custom.loopbackEndpointUrl) {
        const check = sanitizeLoopbackBridgeUrl(custom.loopbackEndpointUrl);
        if (check.valid && check.normalizedUrl) {
          try {
            const bridgeRes = await fetchWithTimeout(
              `${check.normalizedUrl}/models`,
              { method: 'GET' },
              600
            );
            const bct = bridgeRes.headers.get('content-type') ?? '';
            loopbackBridgeReachable[custom.id] =
              bridgeRes.ok && bct.includes('application/json');
          } catch {
            loopbackBridgeReachable[custom.id] = false;
          }
        }
      }
    }

    const [hostTelemetry, cliBridges] = await Promise.all([
      probeHostTelemetry(),
      probeCliBridges(),
    ]);

    const openrouterOAuthConnected = Boolean(readWorkspaceOAuthKey(wsId, 'openrouter'));

    res.json({
      checkedAt: new Date().toISOString(),
      localOllamaReachable,
      localOllamaEndpoint: ollamaEndpoint,
      localOllamaModels,
      localLlamaCppReachable,
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      openaiConfigured: Boolean(process.env.OPENAI_API_KEY?.trim()),
      anthropicConfigured: Boolean(process.env.ANTHROPIC_API_KEY?.trim()),
      openrouterConfigured:
        Boolean(process.env.OPENROUTER_API_KEY?.trim()) || openrouterOAuthConnected,
      openrouterOAuthConnected,
      cliBridges,
      loopbackBridgeReachable,
      hostTelemetry,
    });
  });

  app.post(
    '/api/mission/synthesize',
    llmRateLimit,
    enforceMutationSecurity,
    async (req: Request, res: Response) => {
      const startedAt = Date.now();
      const wsId = resolveWorkspaceId(req, res);
      const envelope = readPersistedState(wsId);
      const effective = resolveEffectiveState(envelope.state);

      const body = (isPlainObject(req.body) ? req.body : {}) as {
        query?: unknown;
        modelId?: unknown;
        customProfile?: unknown;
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

      const customList = effective.customModels ?? [];
      let profile = findModelProfile(requestedModelId, customList);

      // Allow immediate use of newly added client-side custom model before debounced WAL sync lands,
      // while strictly validating every server-executed field (CLI allowlist, SSRF guard, tag charset).
      if (
        profile.id !== requestedModelId &&
        isPlainObject(body.customProfile) &&
        typeof body.customProfile.id === 'string' &&
        body.customProfile.id === requestedModelId
      ) {
        const raw = body.customProfile;
        const rawTag =
          typeof raw.runtimeModelTag === 'string' ? raw.runtimeModelTag.trim().slice(0, 96) : '';
        const rawProvider = typeof raw.providerId === 'string' ? raw.providerId : 'openrouter';
        const allowedProviders = new Set([
          'cold-extractive',
          'local-ollama',
          'local-llamacpp',
          'gemini',
          'openai',
          'anthropic',
          'openrouter',
        ]);
        const allowedModes = new Set([
          'LOCAL_DAEMON',
          'APP_SUBSCRIPTION_CLI',
          'APP_LOOPBACK_BRIDGE',
          'OAUTH_ACCOUNT',
          'SERVER_ENV_API',
          'COLD_CONSTITUTION',
        ]);
        if (!rawTag || !/^[A-Za-z0-9._:/-]+$/.test(rawTag) || !allowedProviders.has(rawProvider)) {
          res.status(400).json({
            ok: false,
            code: 'INVALID_CUSTOM_MODEL',
            detail: 'Invalid custom model tag or provider configuration.',
          });
          return;
        }
        const connectionMode =
          typeof raw.connectionMode === 'string' && allowedModes.has(raw.connectionMode)
            ? (raw.connectionMode as ModelProfileSpec['connectionMode'])
            : 'SERVER_ENV_API';
        let validatedLoopback: string | undefined;
        if (connectionMode === 'APP_LOOPBACK_BRIDGE') {
          const check = sanitizeLoopbackBridgeUrl(
            typeof raw.loopbackEndpointUrl === 'string' ? raw.loopbackEndpointUrl : ''
          );
          if (!check.valid || !check.normalizedUrl) {
            res.status(400).json({
              ok: false,
              code: 'INVALID_LOOPBACK_BRIDGE',
              detail: check.reason || 'Invalid loopback bridge URL.',
            });
            return;
          }
          validatedLoopback = check.normalizedUrl;
        }
        const rawCli = typeof raw.cliBinaryName === 'string' ? raw.cliBinaryName : '';
        const cliBinaryName = ALLOWED_CLI_BINARIES.has(rawCli as SubscriptionCliBinary)
          ? (rawCli as SubscriptionCliBinary)
          : undefined;

        profile = {
          id: requestedModelId.slice(0, 64),
          label:
            typeof raw.label === 'string' && raw.label.trim()
              ? raw.label.trim().slice(0, 84)
              : rawTag,
          providerId: rawProvider as ModelProfileSpec['providerId'],
          locality:
            connectionMode === 'LOCAL_DAEMON'
              ? 'LOCAL_EDGE'
              : connectionMode === 'COLD_CONSTITUTION'
                ? 'COLD_CONSTITUTION'
                : 'FRONTIER_API',
          connectionMode,
          subscriptionEcosystem:
            typeof raw.subscriptionEcosystem === 'string'
              ? (raw.subscriptionEcosystem as ModelProfileSpec['subscriptionEcosystem'])
              : 'api-only',
          subscriptionTierLabel:
            typeof raw.subscriptionTierLabel === 'string'
              ? raw.subscriptionTierLabel.slice(0, 60)
              : undefined,
          runtimeModelTag: rawTag,
          paramsSummary: 'Custom Profile',
          activeParamsSummary: 'User Configured',
          quantization:
            typeof raw.subscriptionTierLabel === 'string'
              ? raw.subscriptionTierLabel.slice(0, 60)
              : 'Custom Bridge',
          weightGb: 0,
          kvCacheGb: 0,
          architectureNote: 'User-configured sovereign route.',
          supportsPiLoopAdapter: false,
          pullCommand:
            typeof raw.cliCommandHint === 'string'
              ? raw.cliCommandHint.slice(0, 120)
              : rawTag,
          cliBinaryName,
          cliCommandHint:
            typeof raw.cliCommandHint === 'string'
              ? raw.cliCommandHint.slice(0, 120)
              : undefined,
          loopbackEndpointUrl: validatedLoopback,
          dailyQuotaCap:
            typeof raw.dailyQuotaCap === 'number' &&
            Number.isFinite(raw.dailyQuotaCap) &&
            raw.dailyQuotaCap >= 1
              ? Math.min(2000, Math.round(raw.dailyQuotaCap))
              : undefined,
          isCustom: true,
        };
      }

      if (
        profile.providerId === 'cold-extractive' ||
        profile.connectionMode === 'COLD_CONSTITUTION'
      ) {
        res.json({
          ok: true,
          providerId: profile.providerId,
          modelId: profile.id,
          modelTag: profile.runtimeModelTag,
          piLoopPasses: 1,
          latencyMs: Date.now() - startedAt,
          answerText: null,
        });
        return;
      }

      const quotaCheck = evaluateSubscriptionQuota({
        model: profile,
        usageMap: effective.subscriptionUsage,
      });
      if (!quotaCheck.withinQuota && quotaCheck.cap !== null) {
        res.status(429).json({
          ok: false,
          code: 'QUOTA_CAP_REACHED',
          detail: `Daily subscription quota cap reached for ${profile.label} (${quotaCheck.usedToday}/${quotaCheck.cap} calls today). Adjust cap or switch to Cold Extractive / Local Edge.`,
        });
        return;
      }

      const recordUsageAndRespond = (payload: {
        providerId: ModelProfileSpec['providerId'];
        piLoopPasses: number;
        answerText: string;
      }) => {
        const todayIso = new Date().toISOString().slice(0, 10);
        const nextUsageMap: Record<string, SubscriptionUsageRecord> = {
          ...(effective.subscriptionUsage ?? {}),
        };
        const prev = nextUsageMap[profile.id];
        const callsUsed = prev && prev.dateIso === todayIso ? prev.callsUsed + 1 : 1;
        const usageRecord: SubscriptionUsageRecord = { dateIso: todayIso, callsUsed };
        nextUsageMap[profile.id] = usageRecord;

        atomicWriteState(wsId, {
          ...(effective as unknown as Record<string, unknown>),
          subscriptionUsage: nextUsageMap,
        });

        res.json({
          ok: true,
          providerId: payload.providerId,
          modelId: profile.id,
          modelTag: profile.runtimeModelTag,
          piLoopPasses: payload.piLoopPasses,
          latencyMs: Date.now() - startedAt,
          answerText: payload.answerText,
          usageRecord,
        });
      };

      const wantsPiLoop = Boolean(body.usePiLoop);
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

      const piCritiquePrompt =
        'Pi-Loop Pass 2 (Recursive Self-Critique): Verify every claim against the Vault excerpts above, strip any unsupported speculation under ZANN_ZERO, confirm every line citation, and refine into a sharper actionable brief.';

      try {
        // Mode 1: App Subscription CLI Bridge (Claude Pro/Max, ChatGPT Plus/Pro Codex, Google AI Pro Gemini CLI)
        if (profile.connectionMode === 'APP_SUBSCRIPTION_CLI') {
          const cliBinary: SubscriptionCliBinary =
            profile.cliBinaryName && ALLOWED_CLI_BINARIES.has(profile.cliBinaryName)
              ? profile.cliBinaryName
              : profile.providerId === 'anthropic'
                ? 'claude'
                : profile.providerId === 'gemini'
                  ? 'gemini'
                  : 'codex';

          if (!ALLOWED_CLI_BINARIES.has(cliBinary)) {
            res.status(400).json({
              ok: false,
              code: 'INVALID_CLI_BRIDGE',
              detail: 'CLI bridge binary is not in the allowlist.',
            });
            return;
          }

          const combinedPrompt = `${systemInstruction}\n\n${groundedUserPrompt}`;
          const buildCliArgs = (promptText: string): string[] => {
            const safeModel =
              profile.runtimeModelTag && /^[A-Za-z0-9._:/-]+$/.test(profile.runtimeModelTag)
                ? profile.runtimeModelTag
                : '';
            if (cliBinary === 'claude') {
              return safeModel
                ? ['-p', promptText, '--model', safeModel, '--output-format', 'text']
                : ['-p', promptText, '--output-format', 'text'];
            }
            if (cliBinary === 'codex') {
              return safeModel
                ? ['exec', '--model', safeModel, promptText]
                : ['exec', promptText];
            }
            return safeModel ? ['-p', promptText, '-m', safeModel] : ['-p', promptText];
          };

          try {
            const pass1Exec = await execFileAsync(cliBinary, buildCliArgs(combinedPrompt), {
              timeout: 30000,
              maxBuffer: 2 * 1024 * 1024,
            });
            let answerText = pass1Exec.stdout.trim();
            let piLoopPasses = 1;

            if (wantsPiLoop && answerText) {
              try {
                const critiqueCombined = [
                  systemInstruction,
                  groundedUserPrompt,
                  `\nDraft Answer:\n${answerText}`,
                  `\n${piCritiquePrompt}`,
                ].join('\n');
                const pass2Exec = await execFileAsync(
                  cliBinary,
                  buildCliArgs(critiqueCombined),
                  {
                    timeout: 30000,
                    maxBuffer: 2 * 1024 * 1024,
                  }
                );
                if (pass2Exec.stdout.trim()) {
                  answerText = pass2Exec.stdout.trim();
                  piLoopPasses = 2;
                }
              } catch {
                // Keep pass-1 answer cleanly if pass-2 times out
              }
            }

            if (!answerText) {
              res.status(502).json({
                ok: false,
                code: 'SUBSCRIPTION_CLI_EMPTY',
                detail: `${cliBinary} CLI returned empty output. Check '${cliBinary} login' session status on host.`,
                pullCommand: profile.cliCommandHint || `${cliBinary} login`,
              });
              return;
            }

            recordUsageAndRespond({
              providerId: profile.providerId,
              piLoopPasses,
              answerText,
            });
            return;
          } catch (cliErr) {
            const errno = (cliErr as NodeJS.ErrnoException)?.code;
            if (errno === 'ENOENT') {
              res.status(503).json({
                ok: false,
                code: 'SUBSCRIPTION_CLI_NOT_ON_HOST',
                detail: `Official '${cliBinary}' subscription CLI is not installed on this container host. Install and authenticate locally (${profile.cliCommandHint || `${cliBinary} login`}), or connect an OpenRouter OAuth account.`,
                pullCommand: profile.cliCommandHint || `${cliBinary} login`,
              });
              return;
            }
            const errMsg = cliErr instanceof Error ? cliErr.message.slice(0, 220) : 'CLI exited non-zero';
            res.status(502).json({
              ok: false,
              code: 'SUBSCRIPTION_CLI_ERROR',
              detail: `${cliBinary} subscription CLI error: ${errMsg}`,
              pullCommand: profile.cliCommandHint || `${cliBinary} login`,
            });
            return;
          }
        }

        // Mode 2: Loopback Subscription Proxy (e.g. GitHub Copilot Pro Bridge on 127.0.0.1:4141/v1)
        if (profile.connectionMode === 'APP_LOOPBACK_BRIDGE') {
          const check = sanitizeLoopbackBridgeUrl(profile.loopbackEndpointUrl ?? '');
          if (!check.valid || !check.normalizedUrl) {
            res.status(400).json({
              ok: false,
              code: 'INVALID_LOOPBACK_BRIDGE',
              detail: check.reason || 'Loopback bridge must point to 127.0.0.1 or localhost.',
            });
            return;
          }

          const pass1Res = await fetchWithTimeout(
            `${check.normalizedUrl}/chat/completions`,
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

          if (!pass1Res.ok) {
            const errText = await pass1Res.text();
            res.status(502).json({
              ok: false,
              code: 'LOOPBACK_BRIDGE_ERROR',
              detail: `Loopback subscription bridge returned ${pass1Res.status}: ${errText.slice(0, 220)}`,
              pullCommand: profile.cliCommandHint || profile.pullCommand,
            });
            return;
          }

          const parsed1 = (await pass1Res.json()) as {
            choices?: { message?: { content?: string } }[];
          };
          let answerText = parsed1.choices?.[0]?.message?.content?.trim() ?? '';
          let piLoopPasses = 1;

          if (wantsPiLoop && answerText) {
            const pass2Res = await fetchWithTimeout(
              `${check.normalizedUrl}/chat/completions`,
              {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  model: profile.runtimeModelTag,
                  messages: [
                    { role: 'system', content: systemInstruction },
                    { role: 'user', content: groundedUserPrompt },
                    { role: 'assistant', content: answerText },
                    { role: 'user', content: piCritiquePrompt },
                  ],
                }),
              },
              25000
            );
            if (pass2Res.ok) {
              const parsed2 = (await pass2Res.json()) as {
                choices?: { message?: { content?: string } }[];
              };
              if (parsed2.choices?.[0]?.message?.content?.trim()) {
                answerText = parsed2.choices[0].message.content.trim();
                piLoopPasses = 2;
              }
            }
          }

          recordUsageAndRespond({
            providerId: profile.providerId,
            piLoopPasses,
            answerText,
          });
          return;
        }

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

          if (wantsPiLoop && profile.supportsPiLoopAdapter && answerText) {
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
                    { role: 'user', content: piCritiquePrompt },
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

          recordUsageAndRespond({
            providerId: profile.providerId,
            piLoopPasses,
            answerText,
          });
          return;
        }

        if (profile.providerId === 'local-llamacpp') {
          const endpoint = getFixedLlamaCppBaseUrl();
          const pass1Res = await fetchWithTimeout(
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

          if (!pass1Res.ok) {
            const errText = await pass1Res.text();
            res.status(502).json({
              ok: false,
              code: 'LLAMACPP_MODEL_ERROR',
              detail: `llama.cpp returned ${pass1Res.status}: ${errText.slice(0, 220)}`,
              pullCommand: profile.pullCommand,
            });
            return;
          }

          const parsed1 = (await pass1Res.json()) as {
            choices?: { message?: { content?: string } }[];
          };
          let answerText = parsed1.choices?.[0]?.message?.content?.trim() ?? '';
          let piLoopPasses = 1;

          if (wantsPiLoop && answerText) {
            const pass2Res = await fetchWithTimeout(
              `${endpoint}/v1/chat/completions`,
              {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  model: profile.runtimeModelTag,
                  messages: [
                    { role: 'system', content: systemInstruction },
                    { role: 'user', content: groundedUserPrompt },
                    { role: 'assistant', content: answerText },
                    { role: 'user', content: piCritiquePrompt },
                  ],
                }),
              },
              25000
            );
            if (pass2Res.ok) {
              const parsed2 = (await pass2Res.json()) as {
                choices?: { message?: { content?: string } }[];
              };
              if (parsed2.choices?.[0]?.message?.content?.trim()) {
                answerText = parsed2.choices[0].message.content.trim();
                piLoopPasses = 2;
              }
            }
          }

          recordUsageAndRespond({
            providerId: profile.providerId,
            piLoopPasses,
            answerText,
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
                'GEMINI_API_KEY is not configured in server environment secrets (Settings > Secrets). Choose a local model, subscription CLI, or OpenRouter OAuth.',
            });
            return;
          }

          const ai = new GoogleGenAI({
            apiKey,
            httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
          });
          const pass1 = await ai.models.generateContent({
            model: profile.runtimeModelTag || 'gemini-4-hydrogen',
            contents: groundedUserPrompt,
            config: { systemInstruction },
          });
          let answerText = (pass1.text ?? '').trim();
          let piLoopPasses = 1;

          if (wantsPiLoop && answerText) {
            const pass2 = await ai.models.generateContent({
              model: profile.runtimeModelTag || 'gemini-4-hydrogen',
              contents: [
                groundedUserPrompt,
                `\nDraft Answer:\n${answerText}`,
                `\n${piCritiquePrompt}`,
              ].join('\n'),
              config: { systemInstruction },
            });
            if (pass2.text?.trim()) {
              answerText = pass2.text.trim();
              piLoopPasses = 2;
            }
          }

          recordUsageAndRespond({
            providerId: 'gemini',
            piLoopPasses,
            answerText,
          });
          return;
        }

        if (profile.providerId === 'openai' || profile.providerId === 'openrouter') {
          const envName =
            profile.providerId === 'openai' ? 'OPENAI_API_KEY' : 'OPENROUTER_API_KEY';
          const oauthKey =
            profile.providerId === 'openrouter'
              ? readWorkspaceOAuthKey(wsId, 'openrouter')
              : null;
          const apiKey = oauthKey || process.env[envName]?.trim();

          if (!apiKey) {
            res.status(400).json({
              ok: false,
              code:
                profile.providerId === 'openrouter' && profile.connectionMode === 'OAUTH_ACCOUNT'
                  ? 'OAUTH_NOT_CONNECTED'
                  : 'MISSING_ENV_KEY',
              envVar: envName,
              detail:
                profile.providerId === 'openrouter'
                  ? 'OpenRouter account is not linked in this workspace yet. Click "Connect OpenRouter OAuth" inside Sovereign Model Router or configure OPENROUTER_API_KEY.'
                  : `${envName} is not configured on the server.`,
            });
            return;
          }
          const apiUrl =
            profile.providerId === 'openai'
              ? 'https://api.openai.com/v1/chat/completions'
              : 'https://openrouter.ai/api/v1/chat/completions';

          const upstream1 = await fetchWithTimeout(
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
          if (!upstream1.ok) {
            const errText = await upstream1.text();
            res.status(502).json({
              ok: false,
              code: 'FRONTIER_UPSTREAM_ERROR',
              detail: `${profile.providerId} returned ${upstream1.status}: ${errText.slice(0, 220)}`,
            });
            return;
          }
          const parsed1 = (await upstream1.json()) as {
            choices?: { message?: { content?: string } }[];
          };
          let answerText = parsed1.choices?.[0]?.message?.content?.trim() ?? '';
          let piLoopPasses = 1;

          if (wantsPiLoop && answerText) {
            const upstream2 = await fetchWithTimeout(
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
                    { role: 'assistant', content: answerText },
                    { role: 'user', content: piCritiquePrompt },
                  ],
                }),
              },
              25000
            );
            if (upstream2.ok) {
              const parsed2 = (await upstream2.json()) as {
                choices?: { message?: { content?: string } }[];
              };
              if (parsed2.choices?.[0]?.message?.content?.trim()) {
                answerText = parsed2.choices[0].message.content.trim();
                piLoopPasses = 2;
              }
            }
          }

          recordUsageAndRespond({
            providerId: profile.providerId,
            piLoopPasses,
            answerText,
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
          const upstream1 = await fetchWithTimeout(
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
          if (!upstream1.ok) {
            const errText = await upstream1.text();
            res.status(502).json({
              ok: false,
              code: 'FRONTIER_UPSTREAM_ERROR',
              detail: `anthropic returned ${upstream1.status}: ${errText.slice(0, 220)}`,
            });
            return;
          }
          const parsed1 = (await upstream1.json()) as {
            content?: { text?: string }[];
          };
          let answerText = parsed1.content?.[0]?.text?.trim() ?? '';
          let piLoopPasses = 1;

          if (wantsPiLoop && answerText) {
            const upstream2 = await fetchWithTimeout(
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
                  messages: [
                    { role: 'user', content: groundedUserPrompt },
                    { role: 'assistant', content: answerText },
                    { role: 'user', content: piCritiquePrompt },
                  ],
                }),
              },
              25000
            );
            if (upstream2.ok) {
              const parsed2 = (await upstream2.json()) as {
                content?: { text?: string }[];
              };
              if (parsed2.content?.[0]?.text?.trim()) {
                answerText = parsed2.content[0].text.trim();
                piLoopPasses = 2;
              }
            }
          }

          recordUsageAndRespond({
            providerId: 'anthropic',
            piLoopPasses,
            answerText,
          });
          return;
        }
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Local or upstream runtime unavailable';
        res.status(503).json({
          ok: false,
          code:
            profile.locality === 'LOCAL_EDGE'
              ? 'LOCAL_DAEMON_UNREACHABLE'
              : 'FRONTIER_UPSTREAM_ERROR',
          detail: `${profile.label} unreachable (${message}). Ensure Ollama / llama.cpp / subscription bridge is running or switch to Cold Extractive Engine.`,
          pullCommand: profile.pullCommand,
        });
      }
    }
  );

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
