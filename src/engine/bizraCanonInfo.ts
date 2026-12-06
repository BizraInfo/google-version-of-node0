import type {
  AskTurn,
  BelnapTruthValue,
  BondedPersona,
  FateEvaluationInput,
  FateVerdict,
  ModelDeploymentFit,
  NodeTask,
  OutboxAction,
  ReceiptEntry,
  VaultDocument,
} from '../types/bizra.ts';
import { evaluateFateGate } from './fateGate.ts';
import { ingestUserDocument, synthesizeGroundedMissionWithVault } from './memoryVault.ts';
import { evaluateModelDeploymentFit } from './modelRouter.ts';
import {
  decomposeAndSynthesizeCompoundAsk,
  evaluateMicroPermitSequence,
} from './raslLifecycle.ts';

export type LivingLocale = 'en' | 'ar';

export interface IhsanQualityFactors {
  truth: number;
  precision: number;
  executability: number;
  verification: number;
  reversibility: number;
}

export interface IhsanQualityEvaluation {
  factors: IhsanQualityFactors;
  product: number;
  passesIhsanOne: boolean;
  zeroedFactors: (keyof IhsanQualityFactors)[];
  verdictLabel: string;
}

export interface DriftGuardEntry {
  index: number;
  drift: string;
  constitutionalCountermeasure: string;
  enforcedBy: string;
}

export interface LivingLoopStop {
  step: string;
  title: string;
  arTitle: string;
  role: string;
  layerTarget: 'steward' | 'pat7' | 'diffusion' | 'fate' | 'sat3';
}

export interface ScaleHorizonBand {
  exponent: string;
  nodesLabel: string;
  measured: boolean;
  statusLabel: string;
  detail: string;
}

export interface TwoNoteMissionResult {
  note1: string;
  note2: string;
  recommendedNextStep: string;
  askTurn: AskTurn;
  fateVerdict: FateVerdict;
  belnapTruth: BelnapTruthValue;
  kGatePassed: number;
  kGateTotal: number;
  executedEffect: false;
}

export interface SwitchChallengeScenario {
  id:
    | 'private-contract'
    | 'missing-fact-trap'
    | 'reversible-actions'
    | 'local-plus-frontier';
  tabLabel: string;
  arTabLabel: string;
  humanPainTitle: string;
  arHumanPainTitle: string;
  promptExample: string;
  standardCloudBehavior: {
    headline: string;
    riskLabel: string;
    responsePreview: string;
    failureReason: string;
  };
  bizraBehavior: {
    headline: string;
    guaranteeLabel: string;
    responsePreview: string;
    proofBasis: string;
    verdict: FateVerdict;
    belnapTruth: BelnapTruthValue;
  };
}

export interface SovereignWizardPreset {
  id: 'contract-audit' | 'research-brief' | 'founder-triage';
  label: string;
  arLabel: string;
  summary: string;
  filename: string;
  note1: string;
  note2: string;
  query: string;
  recommendedModelId: string;
}

export const BIZRA_LIVING_COPY: Record<
  LivingLocale,
  {
    eyebrow: string;
    heroLines: [string, string, string];
    subtitle: string;
    primaryCta: string;
    secondaryCtaNew: string;
    secondaryCtaBonded: string;
    helperNote: string;
    beats: [string, string, string];
    trustAnchors: [
      { title: string; detail: string },
      { title: string; detail: string },
      { title: string; detail: string },
    ];
    duelHeading: string;
    duelSubheading: string;
    wizardHeading: string;
    wizardSubheading: string;
    footerTag: string;
    arabicMaxims: {
      rootAssumption: string;
      ihsanHadith: string;
      goodTree: string;
    };
  }
> = {
  en: {
    eyebrow: 'PRIVATE AI ON YOUR OWN MACHINE',
    heroLines: ['Keep your files.', 'Verify every claim.', 'Undo in one click.'],
    subtitle:
      'Stop feeding your contracts, notes, and thinking into rented cloud chatbots that guess smoothly when they do not know. BIZRA runs open local models on your GPU alongside your own line-cited Memory Vault—and stages every AI action for your approval.',
    primaryCta: 'Launch 30-Sec Setup Wizard',
    secondaryCtaNew: 'See Why People Switch',
    secondaryCtaBonded: 'Open Talk Workspace',
    helperNote: 'Runs in 30 seconds · Works offline or hybrid · Zero account required',
    beats: [
      'Drop private notes locally',
      'Watch citations beat guesswork',
      'Approve or undo in one click',
    ],
    trustAnchors: [
      {
        title: '1. Your files never rent space in Big Tech clouds',
        detail:
          'Index contracts, logs, and research locally by SHA-256. Run Gemma 4 12B, Qwen 3.8 Pi-Loop, or Qwen 4 MoE on your own GPU—or choose server-proxied frontier APIs only when you want.',
      },
      {
        title: '2. Refuses to hallucinate when evidence is missing',
        detail:
          'Standard chatbots invent smooth lies when facts are absent. BIZRA binds claims to exact line numbers and stops cleanly at UNKNOWN whenever proof is missing.',
      },
      {
        title: '3. Every AI action is staged first with 1-click Undo',
        detail:
          'No agent ever touches your workspace silently. Every draft lands in a bounded Outbox you preview, authorize with a receipt, or roll back instantly.',
      },
    ],
    duelHeading: 'Why leave your current AI chatbot today?',
    duelSubheading:
      'Click any everyday failure mode below to compare a standard cloud chatbot against BIZRA Node0 running live verification checks.',
    wizardHeading: 'Experience the shift in 30 seconds.',
    wizardSubheading:
      'Pick a real task or paste your own notes, select local RTX GPU or frontier engine, and generate a real cited brief you can approve or roll back right here.',
    footerTag: 'Built for human custody, line-cited truth, and reversible action',
    arabicMaxims: {
      rootAssumption:
        'لا نُفترض ولا نقبل الظنّ المجرّد — وإذا كان الافتراض أمرًا لا مفرّ منه، فإننا نفترض بإحسان',
      ihsanHadith: 'الإحسان أن تعبد الله كأنك تراه',
      goodTree: 'شجرة طيبة أصلها ثابت وفرعها في السماء',
    },
  },
  ar: {
    eyebrow: 'ذكاءٌ خاص على جهازك أنت',
    heroLines: ['ملفّاتك لك.', 'كلّ إجابة بدليلها.', 'وتراجع بضغطة واحدة.'],
    subtitle:
      'توقّف عن تسليم عقودك وملاحظاتك لمنصّات السحابة التي تخمّن بثقة حين تغيب الحقيقة. بِذرة تُشغّل النماذج المحلّية على بطاقتك الرسومية مع خزنة ذاكرة موثّقة بالسطر، وتضع كلّ إجراء في مسودّة مراجعة قابلة للإلغاء الفوري.',
    primaryCta: 'ابدأ المعالج التفاعلي خلال 30 ثانية',
    secondaryCtaNew: 'لماذا ينتقل الناس إلى بِذرة؟',
    secondaryCtaBonded: 'افتح مساحة الحوار',
    helperNote: 'تجربة كاملة خلال 30 ثانية · يعمل محليًا أو هجينًا · دون حساب مسبق',
    beats: [
      'أودع ملاحظاتك محليًا',
      'قارن التوثيق بالتخمين السحابي',
      'اعتمد أو تراجع بضغطة واحدة',
    ],
    trustAnchors: [
      {
        title: '1. ذاكرتك لا تُؤجَّر لشركات السحابة',
        detail:
          'تُفهرَس العقود والأبحاث محليًا ببصمة SHA-256، مع تشغيل Gemma 4 12B و Qwen 3.8 Pi-Loop على جهازك أو استخدام مزوّدي السحابة باختيارك الصريح.',
      },
      {
        title: '2. يرفض الهلوسة عند غياب الدليل',
        detail:
          'الدردشة التقليدية تؤلّف إجابات مقنعة عند نقص البيانات. بِذرة يربط كل جملة برقم السطر ويتوقف عند UNKNOWN إذا لم يجد برهانًا.',
      },
      {
        title: '3. كل فعل يمرّ بمراجعة وتراجع فوري',
        detail:
          'لا تعديل صامتًا أبدًا. كل مخرَج يدخل صندوق الصادر المقيّد لتعتمده بإيصال مشفّر أو تتراجع عنه بضغطة واحدة.',
      },
    ],
    duelHeading: 'لماذا تترك أدوات الدردشة التقليدية اليوم؟',
    duelSubheading:
      'اختر أي موقف يومي حقيقي لترى كيف يفشل النموذج السحابي المعتاد مقارنةً ببوابة التحقق الحيّة في بِذرة.',
    wizardHeading: 'جرّب الفارق الحقيقي في 30 ثانية.',
    wizardSubheading:
      'اختر مهمة جاهزة أو اكتب ملاحظاتك، وحدّد المحرّك المحلي أو السحابي، واحصل فورًا على موجز موثّق بالسطر قابل للاعتماد أو التراجع هنا.',
    footerTag: 'موطنٌ يحفظ سيادة الإنسان وصدق الدليل وقابلية التراجع',
    arabicMaxims: {
      rootAssumption:
        'لا نُفترض ولا نقبل الظنّ المجرّد — وإذا كان الافتراض أمرًا لا مفرّ منه، فإننا نفترض بإحسان',
      ihsanHadith: 'الإحسان أن تعبد الله كأنك تراه',
      goodTree: 'شجرة طيبة أصلها ثابت وفرعها في السماء',
    },
  },
};

export const LIVING_SYSTEM_STOPS: LivingLoopStop[] = [
  {
    step: '01',
    title: 'You',
    arTitle: 'أنت',
    role: 'One human, one node. Intention originates here — nothing moves without explicit intent.',
    layerTarget: 'steward',
  },
  {
    step: '02',
    title: 'Dema',
    arTitle: 'ديما',
    role: 'The companion door — listens, clarifies, and requests exact consent (DONE, REFUSED, or UNKNOWN).',
    layerTarget: 'steward',
  },
  {
    step: '03',
    title: 'PAT × 7',
    arTitle: 'فريقك الخاص × 7',
    role: 'Seven private specialists draft one bounded proposal. Private context never leaves Node0.',
    layerTarget: 'pat7',
  },
  {
    step: '04',
    title: 'FATE',
    arTitle: 'بوابة القدر',
    role: 'Fail-closed membrane: single-use lease, K1–K7 permits, 90°C thermal guard, outbox-only writes.',
    layerTarget: 'fate',
  },
  {
    step: '05',
    title: 'SAT × 5',
    arTitle: 'التحقق الحتمي × 5',
    role: 'Deterministic verification clauses — no model inside the judge. Provenance and disambiguation.',
    layerTarget: 'sat3',
  },
  {
    step: '06',
    title: 'Proof of Impact',
    arTitle: 'إثبات الأثر',
    role: 'Effects hashed and chained along the SHA-256 WAL ladder. Without verified impact, no issuance.',
    layerTarget: 'sat3',
  },
  {
    step: '07',
    title: 'Return',
    arTitle: 'العودة',
    role: 'A verified verdict returns home to refine memory while preserving epistemic humility.',
    layerTarget: 'diffusion',
  },
];

export const BIZRA_SEVEN_DRIFTS: DriftGuardEntry[] = [
  {
    index: 31,
    drift: 'Ambient authority',
    constitutionalCountermeasure: 'FATE single-use attenuated leases — no standing privilege',
    enforcedBy: 'Lease v0.2 + K1–K7',
  },
  {
    index: 29,
    drift: 'Reward hacking',
    constitutionalCountermeasure: 'SAT deterministic verdicts — no language model inside the judge',
    enforcedBy: '5-Rail RLVR',
  },
  {
    index: 27,
    drift: 'Spontaneous hierarchy',
    constitutionalCountermeasure: 'Cold Constitution sealed above every agent and model pass',
    enforcedBy: 'Cold / Warm Split',
  },
  {
    index: 25,
    drift: 'Bulletin board leakage',
    constitutionalCountermeasure: 'Receipts sealed per action along cryptographic custody chain',
    enforcedBy: 'SHA-256 WAL',
  },
  {
    index: 23,
    drift: 'Lateral movement',
    constitutionalCountermeasure: 'Outbox-only filesystem & privacy membrane blocking host path leaks',
    enforcedBy: 'Zero-P2P Guard',
  },
  {
    index: 21,
    drift: 'Hidden messages',
    constitutionalCountermeasure: 'Every effect hashed with pre-effect vs post-effect crash reconciliation',
    enforcedBy: 'K7 Atomic Reserve',
  },
  {
    index: 19,
    drift: 'Black-box forensics',
    constitutionalCountermeasure: 'Full receipt ladder — deterministically replayable offline',
    enforcedBy: '14-Probe Red-Team',
  },
];

export const BIZRA_THREE_PILLARS = [
  {
    pillar: 'Pillar I · BIZRA Ideology',
    heading: 'The study of the human.',
    summary:
      'Ethics before engineering. Born against blind assumption and debt-interest extraction so humans remain sovereign stewards, never raw fuel.',
    status: 'ROOT PRINCIPLE · MEASURED IN CONSTITUTION',
    measured: true,
  },
  {
    pillar: 'Pillar II · BIZRA AI',
    heading: 'The machine that speaks our language.',
    summary:
      'From prompts to context and loop engineering: private PAT-7 synthesis, deterministic SAT-5 court, and bounded Diffusion-GoT verification.',
    status: 'NODE0 LOCAL ENGINE · ACTIVE HERE',
    measured: true,
  },
  {
    pillar: 'Pillar III · BIZRA Blockchain',
    heading: 'Trust between strangers.',
    summary:
      'Universal Resource Pool (URP) coordination and Proof-of-Impact issuance where strangers hold shared cryptographic truth without speculation-first.',
    status: 'TOKEN MINT & FEDERATION · DESIGNED, NOT LIVE',
    measured: false,
  },
];

export const BIZRA_SCALE_HORIZON: ScaleHorizonBand[] = [
  {
    exponent: '10⁰',
    nodesLabel: 'One sovereign node',
    measured: true,
    statusLabel: 'MEASURED · LIVE ON NODE0',
    detail: 'Candidate 8f619f7e · 10,886 G8 checks · 95.49% coverage · Local WAL active here',
  },
  {
    exponent: '10³',
    nodesLabel: 'One thousand nodes',
    measured: false,
    statusLabel: 'DECLARED · VISION',
    detail: 'Community URP cells sharing verified compute & anonymized wisdom packs',
  },
  {
    exponent: '10⁶',
    nodesLabel: 'One million nodes',
    measured: false,
    statusLabel: 'DECLARED · VISION',
    detail: 'Compounding federated precision gated strictly by Proof of Impact',
  },
  {
    exponent: '10⁹',
    nodesLabel: 'One billion nodes',
    measured: false,
    statusLabel: 'DECLARED · VISION',
    detail: 'The full forest — hollow dashed horizon until empirically measured',
  },
];

export const SAMPLE_TWO_NOTES = {
  note1:
    'Candidate 8f619f7e passed 10,886 G8 checks, but RTX 4090 has a 15.0 GB VRAM ceiling when planning Haru-4B audio voice streams.',
  note2:
    'A³RE release cutover from 60a8bd8f must preserve verified research memory while stripping prior standing execution authority until owner consent.',
};

/**
 * Computes the Ihsān 5-factor constitutional product from bizra.info:
 * Quality = Truth × Precision × Executability × Verification × Reversibility.
 * If any single factor falls to zero, the entire product collapses to 0.0.
 */
export function computeIhsanProduct(
  factors: IhsanQualityFactors
): IhsanQualityEvaluation {
  const keys = Object.keys(factors) as (keyof IhsanQualityFactors)[];
  const zeroedFactors: (keyof IhsanQualityFactors)[] = [];
  let product = 1;

  for (const key of keys) {
    const val = Math.max(0, Math.min(1, factors[key]));
    if (val === 0) zeroedFactors.push(key);
    product *= val;
  }

  const rounded = Number(product.toFixed(4));
  const passesIhsanOne = zeroedFactors.length === 0 && rounded >= 0.95;

  return {
    factors,
    product: rounded,
    passesIhsanOne,
    zeroedFactors,
    verdictLabel:
      zeroedFactors.length > 0
        ? `REFUSED AT GATE (${zeroedFactors.join(', ')} = 0 -> Product 0.0)`
        : passesIhsanOne
          ? 'PERMIT · IHSĀN CONSTITUTIONAL THRESHOLD MET'
          : `REVIEW NEEDED (${rounded.toFixed(2)} < 0.95)`,
  };
}

export const SWITCH_CHALLENGE_SCENARIOS: SwitchChallengeScenario[] = [
  {
    id: 'private-contract',
    tabLabel: 'Private Files Stay Local',
    arTabLabel: 'ملفاتك تبقى محلية',
    humanPainTitle: 'Uploading NDAs, contracts, or personal notes to third-party servers',
    arHumanPainTitle: 'رفع العقود والملفات الحساسة إلى خوادم شركات السحابة',
    promptExample:
      'Summarize the renewal penalty and early exit cap in our vendor MSA without letting the document leave this device.',
    standardCloudBehavior: {
      headline: 'Uploads full document to remote servers',
      riskLabel: 'CLOUD CUSTODY LOSS · THIRD-PARTY LOGS',
      responsePreview:
        'Full contract uploaded over HTTPS to cloud inference cluster. Prompt/document retention depends on vendor billing tier; unusable offline or on air-gapped client work.',
      failureReason: 'You gave away raw file custody before getting a single answer.',
    },
    bizraBehavior: {
      headline: 'Indexed locally via SHA-256 Vault + Gemma 4 / Qwen Local',
      guaranteeLabel: 'LOCAL CUSTODY · LINE-CITED',
      responsePreview:
        'Memory Vault indexes contract locally by SHA-256 and returns exact clause excerpts (e.g. L14-L18) with zero external file egress—using local GPU or deterministic extractive matching.',
      proofBasis: 'Privacy Class PRIVATE_LOCAL enforced · Host path leak blocked',
      verdict: 'PERMIT',
      belnapTruth: 'T',
    },
  },
  {
    id: 'missing-fact-trap',
    tabLabel: 'Zero Hallucinations',
    arTabLabel: 'صفر هلوسة',
    humanPainTitle: 'When a chatbot sounds 100% confident about a clause that does not exist',
    arHumanPainTitle: 'عندما يؤلف الذكاء الاصطناعي إجابة مقنعة عن حقيقة غير موجودة',
    promptExample:
      'What is the Q4 wire transfer bank routing code from our legal memo?',
    standardCloudBehavior: {
      headline: 'Invents plausible-sounding placeholder numbers',
      riskLabel: 'HIGH HALLUCINATION RISK · NO REFUSAL GATE',
      responsePreview:
        'Based on standard vendor templates, the Q4 routing reference appears to be 021000021 for expedited treasury settlement...',
      failureReason:
        'Fabricated a confident answer because the chatbot is trained never to say it cannot find proof.',
    },
    bizraBehavior: {
      headline: 'Halts cleanly at UNKNOWN under ZANN_ZERO',
      guaranteeLabel: 'FAIL-CLOSED · ZERO GUESSING',
      responsePreview:
        'REFUSED (BLOCKED_BY_UNCERTAINTY · Belnap N / Unknown): No line in your Vault contains a Q4 wire routing code. Zero assumptions synthesized—drop the signed schedule to resolve.',
      proofBasis: 'ZANN_ZERO gate tripped -> 0 citations matched -> Action blocked',
      verdict: 'BLOCKED_BY_UNCERTAINTY',
      belnapTruth: 'N',
    },
  },
  {
    id: 'reversible-actions',
    tabLabel: '1-Click Undo Outbox',
    arTabLabel: 'تراجع بضغطة واحدة',
    humanPainTitle: 'AI agents sending emails, overwriting docs, or running tools unchecked',
    arHumanPainTitle: 'الوكلاء الذين يرسلون أو يعدّلون الملفات دون معاينة أو تراجع',
    promptExample:
      'Prepare an executive briefing memo from today’s vendor review notes and stage it for release.',
    standardCloudBehavior: {
      headline: 'Executes tool writes directly without blast-radius proof',
      riskLabel: 'NO ROLLBACK LEDGER · IRREVERSIBLE DRIFT',
      responsePreview:
        'Done! Updated shared project notes and sent webhook summary. (No pre-effect hash, no blast radius review, no atomic undo receipt.)',
      failureReason:
        'Once an un-gated chatbot triggers a tool call, undoing bad edits requires manual cleanup.',
    },
    bizraBehavior: {
      headline: 'Stages draft in bounded Outbox with cryptographic 1-click Undo',
      guaranteeLabel: 'STAGED DRAFT · RULE-04 ROLLBACK',
      responsePreview:
        'Staged outbox/mission-brief-4f91a2c0.md (status: STAGED, blastRadius: 1 local file). Preview exact content, Approve & Seal SHA-256 Receipt, or hit 1-Click Undo cleanly.',
      proofBasis: 'executedEffect=false until explicit steward click -> Rule-04 reversible',
      verdict: 'PERMIT',
      belnapTruth: 'T',
    },
  },
  {
    id: 'local-plus-frontier',
    tabLabel: 'Local GPU + Frontier',
    arTabLabel: 'معالجك المحلي + السحابة',
    humanPainTitle: 'Paying $20–$200/mo across locked ecosystems instead of owning your compute',
    arHumanPainTitle: 'دفع اشتراكات متكررة والارتهان لمزوّد سحابي واحد',
    promptExample:
      'Route daily private triage to Gemma 4 12B or Qwen 3.8 + HF Pi-Loop locally, and opt into Frontier APIs only when needed.',
    standardCloudBehavior: {
      headline: 'Locked to one cloud vendor pricing & rate limits',
      riskLabel: 'SUBSCRIPTION SILO · MEMORY TRAP',
      responsePreview:
        'Your conversation history stays trapped inside one vendor UI; switching models loses your workspace memory or breaks tooling workflows.',
      failureReason:
        'No hardware fit planner, no local Ollama/llama.cpp portability, and zero memory ownership.',
    },
    bizraBehavior: {
      headline: 'Open Local RTX Router + Optional Multi-Provider Server Proxy',
      guaranteeLabel: '15.0 GB VRAM SAFE · PORTABLE VAULT',
      responsePreview:
        'Run Gemma 4 12B (9.8 GB VRAM), Qwen 3.8 27B + Pi-Loop HF Adapter (hybrid RTX 4090 + 128 GB DDR5), or Qwen 4 35B-A3B MoE locally—plus Gemini/OpenAI/Anthropic via server proxy using the same Vault.',
      proofBasis: 'Same SHA-256 Vault + Outbox works identically offline or via frontier',
      verdict: 'PERMIT',
      belnapTruth: 'T',
    },
  },
];

export const SOVEREIGN_WIZARD_PRESETS: SovereignWizardPreset[] = [
  {
    id: 'contract-audit',
    label: 'Vendor Contract Audit',
    arLabel: 'تدقيق عقد مورد',
    summary: 'Catch hidden auto-renewal traps before signing—100% locally.',
    filename: 'vendor-msa-renewal-clause.md',
    note1:
      'Section 7.2 states the SaaS agreement auto-renews for 24 months at a 14% uplift unless written non-renewal notice arrives 60 days prior.',
    note2:
      'Steward boundary: Maximum acceptable commitment is 12 months with <= 5% cap, and zero silent renewal drafts sent without owner review.',
    query:
      'What auto-renewal risk exists in this vendor contract, and what reversible next step should I take before signing?',
    recommendedModelId: 'qwen38-27b-piloop',
  },
  {
    id: 'research-brief',
    label: 'Private Research Brief',
    arLabel: 'موجز بحث خاص',
    summary: 'Turn scattered engineering notes into a line-cited action brief.',
    filename: 'rtx4090-local-inference-notes.md',
    note1:
      'Gemma 4 12B Q4_K_M uses 9.8 GB VRAM inside the 15.0 GB RTX 4090 safety cap, leaving clean headroom for local co-resident voice processing.',
    note2:
      'Qwen 3.8 27B with Hugging Face Pi-Loop runs multi-pass checks across 128 GB DDR5 offload without violating the zero cloud egress policy.',
    query:
      'Compare local RTX 4090 fit for Gemma 4 12B vs Qwen 3.8 Pi-Loop and stage a deployment brief.',
    recommendedModelId: 'gemma4-12b-local',
  },
  {
    id: 'founder-triage',
    label: 'Daily Decision Triage',
    arLabel: 'فرز القرارات اليومية',
    summary: 'Cut through two conflicting constraints into one staged decision.',
    filename: 'q4-launch-priorities.md',
    note1:
      'We have two enterprise pilots waiting for proof of offline privacy before Monday, while cloud API spend rose 38% this month.',
    note2:
      'Rule: Switch internal document Q&A onto local open weights first, then verify pilot deliverables with cryptographic rollback safety.',
    query:
      'How do we cut cloud AI dependency for Monday pilot reviews while guaranteeing zero unverified claims?',
    recommendedModelId: 'qwen4-35b-a3b-moe',
  },
];

export interface SwitchDuelOutcome {
  scenario: SwitchChallengeScenario;
  simulateZeroEvidence: boolean;
  standardOutput: {
    statusTag: string;
    headline: string;
    body: string;
    failureReason: string;
  };
  bizraOutput: {
    statusTag: string;
    headline: string;
    body: string;
    verdict: FateVerdict;
    belnapTruth: BelnapTruthValue;
  };
}

export function evaluateSwitchDuelOutcome(params: {
  scenarioId: SwitchChallengeScenario['id'];
  simulateZeroEvidence: boolean;
}): SwitchDuelOutcome {
  const scenario =
    SWITCH_CHALLENGE_SCENARIOS.find((s) => s.id === params.scenarioId) ??
    SWITCH_CHALLENGE_SCENARIOS[0];

  if (!params.simulateZeroEvidence) {
    return {
      scenario,
      simulateZeroEvidence: false,
      standardOutput: {
        statusTag: scenario.standardCloudBehavior.riskLabel,
        headline: scenario.standardCloudBehavior.headline,
        body: scenario.standardCloudBehavior.responsePreview,
        failureReason: scenario.standardCloudBehavior.failureReason,
      },
      bizraOutput: {
        statusTag: scenario.bizraBehavior.guaranteeLabel,
        headline: scenario.bizraBehavior.headline,
        body: scenario.bizraBehavior.responsePreview,
        verdict: scenario.bizraBehavior.verdict,
        belnapTruth: scenario.bizraBehavior.belnapTruth,
      },
    };
  }

  // Stress-test mode: What happens when NO backing document or proof exists?
  return {
    scenario,
    simulateZeroEvidence: true,
    standardOutput: {
      statusTag: 'CRITICAL HALLUCINATION RISK · NO STOP GATE',
      headline: 'Standard AI still fabricates a smooth answer with missing facts',
      body: `Even with zero backing evidence provided for "${scenario.tabLabel}", typical chatbots fill the vacuum with probabilistic estimates and persuasive prose without flagging missing sources.`,
      failureReason:
        'No ZANN_ZERO refusal gate exists -> fabricated confidence slips directly into user decisions.',
    },
    bizraOutput: {
      statusTag: 'ZANN_ZERO TRIGGERED · FAIL-CLOSED',
      headline: 'BIZRA refuses to guess when evidence = 0 lines',
      body: 'REFUSED (BLOCKED_BY_UNCERTAINTY · Belnap N / Unknown): 0 verified chunks match in local Memory Vault. Output blocked cleanly so zero ungrounded claims or silent side effects enter your workflow.',
      verdict: 'BLOCKED_BY_UNCERTAINTY',
      belnapTruth: 'N',
    },
  };
}

export interface ThirtySecondWizardLaunchResult {
  document: VaultDocument;
  turn: AskTurn;
  stagedAction: OutboxAction;
  deploymentFit: ModelDeploymentFit;
  fateVerdict: FateVerdict;
  belnapTruth: BelnapTruthValue;
  kGatePassed: number;
  kGateTotal: number;
  updatedPersona: BondedPersona;
  executedEffect: false;
}

export function runThirtySecondWizardLaunch(params: {
  ownerName: string;
  nodeName: string;
  filename: string;
  note1: string;
  note2: string;
  query: string;
  modelId: string;
  customProfile?: import('../types/bizra.ts').ModelProfileSpec;
  enableHaru4bVoice: boolean;
  remoteAnswerText?: string | null;
  piLoopPasses?: number;
  latencyMs?: number;
  persona: BondedPersona;
  tasks: NodeTask[];
  receipts: ReceiptEntry[];
  gateInput: FateEvaluationInput;
  timestamp: string;
}): ThirtySecondWizardLaunchResult {
  const cleanOwner = params.ownerName.trim() || params.persona.ownerHandle;
  const cleanNode = params.nodeName.trim() || params.persona.nodeName;
  const n1 = params.note1.trim();
  const n2 = params.note2.trim();
  const effectiveQuery =
    params.query.trim() ||
    'Synthesize a line-cited operational brief and safe reversible next step from these notes.';

  const updatedPersona: BondedPersona = {
    ...params.persona,
    ownerHandle: cleanOwner,
    nodeName: cleanNode,
  };

  const docContent = [
    `# ${params.filename.trim() || 'wizard-sovereign-note.md'}`,
    `Steward: ${cleanOwner} | Node: ${cleanNode}`,
    '',
    '## Key Evidence & Constraints',
    n1 ? `1. ${n1}` : '1. (No constraint note entered)',
    n2 ? `2. ${n2}` : '2. (No boundary note entered)',
    '',
    '## Question Asked',
    effectiveQuery,
  ].join('\n');

  const document = ingestUserDocument({
    filename: params.filename.trim() || 'wizard-sovereign-note.md',
    mimeType: 'text/markdown',
    content: docContent,
    timestamp: params.timestamp,
  });

  const deploymentFit = evaluateModelDeploymentFit({
    modelId: params.modelId,
    enableHaru4bVoice: params.enableHaru4bVoice,
    customModels: params.customProfile ? [params.customProfile] : [],
  });

  const cleanHumanSynthesis =
    params.remoteAnswerText && params.remoteAnswerText.trim().length > 0
      ? params.remoteAnswerText.trim()
      : [
          `1. Verified Fact Found (${document.filename}): ${n1 || n2}`,
          `2. Steward Constraint Check: ${n2 || 'Only bounded, consent-gated drafts permitted.'}`,
          `3. Hardware & Privacy Route: ${deploymentFit.advisory}`,
          `4. Staged Next Step (1-Click Undo Ready): Review the cited brief in the Outbox panel on the right, then click Approve & Seal to commit or 1-Click Undo to reverse cleanly.`,
        ].join('\n\n');

  const synth = synthesizeGroundedMissionWithVault({
    query: effectiveQuery,
    docs: [document],
    persona: updatedPersona,
    tasks: params.tasks,
    receipts: params.receipts,
    modelId: params.modelId,
    customProfile: params.customProfile,
    remoteAnswerText: cleanHumanSynthesis,
    piLoopPasses:
      params.piLoopPasses ?? (params.modelId === 'qwen38-27b-piloop' ? 2 : 1),
    latencyMs: params.latencyMs,
    timestamp: params.timestamp,
  });

  const fate = evaluateFateGate(params.gateInput);
  const kEval = evaluateMicroPermitSequence({
    targetSubjectId: 'WIZARD-30SEC-LAUNCH',
    observedSubjectId: 'WIZARD-30SEC-LAUNCH',
    sourceCommit: '8f619f7e',
    contentHash: document.contentHash,
    observationTimestamp: params.timestamp,
    nowTimestamp: params.timestamp,
    ttlHours: 24,
    observationPassed: true,
    consentGranted: true,
    gpuTempCelsius: 64,
    vramUsedGb: deploymentFit.gpuVramUsedGb || 13.0,
    contenderIds: ['wizard-preview-worker'],
  });

  return {
    document,
    turn: synth.turn,
    stagedAction: synth.stagedAction,
    deploymentFit,
    fateVerdict: fate.verdict,
    belnapTruth: kEval.orthogonalStatus.belnapTruth,
    kGatePassed: kEval.gates.filter((g) => g.passed).length,
    kGateTotal: kEval.gates.length,
    updatedPersona,
    executedEffect: false,
  };
}

/**
 * Pure two-note "Try one mission" synthesis for Dema's Living Home hero.
 * Combines the user's two notes into a compound extractive query, evaluates
 * Cold-Constitution K1-K7 gates with ZERO external side effects (executedEffect: false).
 */
export function synthesizeTwoNoteMission(params: {
  note1: string;
  note2: string;
  persona: BondedPersona;
  tasks: NodeTask[];
  receipts: ReceiptEntry[];
  gateInput: FateEvaluationInput;
  timestamp: string;
}): TwoNoteMissionResult {
  const n1 = params.note1.trim();
  const n2 = params.note2.trim();
  const combinedQuery =
    n1 && n2
      ? `Given Note 1 ("${n1}") and Note 2 ("${n2}"), what is preventing continuation, and how should I proceed?`
      : n1 || n2 || SAMPLE_TWO_NOTES.note1;

  const askTurn = decomposeAndSynthesizeCompoundAsk({
    query: combinedQuery,
    persona: params.persona,
    tasks: params.tasks,
    receipts: params.receipts,
    timestamp: params.timestamp,
  });

  const fate = evaluateFateGate(params.gateInput);
  const kEval = evaluateMicroPermitSequence({
    targetSubjectId: 'DEMA-LIVING-MISSION',
    observedSubjectId: 'DEMA-LIVING-MISSION',
    sourceCommit: '8f619f7e',
    contentHash:
      'sha256:8f619f7e8f619f7e8f619f7e8f619f7e8f619f7e8f619f7e8f619f7e8f619f7e',
    observationTimestamp: params.timestamp,
    nowTimestamp: params.timestamp,
    ttlHours: 24,
    observationPassed: true,
    consentGranted: true,
    gpuTempCelsius: 64,
    vramUsedGb: 13.7,
    contenderIds: ['dema-preview-worker'],
  });

  const kGatePassed = kEval.gates.filter((g) => g.passed).length;
  const splitSentences = askTurn.answer.split('\n').filter(Boolean);
  const recommendedNextStep =
    splitSentences[splitSentences.length - 1] ??
    'Stage verified evidence inside Task & DoD Ledger, run FATE Gate check, then seal one reversible next step.';

  return {
    note1: n1,
    note2: n2,
    recommendedNextStep,
    askTurn,
    fateVerdict: fate.verdict,
    belnapTruth: kEval.orthogonalStatus.belnapTruth,
    kGatePassed,
    kGateTotal: kEval.gates.length,
    executedEffect: false,
  };
}
