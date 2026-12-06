import type { ModelDeploymentFit, ModelProfileSpec } from '../types/bizra';
import {
  HARU_4B_VOICE_SPEC,
  RAM_OS_RESERVE_MIN_GB,
  TITAN_18_HX_SPEC,
  VRAM_SAFETY_CEILING_GB,
} from './hostSubstrate';

/**
 * Sovereign Model Profiles balancing:
 * 1) Local Edge-First models running inside MSI Titan 18 HX (15.0 GB RTX 4090 VRAM ceiling + 128 GB DDR5)
 * 2) Optional Multi-Provider Frontier API routes (server-side env keys only)
 * 3) Deterministic Cold Extractive baseline (zero model needed)
 */
export const SOVEREIGN_MODEL_CATALOG: ModelProfileSpec[] = [
  {
    id: 'gemma4-12b-local',
    label: 'Gemma 4 12B · Q4_K_M (Local RTX 4090)',
    providerId: 'local-ollama',
    locality: 'LOCAL_EDGE',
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
    label: 'OpenRouter Multi-Model Gateway (Server Proxy)',
    providerId: 'openrouter',
    locality: 'FRONTIER_API',
    runtimeModelTag: 'qwen/qwen3-235b-a22b',
    paramsSummary: 'Multi-Provider',
    activeParamsSummary: 'Frontier Gateway',
    quantization: 'Managed Router API',
    weightGb: 0,
    kvCacheGb: 0,
    architectureNote:
      'Routes across open-weight and frontier cloud models via server-side OPENROUTER_API_KEY with Cold Gate enforcement on return.',
    supportsPiLoopAdapter: false,
    pullCommand: 'Configured server-side via OPENROUTER_API_KEY environment secret',
  },
  {
    id: 'cold-extractive',
    label: 'Cold Extractive Constitution (Deterministic Zero-Model)',
    providerId: 'cold-extractive',
    locality: 'COLD_CONSTITUTION',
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

export function findModelProfile(modelId: string): ModelProfileSpec {
  return (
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
}): ModelDeploymentFit {
  const model = findModelProfile(params.modelId);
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
        : `${model.label} uses 0 GB local VRAM; all inference runs deterministically or via server-side API.`,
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

export function buildModelfileSnippet(modelId: string): string {
  const model = findModelProfile(modelId);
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
  return model.pullCommand;
}
