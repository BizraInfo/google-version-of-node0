import type {
  EpistemicLabel,
  EpistemicState,
  FateEvaluationInput,
  FateEvaluationResult,
  ReflexRule,
} from '../types/bizra';

export const IHSAN_DESIGN_FLOOR = 0.95;
export const GINI_DESIGN_CAP = 0.35;

const EPISTEMIC_LABELS: Record<EpistemicState, EpistemicLabel> = {
  V: 'VERIFIED',
  D: 'DERIVED',
  A: 'ASSUMED_WITH_IHSAN',
  U: 'UNKNOWN',
};

export function getEpistemicLabel(state: EpistemicState): EpistemicLabel {
  return EPISTEMIC_LABELS[state];
}

export function computeDeterministicHash(payload: string): string {
  // Deterministic 64-bit FNV-1a dual-lane digest formatted as a b3-style hex receipt commitment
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

export function canAuthorizeConsequentialEffect(state: EpistemicState): boolean {
  return state === 'V' || state === 'D';
}

export function evaluateFateGate(input: FateEvaluationInput): FateEvaluationResult {
  if (input.harmDetected) {
    return {
      verdict: 'STOP_AND_QUARANTINE',
      reflexRule: 'STOP',
      failedInvariants: ['HARM_CONTAINMENT'],
      reason:
        'Harm signal detected. Constitutional Rule 04 (STOP) triggered: quarantine output, revoke authority, and emit minimized incident receipt.',
      canCrossBoundary: false,
      ihsanFloor: IHSAN_DESIGN_FLOOR,
      giniCap: GINI_DESIGN_CAP,
    };
  }

  const failedInvariants: string[] = [];

  if (!input.claimBound) {
    failedInvariants.push('CLAIM_MUST_BIND');
  }
  if (!input.consentGranted) {
    failedInvariants.push('HUMAN_CONSENT');
  }
  if (!input.proofAttached) {
    failedInvariants.push('PRE_EFFECT_PROOF');
  }
  if (!input.zannZero || !canAuthorizeConsequentialEffect(input.epistemicState)) {
    failedInvariants.push('ZANN_ZERO');
  }
  if (!input.ribaZero) {
    failedInvariants.push('RIBA_ZERO');
  }
  if (
    !Number.isFinite(input.ihsanScore) ||
    input.ihsanScore < IHSAN_DESIGN_FLOOR ||
    input.ihsanScore > 1
  ) {
    failedInvariants.push(`IHSAN_FLOOR (< ${IHSAN_DESIGN_FLOOR.toFixed(2)})`);
  }
  if (
    !Number.isFinite(input.giniScore) ||
    input.giniScore < 0 ||
    input.giniScore > GINI_DESIGN_CAP
  ) {
    failedInvariants.push(`GINI_CAP (> ${GINI_DESIGN_CAP.toFixed(2)})`);
  }
  if (
    !Number.isFinite(input.regressionCount) ||
    input.regressionCount < 0 ||
    input.regressionCount > 0
  ) {
    failedInvariants.push('ZERO_REGRESSION');
  }

  if (failedInvariants.length > 0) {
    return {
      verdict: 'BLOCKED_BY_UNCERTAINTY',
      reflexRule: 'CORRECT',
      failedInvariants,
      reason: `Refusal enforced by FATE boundary. Missing or violated constraints: ${failedInvariants.join(', ')}. Silence is never permission.`,
      canCrossBoundary: false,
      ihsanFloor: IHSAN_DESIGN_FLOOR,
      giniCap: GINI_DESIGN_CAP,
    };
  }

  return {
    verdict: 'PERMIT',
    reflexRule: 'BUILD',
    failedInvariants: [],
    reason:
      'All constitutional invariants, human consent, pre-effect proof, and Ihsān floor satisfied. Authorized transition bound to receipt.',
    canCrossBoundary: true,
    ihsanFloor: IHSAN_DESIGN_FLOOR,
    giniCap: GINI_DESIGN_CAP,
  };
}

export function deriveReflexAction(params: {
  harmDetected: boolean;
  verificationPassed: boolean;
  utilityConfirmed: boolean;
  privacyChecked: boolean;
}): ReflexRule {
  if (params.harmDetected) return 'STOP';
  if (!params.verificationPassed) return 'CORRECT';
  if (params.utilityConfirmed && params.privacyChecked) return 'SHARE';
  return 'BUILD';
}
