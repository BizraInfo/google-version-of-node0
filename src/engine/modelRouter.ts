import type {
  ModelConnectionMode,
  ModelDeploymentFit,
  ModelProfileSpec,
  ModelProviderId,
  SubscriptionCliBinary,
  SubscriptionEcosystem,
  SubscriptionUsageRecord,
} from '../types/bizra.ts';
import {
  HARU_4B_VOICE_SPEC,
  RAM_OS_RESERVE_MIN_GB,
  TITAN_18_HX_SPEC,
  VRAM_SAFETY_CEILING_GB,
} from './hostSubstrate.ts';
import { sha256HexRaw } from './canonicalCodec.ts';

/**
 * Sovereign Model Profiles balancing:
 * 1) Local Edge-First models running inside MSI Titan 18 HX (15.0 GB RTX 4090 VRAM ceiling + 128 GB DDR5)
 * 2) Optional Multi-Provider Frontier API & App Subscription Account Bridges (CLI / Loopback / OAuth PKCE)
 * 3) Deterministic Cold Extractive baseline (zero model needed)
 */
export const SOVEREIGN_MODEL_CATALOG: ModelProfileSpec[] = [
  {
    id: 'gemma4-12b-local',
    label: 'Gemma 4 12B · Q4_K_M (Local RTX 4090)',
    providerId: 'local-ollama',
    locality: 'LOCAL_EDGE',
    connectionMode: 'LOCAL_DAEMON',
    subscriptionEcosystem: 'local-edge',
    runtimeModelTag: 'gemma4:12b-q4_k_m',
    paramsSummary: '12B Dense',
    activeParamsSummary: '12B / token',
    quantization: 'Q4_K_M',
    weightGb: 7.4,
    kvCacheGb: 2.4,
    architectureNote:
      'Fits 100% natively inside the RTX 4090 15.0 GB ceiling (9.8 GB total; leaves full room for +3.2 GB Haru-4B co-resident voice duplexer at 13.0 GB total).',
    supportsPiLoopAdapter: false,
    pullCommand: 'ollama pull gemma4:12b-q4_k_m && ollama run gemma4:12b-q4_k_m',
  },
  {
    id: 'qwen38-27b-piloop',
    label: 'Qwen 3.8 27B + Pi-Loop HF Adapter (Local Hybrid)',
    providerId: 'local-ollama',
    locality: 'LOCAL_EDGE',
    connectionMode: 'LOCAL_DAEMON',
    subscriptionEcosystem: 'local-edge',
    runtimeModelTag: 'qwen3.8:27b-pi-loop-q4',
    paramsSummary: '27B + Pi-Loop LoRA',
    activeParamsSummary: '27B + 2-Pass Loop',
    quantization: 'Q4_K_M + HF Pi-Loop',
    weightGb: 16.8,
    kvCacheGb: 2.8,
    architectureNote:
      'Applies Hugging Face Pi-Loop recursive adapter for multi-pass reasoning gains; pins 11.4 GB hot layers on RTX 4090 + spills remaining 8.2 GB cleanly onto 128 GB DDR5 host RAM.',
    supportsPiLoopAdapter: true,
    piLoopAdapterRepo: 'huggingface.co/piloop-adapters/qwen3.8-27b-pi-loop',
    pullCommand:
      'ollama create qwen3.8:27b-pi-loop-q4 -f Modelfile.qwen38-piloop && ollama run qwen3.8:27b-pi-loop-q4',
  },
  {
    id: 'qwen4-35b-a3b-moe',
    label: 'Qwen 4 35B-A3B · MoE 3B Active (Local Sparse)',
    providerId: 'local-ollama',
    locality: 'LOCAL_EDGE',
    connectionMode: 'LOCAL_DAEMON',
    subscriptionEcosystem: 'local-edge',
    runtimeModelTag: 'qwen4:35b-a3b-q4_k_m',
    paramsSummary: '35B Sparse MoE',
    activeParamsSummary: '3B Active / token',
    quantization: 'Q4_K_M MoE',
    weightGb: 20.4,
    kvCacheGb: 2.2,
    architectureNote:
      'Routes only 3B active expert parameters per token. Pins shared attention, KV cache, and hot experts inside 11.4 GB RTX 4090 VRAM while keeping cold experts in 128 GB DDR5 for fast throughput.',
    supportsPiLoopAdapter: true,
    piLoopAdapterRepo: 'huggingface.co/Qwen/Qwen4-35B-A3B-Instruct',
    pullCommand:
      'llama-server -hf Qwen/Qwen4-35B-A3B-GGUF:Q4_K_M --n-gpu-layers 28 -ot "exps=CPU" --port 8080',
  },
  {
    id: 'gemini-4-hydrogen',
    label: 'Gemini 4 Hydrogen · Google Frontier (Server Proxy)',
    providerId: 'gemini',
    locality: 'FRONTIER_API',
    connectionMode: 'SERVER_ENV_API',
    subscriptionEcosystem: 'api-only',
    runtimeModelTag: 'gemini-4-hydrogen',
    paramsSummary: 'Cloud Frontier',
    activeParamsSummary: 'Cloud Fast Reasoning',
    quantization: 'Managed Frontier API',
    weightGb: 0,
    kvCacheGb: 0,
    architectureNote:
      'Calls @google/genai strictly on Express server (/api/mission/synthesize) using GEMINI_API_KEY env secret; constrained by local Cold Constitution citations.',
    supportsPiLoopAdapter: false,
    pullCommand: 'Configured server-side via GEMINI_API_KEY (Settings > Secrets)',
  },
  {
    id: 'openai-frontier',
    label: 'OpenAI GPT-4o / o3-mini (Server Proxy)',
    providerId: 'openai',
    locality: 'FRONTIER_API',
    connectionMode: 'SERVER_ENV_API',
    subscriptionEcosystem: 'api-only',
    runtimeModelTag: 'gpt-4o-mini',
    paramsSummary: 'Cloud Frontier',
    activeParamsSummary: 'OpenAI Provider',
    quantization: 'Managed Frontier API',
    weightGb: 0,
    kvCacheGb: 0,
    architectureNote:
      'Optional multi-provider frontier route calling OpenAI API strictly server-side via OPENAI_API_KEY; zero keys in browser.',
    supportsPiLoopAdapter: false,
    pullCommand: 'Configured server-side via OPENAI_API_KEY environment secret',
  },
  {
    id: 'anthropic-frontier',
    label: 'Anthropic Claude Sonnet 4 (Server Proxy)',
    providerId: 'anthropic',
    locality: 'FRONTIER_API',
    connectionMode: 'SERVER_ENV_API',
    subscriptionEcosystem: 'api-only',
    runtimeModelTag: 'claude-sonnet-4-20250514',
    paramsSummary: 'Cloud Frontier',
    activeParamsSummary: 'Anthropic Provider',
    quantization: 'Managed Frontier API',
    weightGb: 0,
    kvCacheGb: 0,
    architectureNote:
      'Optional multi-provider frontier route calling Anthropic Messages API strictly server-side via ANTHROPIC_API_KEY.',
    supportsPiLoopAdapter: false,
    pullCommand: 'Configured server-side via ANTHROPIC_API_KEY environment secret',
  },
  {
    id: 'openrouter-multi',
    label: 'OpenRouter Multi-Model (OAuth / Server Key)',
    providerId: 'openrouter',
    locality: 'FRONTIER_API',
    connectionMode: 'OAUTH_ACCOUNT',
    subscriptionEcosystem: 'openrouter-oauth',
    subscriptionTierLabel: 'OpenRouter Account (OAuth PKCE)',
    runtimeModelTag: 'qwen/qwen3-235b-a22b',
    paramsSummary: 'Multi-Provider',
    activeParamsSummary: 'OAuth or API Key',
    quantization: 'OAuth Account Connect',
    weightGb: 0,
    kvCacheGb: 0,
    architectureNote:
      'Connect your OpenRouter account in 1 click via OAuth PKCE popup (no manual key paste) or OPENROUTER_API_KEY server secret.',
    supportsPiLoopAdapter: false,
    pullCommand: 'Connect via OAuth Popup inside Model Router Studio',
  },
  {
    id: 'cold-extractive',
    label: 'Cold Extractive Constitution (Deterministic Zero-Model)',
    providerId: 'cold-extractive',
    locality: 'COLD_CONSTITUTION',
    connectionMode: 'COLD_CONSTITUTION',
    subscriptionEcosystem: 'local-edge',
    runtimeModelTag: 'bizra.cold-extractive.v1',
    paramsSummary: '0B (Deterministic)',
    activeParamsSummary: '100% Citation-Bound',
    quantization: 'Pure Hash Index',
    weightGb: 0,
    kvCacheGb: 0,
    architectureNote:
      'Pure local SHA-256 indexed synthesis across your dropped Memory Vault files and WAL receipts with zero external calls and zero hallucination risk.',
    supportsPiLoopAdapter: false,
    pullCommand: 'Always active offline in browser and Node0 server',
  },
];

export interface SubscriptionBridgePreset {
  id: string;
  label: string;
  ecosystem: SubscriptionEcosystem;
  providerId: ModelProviderId;
  connectionMode: ModelConnectionMode;
  runtimeModelTag: string;
  subscriptionTierLabel: string;
  cliBinaryName?: SubscriptionCliBinary;
  cliCommandHint: string;
  loopbackEndpointUrl?: string;
  dailyQuotaCap: number;
  note: string;
}

export const SUBSCRIPTION_BRIDGE_PRESETS: SubscriptionBridgePreset[] = [
  {
    id: 'preset-claude-pro-cli',
    label: 'Claude Sonnet / Opus (Claude Pro / Max CLI)',
    ecosystem: 'claude-pro',
    providerId: 'anthropic',
    connectionMode: 'APP_SUBSCRIPTION_CLI',
    runtimeModelTag: 'claude-sonnet-4-5',
    subscriptionTierLabel: 'Claude Pro / Max ($20-$100/mo)',
    cliBinaryName: 'claude',
    cliCommandHint: 'npm i -g @anthropic-ai/claude-code && claude login',
    dailyQuotaCap: 45,
    note: 'Uses your signed-in Claude app subscription session via official Claude Code CLI on Node0—zero pay-per-token API charges.',
  },
  {
    id: 'preset-chatgpt-plus-codex',
    label: 'GPT-5 / Codex (ChatGPT Plus / Pro CLI)',
    ecosystem: 'chatgpt-plus',
    providerId: 'openai',
    connectionMode: 'APP_SUBSCRIPTION_CLI',
    runtimeModelTag: 'gpt-5-codex',
    subscriptionTierLabel: 'ChatGPT Plus / Pro ($20-$200/mo)',
    cliBinaryName: 'codex',
    cliCommandHint: 'npm i -g @openai/codex && codex login',
    dailyQuotaCap: 50,
    note: 'Links your ChatGPT Plus/Pro app subscription via OpenAI Codex CLI on your host machine under strict ZANN_ZERO Vault grounding.',
  },
  {
    id: 'preset-google-ai-pro-cli',
    label: 'Gemini 4 Pro (Google AI Pro Subscription CLI)',
    ecosystem: 'google-ai-pro',
    providerId: 'gemini',
    connectionMode: 'APP_SUBSCRIPTION_CLI',
    runtimeModelTag: 'gemini-4-pro',
    subscriptionTierLabel: 'Google AI Pro / Ultra ($20/mo)',
    cliBinaryName: 'gemini',
    cliCommandHint: 'npm i -g @google/gemini-cli && gemini',
    dailyQuotaCap: 60,
    note: 'Routes via Google Account OAuth inside official Gemini CLI using your Google AI subscription allowance.',
  },
  {
    id: 'preset-copilot-pro-bridge',
    label: 'GitHub Copilot Pro (Claude + GPT Loopback Bridge)',
    ecosystem: 'copilot-pro',
    providerId: 'openai',
    connectionMode: 'APP_LOOPBACK_BRIDGE',
    runtimeModelTag: 'claude-sonnet-4',
    subscriptionTierLabel: 'GitHub Copilot Pro ($10/mo)',
    cliCommandHint: 'npx copilot-api@latest start --port 4141',
    loopbackEndpointUrl: 'http://127.0.0.1:4141/v1',
    dailyQuotaCap: 80,
    note: 'Connects to a local loopback OpenAI-compatible bridge signed into your GitHub Copilot Pro account on 127.0.0.1.',
  },
  {
    id: 'preset-openrouter-oauth-claude',
    label: 'Claude / DeepSeek / Qwen Frontier (OpenRouter OAuth)',
    ecosystem: 'openrouter-oauth',
    providerId: 'openrouter',
    connectionMode: 'OAUTH_ACCOUNT',
    runtimeModelTag: 'anthropic/claude-sonnet-4',
    subscriptionTierLabel: 'OpenRouter Account (1-Click OAuth)',
    cliCommandHint: 'Click "Connect OpenRouter OAuth" in Model Router Studio',
    dailyQuotaCap: 100,
    note: 'Authorizes directly inside an OAuth PKCE popup on openrouter.ai without ever pasting an API key into the browser.',
  },
];

export function sanitizeLoopbackBridgeUrl(rawUrl: string): {
  valid: boolean;
  normalizedUrl: string | null;
  reason?: string;
} {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: false, normalizedUrl: null, reason: 'Loopback URL is required.' };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, normalizedUrl: null, reason: 'Invalid URL format.' };
  }

  if (parsed.protocol !== 'http:') {
    return {
      valid: false,
      normalizedUrl: null,
      reason: 'Only http:// loopback bridges on this host are allowed.',
    };
  }
  if (parsed.username || parsed.password) {
    return {
      valid: false,
      normalizedUrl: null,
      reason: 'Embedded URL credentials are not permitted.',
    };
  }

  const host = parsed.hostname.toLowerCase();
  if (host !== '127.0.0.1' && host !== 'localhost' && host !== '[::1]') {
    return {
      valid: false,
      normalizedUrl: null,
      reason:
        'Remote hosts rejected (SSRF guard): subscription bridges must bind to 127.0.0.1 or localhost.',
    };
  }

  const portNum = Number(parsed.port || '80');
  if (!Number.isInteger(portNum) || portNum < 1024 || portNum > 65535) {
    return {
      valid: false,
      normalizedUrl: null,
      reason: 'Bridge port must be between 1024 and 65535.',
    };
  }

  const cleanPath = parsed.pathname.replace(/\/+$/, '');
  const normalizedPath = cleanPath || '/v1';
  const normalizedUrl = `http://${host === 'localhost' ? '127.0.0.1' : host}:${portNum}${normalizedPath}`;
  return { valid: true, normalizedUrl };
}

export interface CreateCustomModelInput {
  label: string;
  runtimeModelTag: string;
  providerId: ModelProviderId;
  connectionMode: ModelConnectionMode;
  subscriptionEcosystem: SubscriptionEcosystem;
  subscriptionTierLabel?: string;
  cliBinaryName?: SubscriptionCliBinary;
  loopbackEndpointUrl?: string;
  dailyQuotaCap?: number;
  architectureNote?: string;
}

export function createCustomModelProfile(input: CreateCustomModelInput): {
  ok: boolean;
  profile?: ModelProfileSpec;
  error?: string;
} {
  const label = input.label.trim().slice(0, 84);
  const runtimeModelTag = input.runtimeModelTag.trim().slice(0, 96);
  if (!label || !runtimeModelTag) {
    return {
      ok: false,
      error: 'Both Display Name and Model Tag (e.g. claude-sonnet-4-5 or gpt-5-codex) are required.',
    };
  }
  if (!/^[A-Za-z0-9._:/-]+$/.test(runtimeModelTag)) {
    return {
      ok: false,
      error: 'Model Tag may only contain letters, numbers, and . _ : / - characters.',
    };
  }

  let normalizedLoopback: string | undefined;
  if (input.connectionMode === 'APP_LOOPBACK_BRIDGE') {
    const check = sanitizeLoopbackBridgeUrl(input.loopbackEndpointUrl ?? '');
    if (!check.valid || !check.normalizedUrl) {
      return { ok: false, error: check.reason || 'Invalid loopback bridge URL.' };
    }
    normalizedLoopback = check.normalizedUrl;
  }

  const cliBinaryName: SubscriptionCliBinary | undefined =
    input.connectionMode === 'APP_SUBSCRIPTION_CLI'
      ? input.cliBinaryName ??
        (input.providerId === 'anthropic'
          ? 'claude'
          : input.providerId === 'gemini'
            ? 'gemini'
            : 'codex')
      : undefined;

  const dailyQuotaCap =
    typeof input.dailyQuotaCap === 'number' &&
    Number.isFinite(input.dailyQuotaCap) &&
    input.dailyQuotaCap >= 1
      ? Math.min(2000, Math.round(input.dailyQuotaCap))
      : undefined;

  const slug = sha256HexRaw(
    `${label}|${runtimeModelTag}|${input.connectionMode}|${normalizedLoopback ?? ''}`
  ).slice(0, 8);

  const tierLabel =
    input.subscriptionTierLabel?.trim().slice(0, 60) ||
    (input.connectionMode === 'APP_SUBSCRIPTION_CLI'
      ? 'App Subscription CLI'
      : input.connectionMode === 'APP_LOOPBACK_BRIDGE'
        ? 'Loopback Subscription Proxy'
        : input.connectionMode === 'OAUTH_ACCOUNT'
          ? 'OAuth Account Link'
          : 'Server Env Secret');

  const isLocalLocality =
    input.connectionMode === 'LOCAL_DAEMON' ||
    input.providerId === 'local-ollama' ||
    input.providerId === 'local-llamacpp';

  const cliHint =
    cliBinaryName === 'claude'
      ? 'claude login'
      : cliBinaryName === 'codex'
        ? 'codex login'
        : cliBinaryName === 'gemini'
          ? 'gemini'
          : normalizedLoopback || 'Connect via Express router';

  return {
    ok: true,
    profile: {
      id: `custom-${slug}`,
      label,
      providerId: input.providerId,
      locality: isLocalLocality ? 'LOCAL_EDGE' : 'FRONTIER_API',
      connectionMode: input.connectionMode,
      subscriptionEcosystem: input.subscriptionEcosystem,
      subscriptionTierLabel: tierLabel,
      runtimeModelTag,
      paramsSummary: tierLabel,
      activeParamsSummary:
        input.connectionMode === 'APP_SUBSCRIPTION_CLI'
          ? `CLI · ${cliBinaryName}`
          : input.connectionMode === 'APP_LOOPBACK_BRIDGE'
            ? 'Loopback Bridge'
            : input.connectionMode === 'OAUTH_ACCOUNT'
              ? 'OAuth Account'
              : 'Server Proxy',
      quantization: tierLabel,
      weightGb: isLocalLocality ? 7.0 : 0,
      kvCacheGb: isLocalLocality ? 2.0 : 0,
      architectureNote:
        input.architectureNote?.trim().slice(0, 240) ||
        `Custom frontier profile routed via ${tierLabel} (${runtimeModelTag}) under Cold Constitution ZANN_ZERO grounding.`,
      supportsPiLoopAdapter: false,
      pullCommand: cliHint,
      cliBinaryName,
      cliCommandHint: cliHint,
      loopbackEndpointUrl: normalizedLoopback,
      dailyQuotaCap,
      isCustom: true,
    },
  };
}

export function evaluateSubscriptionQuota(params: {
  model: ModelProfileSpec;
  usageMap?: Record<string, SubscriptionUsageRecord>;
  todayIso?: string;
}): {
  usedToday: number;
  cap: number | null;
  remaining: number | null;
  withinQuota: boolean;
} {
  const today = (params.todayIso || new Date().toISOString()).slice(0, 10);
  const record = params.usageMap?.[params.model.id];
  const usedToday = record && record.dateIso === today ? record.callsUsed : 0;
  const cap =
    typeof params.model.dailyQuotaCap === 'number' && params.model.dailyQuotaCap > 0
      ? params.model.dailyQuotaCap
      : null;

  if (cap === null) {
    return { usedToday, cap: null, remaining: null, withinQuota: true };
  }
  const remaining = Math.max(0, cap - usedToday);
  return {
    usedToday,
    cap,
    remaining,
    withinQuota: usedToday < cap,
  };
}

export function findModelProfile(
  modelId: string,
  customModels: ModelProfileSpec[] = []
): ModelProfileSpec {
  return (
    customModels.find((m) => m.id === modelId) ??
    SOVEREIGN_MODEL_CATALOG.find((m) => m.id === modelId) ??
    SOVEREIGN_MODEL_CATALOG[0]
  );
}

/**
 * Evaluates exact MSI Titan 18 HX (RTX 4090 16 GB VRAM -> 15.0 GB safe cap + 128 GB DDR5)
 * placement and Haru-4B (+3.2 GB) co-residency fit for any local or frontier model.
 */
export function evaluateModelDeploymentFit(params: {
  modelId: string;
  enableHaru4bVoice: boolean;
  hostRamGb?: number;
  vramCeilingGb?: number;
  customModels?: ModelProfileSpec[];
}): ModelDeploymentFit {
  const model = findModelProfile(params.modelId, params.customModels);
  const vramCeilingGb =
    params.vramCeilingGb ?? VRAM_SAFETY_CEILING_GB;
  const hostRamGb = params.hostRamGb ?? TITAN_18_HX_SPEC.totalRamGb;
  const voiceVramGb = params.enableHaru4bVoice
    ? HARU_4B_VOICE_SPEC.vramEstimateGb
    : 0;

  if (
    model.locality === 'FRONTIER_API' ||
    model.locality === 'COLD_CONSTITUTION'
  ) {
    return {
      model,
      enableHaru4bVoice: params.enableHaru4bVoice,
      gpuVramUsedGb: Number(voiceVramGb.toFixed(1)),
      gpuVramCeilingGb: vramCeilingGb,
      hostRamOffloadGb: 0,
      voiceVramGb,
      fitsPureGpu: voiceVramGb <= vramCeilingGb,
      fitsHybridTitanHost: true,
      deploymentMode: 'CLOUD_ZERO_LOCAL_VRAM',
      advisory: params.enableHaru4bVoice
        ? `${model.label} uses 0 GB local LLM VRAM; Haru-4B (${HARU_4B_VOICE_SPEC.backbone}) holds ${voiceVramGb.toFixed(1)} GB inside the ${vramCeilingGb.toFixed(1)} GB cap.`
        : `${model.label} uses 0 GB local VRAM; all inference runs deterministically or via ${model.subscriptionTierLabel || 'server-side account/API'}.`,
    };
  }

  const totalModelMem = Number((model.weightGb + model.kvCacheGb).toFixed(1));
  const gpuRoomForModel = Math.max(0, Number((vramCeilingGb - voiceVramGb).toFixed(1)));
  const fitsPureGpu = totalModelMem <= gpuRoomForModel;

  const gpuModelAllocation = fitsPureGpu
    ? totalModelMem
    : Math.min(gpuRoomForModel, Number((vramCeilingGb - voiceVramGb - 0.4).toFixed(1)));
  const gpuVramUsedGb = Number((gpuModelAllocation + voiceVramGb).toFixed(1));
  const hostRamOffloadGb = Number(
    Math.max(0, totalModelMem - gpuModelAllocation).toFixed(1)
  );
  const availableHostRam = hostRamGb - RAM_OS_RESERVE_MIN_GB;
  const fitsHybridTitanHost =
    gpuVramUsedGb <= vramCeilingGb && hostRamOffloadGb <= availableHostRam;

  const deploymentMode = !fitsHybridTitanHost
    ? 'BLOCKED_SUBSTRATE'
    : fitsPureGpu
      ? 'PURE_RTX4090_GPU'
      : 'HYBRID_GPU_DDR5_OFFLOAD';

  const advisory =
    deploymentMode === 'PURE_RTX4090_GPU'
      ? `Fits 100% natively in RTX 4090 (${gpuVramUsedGb.toFixed(1)}/${vramCeilingGb.toFixed(1)} GB VRAM${params.enableHaru4bVoice ? ' including Haru-4B 3.2 GB' : ''}).`
      : deploymentMode === 'HYBRID_GPU_DDR5_OFFLOAD'
        ? `Hybrid GPU+DDR5 active: ${gpuModelAllocation.toFixed(1)} GB hot layers/attention on RTX 4090 + ${hostRamOffloadGb.toFixed(1)} GB offloaded cleanly into ${availableHostRam} GB available DDR5${params.enableHaru4bVoice ? ' (Haru-4B 3.2 GB preserved)' : ''}.`
        : `Blocked under 15.0 GB GPU / ${availableHostRam} GB DDR5 safety bounds.`;

  return {
    model,
    enableHaru4bVoice: params.enableHaru4bVoice,
    gpuVramUsedGb,
    gpuVramCeilingGb: vramCeilingGb,
    hostRamOffloadGb,
    voiceVramGb,
    fitsPureGpu,
    fitsHybridTitanHost,
    deploymentMode,
    advisory,
  };
}

export function buildModelfileSnippet(
  modelId: string,
  customModels: ModelProfileSpec[] = []
): string {
  const model = findModelProfile(modelId, customModels);
  if (model.id === 'qwen38-27b-piloop') {
    return `# Modelfile.qwen38-piloop — Qwen 3.8 27B + Hugging Face Pi-Loop Adapter
FROM qwen3.8:27b-instruct-q4_K_M
ADAPTER https://huggingface.co/piloop-adapters/qwen3.8-27b-pi-loop
PARAMETER num_ctx 32768
PARAMETER num_gpu 38
SYSTEM "You are DEMA on Node0. Explain strictly from supplied Vault SHA-256 chunks and WAL receipts. Never invent external facts."`;
  }
  if (model.id === 'qwen4-35b-a3b-moe') {
    return `# Qwen 4 35B-A3B MoE — Hybrid RTX 4090 Attention + DDR5 Cold Experts
ollama pull qwen4:35b-a3b-q4_k_m
# Or llama.cpp offloading cold FFN experts (-ot "exps=CPU") to 128 GB DDR5:
llama-server -hf Qwen/Qwen4-35B-A3B-GGUF:Q4_K_M --ctx-size 32768 --n-gpu-layers 28 -ot "exps=CPU" --port 8080`;
  }
  if (model.id === 'gemma4-12b-local') {
    return `# Gemma 4 12B (Q4_K_M) — 100% Pure RTX 4090 Co-Resident with Haru-4B
ollama pull gemma4:12b-q4_k_m
OLLAMA_MAX_LOADED_MODELS=2 OLLAMA_GPU_OVERHEAD=1073741824 ollama serve`;
  }
  if (model.connectionMode === 'APP_SUBSCRIPTION_CLI') {
    return `# Subscription CLI Link (${model.subscriptionTierLabel || model.providerId})
${model.cliCommandHint || `${model.cliBinaryName} login`}
# Runs locally inside BIZRA Node0 using your app subscription quota`;
  }
  if (model.connectionMode === 'APP_LOOPBACK_BRIDGE') {
    return `# Loopback Subscription Bridge (${model.loopbackEndpointUrl || 'http://127.0.0.1:4141/v1'})
${model.cliCommandHint || 'Start local subscription bridge on 127.0.0.1'}`;
  }
  return model.pullCommand;
}

