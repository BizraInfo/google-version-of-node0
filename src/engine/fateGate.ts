import type {
  EpistemicLabel,
  EpistemicState,
  FateEvaluationInput,
  FateEvaluationResult,
  ReflexRule,
} from '../types/bizra.ts';
import { sha256Digest } from './canonicalCodec.ts';

export const IHSAN_DESIGN_FLOOR = 0.95;
export const GINI_DESIGN_CAP = 0.35;
export const GENESIS_ZERO_SHA256 =
  'sha256:0000000000000000000000000000000000000000000000000000000000000000';

const EPISTEMIC_LABELS: Record<EpistemicState, EpistemicLabel> = {
  V: 'VERIFIED',
  D: 'DERIVED',
  A: 'ASSUMED_WITH_IHSAN',
  U: 'UNKNOWN',
};

export function getEpistemicLabel(state: EpistemicState): EpistemicLabel {
  return EPISTEMIC_LABELS[state];
}

/**
 * Authoritative deterministic digest (Master Reference §17/§29):
 * computes real cryptographic SHA-256 over the input string (`sha256:...`).
 */
export function computeDeterministicHash(payload: string): string {
  return sha256Digest(payload);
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
