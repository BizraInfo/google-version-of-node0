/**
 * Pure deterministic BIZRA Canonical Codec, SHA-256, Crypto-Agility (CRYPTO-AGILITY-1A),
 * Capability Lease Attenuation (CAPABILITY-LEASE-ATTENUATION-1A v0.2), and Privacy Crossing Guard.
 *
 * Implements the BIZRA Genesis Architecture Master Reference v1.0 (§12, §17, §20, §29)
 * with zero external dependencies so browser and Node runtimes produce identical digests.
 */

export type TruthStatusLabel =
  | 'MEASURED'
  | 'IMPLEMENTED_PARTIAL'
  | 'DESIGNED_NOT_LIVE'
  | 'HISTORICAL_PROTOTYPE'
  | 'UNKNOWN'
  | 'FORBIDDEN';

export type PrivacyClass =
  | 'PRIVATE_LOCAL'
  | 'LOCAL_PROOF'
  | 'SHARE_CANDIDATE'
  | 'URP_VERIFIED'
  | 'PUBLIC'
  | 'FORBIDDEN';

export type CanonicalSignatureAlg =
  | 'ed25519-v1'
  | 'ed25519-sim-v0.2'
  | 'ml-dsa-65-hybrid-v1';

export interface CanonicalEnvelope<T> {
  schema: 'bizra.canonical-envelope.v1';
  codec: 'bizra.canonical-json.v1';
  sig_alg: CanonicalSignatureAlg;
  qsafe_cutover_at: string | null;
  created_at: string;
  signer_id: string;
  digest: string; // 'sha256:...'
  signature: string;
  payload: T;
}

export interface EnvelopeVerificationResult {
  valid: boolean;
  errorCode:
    | 'OK'
    | 'CRYPTO_ALGORITHM_UNDECLARED'
    | 'DOWNGRADE_ATTACK_DETECTED'
    | 'DIGEST_MISMATCH'
    | 'SIGNATURE_MISMATCH';
  computedDigest: string;
  detail: string;
}

export interface CapabilityLease {
  schema: 'bizra.capability_lease.v0.2';
  lease_id: string;
  parent_lease_id: string | null;
  grantor: string;
  grantee: string;
  sig_alg: CanonicalSignatureAlg;
  capability_ids: string[];
  scope: string[];
  expires_at: string;
  max_blast_radius: number;
  revocable: boolean;
  digest: string;
}

export interface LeaseVerificationResult {
  valid: boolean;
  reasonCode:
    | 'PERMIT_ATTENUATED_LEASE'
    | 'DENIED_LEASE_CHAIN_REQUIRED'
    | 'DENIED_WIDENED_CAPABILITIES'
    | 'DENIED_WIDENED_SCOPE'
    | 'DENIED_WIDENED_EXPIRY'
    | 'DENIED_WIDENED_BLAST_RADIUS'
    | 'DENIED_PARENT_LINK_MISMATCH'
    | 'DENIED_DIGEST_TAMPER'
    | 'DENIED_UNDECLARED_SIG_ALG';
  detail: string;
  effectiveCapabilities: string[];
  effectiveScope: string[];
  effectiveMaxBlastRadius: number;
}

export interface PrivacyCrossingCheck {
  allowed: boolean;
  action: 'ALLOW' | 'ALLOW_WITH_REDACTION_AND_CONSENT' | 'QUARANTINE_FOR_SAT' | 'DENY';
  privacyClass: PrivacyClass;
  failedChecks: string[];
  reason: string;
}

// ============================================================================
// Pure Synchronous SHA-256 (FIPS 180-4) over UTF-8 Bytes
// ============================================================================

const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

function rotr(value: number, bits: number): number {
  return (value >>> bits) | (value << (32 - bits));
}

function encodeUtf8(str: string): Uint8Array {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(str);
  }
  const bytes: number[] = [];
  for (let i = 0; i < str.length; i++) {
    let code = str.charCodeAt(i);
    if (code < 0x80) {
      bytes.push(code);
    } else if (code < 0x800) {
      bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    } else if (code >= 0xd800 && code <= 0xdbff && i + 1 < str.length) {
      const next = str.charCodeAt(++i);
      code = 0x10000 + ((code - 0xd800) << 10) + (next - 0xdc00);
      bytes.push(
        0xf0 | (code >> 18),
        0x80 | ((code >> 12) & 0x3f),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f)
      );
    } else {
      bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
    }
  }
  return new Uint8Array(bytes);
}

/**
 * Pure synchronous SHA-256 hex digest (FIPS 180-4).
 * Matches `node:crypto` `createHash('sha256').update(input).digest('hex')` bit-for-bit.
 */
export function sha256HexRaw(input: string): string {
  const bytes = encodeUtf8(input);
  const bitLenHi = Math.floor((bytes.length * 8) / 0x100000000);
  const bitLenLo = (bytes.length * 8) >>> 0;

  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes, 0);
  padded[bytes.length] = 0x80;

  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, bitLenHi >>> 0, false);
  view.setUint32(paddedLen - 4, bitLenLo >>> 0, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const w = new Uint32Array(64);

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  return [h0, h1, h2, h3, h4, h5, h6, h7]
    .map((n) => (n >>> 0).toString(16).padStart(8, '0'))
    .join('');
}

export function sha256Digest(input: string): string {
  return `sha256:${sha256HexRaw(input)}`;
}

// ============================================================================
// bizra.canonical-json.v1 Deterministic Serializer
// ============================================================================

function normalizeForCanonicalJson(value: unknown): unknown {
  if (value === null || typeof value === 'boolean' || typeof value === 'string') {
    return value;
  }
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      throw new Error('CANONICAL_JSON_NON_FINITE_NUMBER');
    }
    return Object.is(value, -0) ? 0 : value;
  }
  if (Array.isArray(value)) {
    return value.map((item) =>
      item === undefined ? null : normalizeForCanonicalJson(item)
    );
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    const keys = Object.keys(value as Record<string, unknown>).sort();
    for (const k of keys) {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
      const v = (value as Record<string, unknown>)[k];
      if (v === undefined) continue;
      out[k] = normalizeForCanonicalJson(v);
    }
    return out;
  }
  throw new Error(`CANONICAL_JSON_UNSUPPORTED_TYPE:${typeof value}`);
}

export function canonicalJsonV1(value: unknown): string {
  return JSON.stringify(normalizeForCanonicalJson(value));
}

export function canonicalSha256(value: unknown): string {
  return sha256Digest(canonicalJsonV1(value));
}

// ============================================================================
// CRYPTO-AGILITY-1A Envelope Builder & Verifier
// ============================================================================

const SIG_ALG_RANK: Record<CanonicalSignatureAlg, number> = {
  'ed25519-sim-v0.2': 1,
  'ed25519-v1': 2,
  'ml-dsa-65-hybrid-v1': 3,
};

const VALID_SIG_ALGS = new Set<string>(Object.keys(SIG_ALG_RANK));

export function buildCanonicalEnvelope<T>(params: {
  payload: T;
  signerId: string;
  sigAlg?: CanonicalSignatureAlg;
  createdAt?: string;
}): CanonicalEnvelope<T> {
  const sig_alg: CanonicalSignatureAlg = params.sigAlg ?? 'ed25519-sim-v0.2';
  const created_at = params.createdAt ?? new Date().toISOString();
  const digest = canonicalSha256({
    schema: 'bizra.canonical-envelope.v1',
    codec: 'bizra.canonical-json.v1',
    sig_alg,
    signer_id: params.signerId,
    created_at,
    payload: params.payload,
  });
  const signature = `sig:${sig_alg}:${sha256HexRaw(`${digest}|${params.signerId}`).slice(0, 32)}`;

  return {
    schema: 'bizra.canonical-envelope.v1',
    codec: 'bizra.canonical-json.v1',
    sig_alg,
    qsafe_cutover_at: null,
    created_at,
    signer_id: params.signerId,
    digest,
    signature,
    payload: params.payload,
  };
}

export function verifyCanonicalEnvelope<T>(
  envelope: CanonicalEnvelope<T>,
  options?: { minimumSigAlg?: CanonicalSignatureAlg }
): EnvelopeVerificationResult {
  const rawAlg = (envelope as { sig_alg?: unknown }).sig_alg;
  if (typeof rawAlg !== 'string' || !VALID_SIG_ALGS.has(rawAlg)) {
    return {
      valid: false,
      errorCode: 'CRYPTO_ALGORITHM_UNDECLARED',
      computedDigest: '',
      detail:
        'Envelope lacks a valid canonical sig_alg inside its signed body (CRYPTO-AGILITY-1A fail-closed).',
    };
  }

  const alg = rawAlg as CanonicalSignatureAlg;
  if (
    options?.minimumSigAlg &&
    SIG_ALG_RANK[alg] < SIG_ALG_RANK[options.minimumSigAlg]
  ) {
    return {
      valid: false,
      errorCode: 'DOWNGRADE_ATTACK_DETECTED',
      computedDigest: '',
      detail: `Envelope sig_alg "${alg}" falls below minimum policy "${options.minimumSigAlg}".`,
    };
  }

  const computedDigest = canonicalSha256({
    schema: envelope.schema,
    codec: envelope.codec,
    sig_alg: alg,
    signer_id: envelope.signer_id,
    created_at: envelope.created_at,
    payload: envelope.payload,
  });

  if (computedDigest !== envelope.digest) {
    return {
      valid: false,
      errorCode: 'DIGEST_MISMATCH',
      computedDigest,
      detail: `Canonical SHA-256 mismatch: expected ${envelope.digest}, got ${computedDigest}.`,
    };
  }

  const expectedSig = `sig:${alg}:${sha256HexRaw(`${computedDigest}|${envelope.signer_id}`).slice(0, 32)}`;
  if (expectedSig !== envelope.signature) {
    return {
      valid: false,
      errorCode: 'SIGNATURE_MISMATCH',
      computedDigest,
      detail: 'Signature does not match canonical digest and signer identity.',
    };
  }

  return {
    valid: true,
    errorCode: 'OK',
    computedDigest,
    detail: `Verified ${alg} envelope (${computedDigest.slice(0, 19)}...).`,
  };
}

// ============================================================================
// CAPABILITY-LEASE-ATTENUATION-1A (v0.2 Strict Intersection Kernel)
// ============================================================================

export function computeLeaseDigest(
  lease: Omit<CapabilityLease, 'digest'>
): string {
  return canonicalSha256({
    schema: lease.schema,
    lease_id: lease.lease_id,
    parent_lease_id: lease.parent_lease_id,
    grantor: lease.grantor,
    grantee: lease.grantee,
    sig_alg: lease.sig_alg,
    capability_ids: [...lease.capability_ids].sort(),
    scope: [...lease.scope].sort(),
    expires_at: lease.expires_at,
    max_blast_radius: lease.max_blast_radius,
    revocable: lease.revocable,
  });
}

export function createRootCapabilityLease(params: {
  leaseId: string;
  grantor: string;
  grantee: string;
  capabilityIds: string[];
  scope: string[];
  expiresAt: string;
  maxBlastRadius: number;
  sigAlg?: CanonicalSignatureAlg;
}): CapabilityLease {
  const base: Omit<CapabilityLease, 'digest'> = {
    schema: 'bizra.capability_lease.v0.2',
    lease_id: params.leaseId,
    parent_lease_id: null,
    grantor: params.grantor,
    grantee: params.grantee,
    sig_alg: params.sigAlg ?? 'ed25519-sim-v0.2',
    capability_ids: [...new Set(params.capabilityIds)].sort(),
    scope: [...new Set(params.scope)].sort(),
    expires_at: params.expiresAt,
    max_blast_radius: Math.max(1, Math.floor(params.maxBlastRadius)),
    revocable: true,
  };
  return {
    ...base,
    digest: computeLeaseDigest(base),
  };
}

/**
 * Derives an attenuated child lease from parentLease by mathematical intersection.
 * Attenuation-by-construction makes widening impossible.
 */
export function deriveLease(params: {
  parentLease: CapabilityLease;
  childLeaseId: string;
  grantee: string;
  requestedCapabilities: string[];
  requestedScope: string[];
  requestedExpiresAt: string;
  requestedMaxBlastRadius: number;
}): CapabilityLease {
  const { parentLease } = params;
  const parentCaps = new Set(parentLease.capability_ids);
  const parentScopes = new Set(parentLease.scope);

  const attenuatedCaps = [...new Set(params.requestedCapabilities)]
    .filter((c) => parentCaps.has(c))
    .sort();
  const attenuatedScope = [...new Set(params.requestedScope)]
    .filter((s) => parentScopes.has(s))
    .sort();

  const parentExpMs = Date.parse(parentLease.expires_at);
  const reqExpMs = Date.parse(params.requestedExpiresAt);
  const clampedExp =
    Number.isFinite(parentExpMs) && Number.isFinite(reqExpMs)
      ? new Date(Math.min(parentExpMs, reqExpMs)).toISOString()
      : parentLease.expires_at;

  const clampedRadius = Math.max(
    1,
    Math.min(
      parentLease.max_blast_radius,
      Number.isFinite(params.requestedMaxBlastRadius)
        ? Math.floor(params.requestedMaxBlastRadius)
        : 1
    )
  );

  const base: Omit<CapabilityLease, 'digest'> = {
    schema: 'bizra.capability_lease.v0.2',
    lease_id: params.childLeaseId,
    parent_lease_id: parentLease.lease_id,
    grantor: parentLease.grantee,
    grantee: params.grantee,
    sig_alg: parentLease.sig_alg,
    capability_ids: attenuatedCaps,
    scope: attenuatedScope,
    expires_at: clampedExp,
    max_blast_radius: clampedRadius,
    revocable: true,
  };

  return {
    ...base,
    digest: computeLeaseDigest(base),
  };
}

/**
 * Verifies an ordered lease chain [rootLease, child1, ..., leafLease].
 * Re-derives every link and enforces strict monotonicity (zero widening).
 */
export function verifyLeaseChain(
  chain: CapabilityLease[]
): LeaseVerificationResult {
  if (!Array.isArray(chain) || chain.length === 0) {
    return {
      valid: false,
      reasonCode: 'DENIED_LEASE_CHAIN_REQUIRED',
      detail: 'Missing capability lease chain (DENIED: lease_chain_required).',
      effectiveCapabilities: [],
      effectiveScope: [],
      effectiveMaxBlastRadius: 0,
    };
  }

  for (let i = 0; i < chain.length; i++) {
    const link = chain[i];
    if (!VALID_SIG_ALGS.has(link.sig_alg)) {
      return {
        valid: false,
        reasonCode: 'DENIED_UNDECLARED_SIG_ALG',
        detail: `Lease ${link.lease_id} missing valid sig_alg.`,
        effectiveCapabilities: [],
        effectiveScope: [],
        effectiveMaxBlastRadius: 0,
      };
    }

    const expectedDigest = computeLeaseDigest({
      schema: link.schema,
      lease_id: link.lease_id,
      parent_lease_id: link.parent_lease_id,
      grantor: link.grantor,
      grantee: link.grantee,
      sig_alg: link.sig_alg,
      capability_ids: link.capability_ids,
      scope: link.scope,
      expires_at: link.expires_at,
      max_blast_radius: link.max_blast_radius,
      revocable: link.revocable,
    });

    if (expectedDigest !== link.digest) {
      return {
        valid: false,
        reasonCode: 'DENIED_DIGEST_TAMPER',
        detail: `Lease ${link.lease_id} canonical SHA-256 digest mismatch.`,
        effectiveCapabilities: [],
        effectiveScope: [],
        effectiveMaxBlastRadius: 0,
      };
    }

    if (i > 0) {
      const parent = chain[i - 1];
      if (link.parent_lease_id !== parent.lease_id) {
        return {
          valid: false,
          reasonCode: 'DENIED_PARENT_LINK_MISMATCH',
          detail: `Child lease ${link.lease_id} references "${link.parent_lease_id}" instead of "${parent.lease_id}".`,
          effectiveCapabilities: [],
          effectiveScope: [],
          effectiveMaxBlastRadius: 0,
        };
      }

      const parentCaps = new Set(parent.capability_ids);
      if (link.capability_ids.some((c) => !parentCaps.has(c))) {
        return {
          valid: false,
          reasonCode: 'DENIED_WIDENED_CAPABILITIES',
          detail: `Child lease ${link.lease_id} attempted capability widening outside parent grant.`,
          effectiveCapabilities: [],
          effectiveScope: [],
          effectiveMaxBlastRadius: 0,
        };
      }

      const parentScopes = new Set(parent.scope);
      if (link.scope.some((s) => !parentScopes.has(s))) {
        return {
          valid: false,
          reasonCode: 'DENIED_WIDENED_SCOPE',
          detail: `Child lease ${link.lease_id} attempted scope widening beyond parent boundary.`,
          effectiveCapabilities: [],
          effectiveScope: [],
          effectiveMaxBlastRadius: 0,
        };
      }

      if (Date.parse(link.expires_at) > Date.parse(parent.expires_at)) {
        return {
          valid: false,
          reasonCode: 'DENIED_WIDENED_EXPIRY',
          detail: `Child lease ${link.lease_id} expires after parent lease.`,
          effectiveCapabilities: [],
          effectiveScope: [],
          effectiveMaxBlastRadius: 0,
        };
      }

      if (link.max_blast_radius > parent.max_blast_radius) {
        return {
          valid: false,
          reasonCode: 'DENIED_WIDENED_BLAST_RADIUS',
          detail: `Child lease ${link.lease_id} max_blast_radius (${link.max_blast_radius}) > parent (${parent.max_blast_radius}).`,
          effectiveCapabilities: [],
          effectiveScope: [],
          effectiveMaxBlastRadius: 0,
        };
      }
    }
  }

  const leaf = chain[chain.length - 1];
  return {
    valid: true,
    reasonCode: 'PERMIT_ATTENUATED_LEASE',
    detail: `Lease chain (${chain.length} links) strictly attenuated to [${leaf.capability_ids.join(', ')}].`,
    effectiveCapabilities: leaf.capability_ids,
    effectiveScope: leaf.scope,
    effectiveMaxBlastRadius: leaf.max_blast_radius,
  };
}

// ============================================================================
// Privacy Class Membrane Guard (Master Reference §12 & §29)
// ============================================================================

const SECRET_OR_HOST_PATH_PATTERNS: { id: string; regex: RegExp }[] = [
  { id: 'PRIVATE_KEY_HEADER', regex: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
  { id: 'BEARER_OR_TOKEN_SECRET', regex: /\b(sk-[A-Za-z0-9]{12,}|ghp_[A-Za-z0-9]{12,}|AIza[0-9A-Za-z\-_]{16,})\b/ },
  { id: 'RAW_HOME_PATH', regex: /\/home\/[a-zA-Z0-9._-]+\// },
  { id: 'RAW_WINDOWS_PATH', regex: /[A-Za-z]:\\Users\\[^\\]+\\/ },
];

export function evaluatePrivacyCrossing(params: {
  privacyClass: PrivacyClass;
  payloadText: string;
  explicitConsent: boolean;
  redacted: boolean;
  p2pDirectAttempt?: boolean;
}): PrivacyCrossingCheck {
  const failedChecks: string[] = [];

  if (params.p2pDirectAttempt) {
    failedChecks.push('NO_P2P_LAW_VIOLATION');
    return {
      allowed: false,
      action: 'DENY',
      privacyClass: 'FORBIDDEN',
      failedChecks,
      reason:
        'Master Topology Law prohibits direct Node0 <-> Node1 or PAT <-> foreign PAT links. All shared truth crosses One Singular URP via FATE.',
    };
  }

  if (params.privacyClass === 'FORBIDDEN') {
    return {
      allowed: false,
      action: 'DENY',
      privacyClass: 'FORBIDDEN',
      failedChecks: ['PRIVACY_CLASS_FORBIDDEN'],
      reason: 'Payload classified FORBIDDEN (keys, raw voiceprint, unrestricted private memory). Hard blocked.',
    };
  }

  if (params.privacyClass === 'PRIVATE_LOCAL') {
    return {
      allowed: false,
      action: 'DENY',
      privacyClass: 'PRIVATE_LOCAL',
      failedChecks: ['PRIVATE_LOCAL_NO_EGRESS'],
      reason: 'PRIVATE_LOCAL payloads never leave the steward’s Node0 storage membrane.',
    };
  }

  for (const pat of SECRET_OR_HOST_PATH_PATTERNS) {
    if (pat.regex.test(params.payloadText)) {
      failedChecks.push(pat.id);
    }
  }

  if (failedChecks.length > 0) {
    return {
      allowed: false,
      action: 'DENY',
      privacyClass: params.privacyClass,
      failedChecks,
      reason: `Outbound crossing rejected: detected unredacted local artifact (${failedChecks.join(', ')}).`,
    };
  }

  if (params.privacyClass === 'LOCAL_PROOF') {
    if (!params.explicitConsent) failedChecks.push('HUMAN_CONSENT_REQUIRED');
    if (!params.redacted) failedChecks.push('REDACTION_REQUIRED');
    if (failedChecks.length > 0) {
      return {
        allowed: false,
        action: 'DENY',
        privacyClass: params.privacyClass,
        failedChecks,
        reason: `LOCAL_PROOF crossing requires both redaction and explicit human consent (${failedChecks.join(', ')}).`,
      };
    }
    return {
      allowed: true,
      action: 'ALLOW_WITH_REDACTION_AND_CONSENT',
      privacyClass: params.privacyClass,
      failedChecks: [],
      reason: 'Redacted proof permitted to cross Node0 membrane under explicit steward consent.',
    };
  }

  if (params.privacyClass === 'SHARE_CANDIDATE') {
    if (!params.explicitConsent) {
      return {
        allowed: false,
        action: 'DENY',
        privacyClass: params.privacyClass,
        failedChecks: ['HUMAN_CONSENT_REQUIRED'],
        reason: 'SHARE_CANDIDATE requires explicit steward consent before SAT quarantine intake.',
      };
    }
    return {
      allowed: true,
      action: 'QUARANTINE_FOR_SAT',
      privacyClass: params.privacyClass,
      failedChecks: [],
      reason: 'Admitted into URP SAT-4/SAT-5 quarantine lane; not yet promoted to House of Wisdom.',
    };
  }

  return {
    allowed: true,
    action: 'ALLOW',
    privacyClass: params.privacyClass,
    failedChecks: [],
    reason: `${params.privacyClass} artifact cleared boundary check with zero host secret leakage.`,
  };
}
