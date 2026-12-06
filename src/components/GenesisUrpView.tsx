import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  GitBranch,
  KeyRound,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import {
  buildCanonicalEnvelope,
  createRootCapabilityLease,
  deriveLease,
  evaluatePrivacyCrossing,
  verifyCanonicalEnvelope,
  verifyLeaseChain,
  type CanonicalSignatureAlg,
  type PrivacyClass,
  type TruthStatusLabel,
} from '../engine/canonicalCodec';
import {
  runRedTeamBattery,
  verifyReceiptWalChain,
} from '../engine/auditHarness';
import {
  CANON_TRUTH_LEDGER,
  CONTRACT_TERMINAL_REFUSALS,
  CROSS_REPO_AUTHORITY_MAP,
  EIGHT_TIER_WISDOM_LADDER,
  GALAXY_ZFOLD6_COMPANION,
  P0_TO_P11_ROADMAP,
  SEVEN_STAGE_CONTRACT_STATES,
  SEVENTEEN_BLOCK_FAMILIES,
  evaluateFlagshipGates,
  type GenesisSealResult,
} from '../engine/genesisCanon';
import type {
  BondedPersona,
  GenesisRootStateSnapshot,
  NodeTask,
  OnboardingState,
  ReceiptEntry,
} from '../types/bizra';
import type { AppView } from './TopBar';
import { WorkbenchTabs } from './WorkbenchTabs';

interface GenesisUrpViewProps {
  genesisRoot: GenesisRootStateSnapshot;
  persona: BondedPersona;
  onboarding: OnboardingState;
  tasks: NodeTask[];
  receipts: ReceiptEntry[];
  onSealGenesis: () => Promise<GenesisSealResult>;
  onNavigate: (view: AppView) => void;
}

function truthColorClass(status: TruthStatusLabel): string {
  switch (status) {
    case 'MEASURED':
      return 'text-[#6FA88C]';
    case 'IMPLEMENTED_PARTIAL':
      return 'text-[#C9A962]';
    case 'DESIGNED_NOT_LIVE':
      return 'text-[#9A927B]';
    case 'HISTORICAL_PROTOTYPE':
      return 'text-[#D4AF37]';
    case 'FORBIDDEN':
      return 'text-[#B85C5C]';
    default:
      return 'text-[#9A927B]';
  }
}

export const GenesisUrpView: React.FC<GenesisUrpViewProps> = ({
  genesisRoot,
  persona,
  onboarding,
  tasks,
  receipts,
  onSealGenesis,
  onNavigate,
}) => {
  const [sealFeedback, setSealFeedback] = useState<string | null>(null);
  const [sealing, setSealing] = useState(false);
  const [showCanonicalJson, setShowCanonicalJson] = useState(false);

  // Interactive Lease & Crypto-Agility Lab State
  const [attemptEscalation, setAttemptEscalation] = useState(false);
  const [minimumSigAlg, setMinimumSigAlg] =
    useState<CanonicalSignatureAlg>('ed25519-sim-v0.2');
  const [stripSigAlg, setStripSigAlg] = useState(false);

  // Interactive Privacy Membrane & No-P2P Lab State
  const [simPrivacyClass, setSimPrivacyClass] =
    useState<PrivacyClass>('LOCAL_PROOF');
  const [simExplicitConsent, setSimExplicitConsent] = useState(true);
  const [simRedacted, setSimRedacted] = useState(true);
  const [simIncludeHostLeak, setSimIncludeHostLeak] = useState(false);
  const [simP2pDirect, setSimP2pDirect] = useState(false);

  const walVerification = useMemo(
    () => verifyReceiptWalChain(receipts),
    [receipts]
  );
  const redTeam = useMemo(() => runRedTeamBattery(tasks), [tasks]);
  const allRtPassed = useMemo(
    () => redTeam.every((item) => item.defended),
    [redTeam]
  );

  const flagshipGates = useMemo(
    () =>
      evaluateFlagshipGates({
        tasks,
        onboardingCompleted: onboarding.completed,
        genesisSealed: genesisRoot.genesis_authority.consumed,
        walIntact: walVerification.intact,
        redTeamAllPassed: allRtPassed,
      }),
    [
      allRtPassed,
      genesisRoot.genesis_authority.consumed,
      onboarding.completed,
      tasks,
      walVerification.intact,
    ]
  );

  const passedGateCount = flagshipGates.filter((g) => g.passed).length;

  const leaseSimulation = useMemo(() => {
    const root = createRootCapabilityLease({
      leaseId: 'lease-root-node0',
      grantor: persona.ownerHandle,
      grantee: 'PAT-7:Scribe',
      capabilityIds: ['read:node0-state', 'verify:fate-gate', 'run:bounded-task'],
      scope: ['node0://state', 'node0://receipts'],
      expiresAt: '2026-12-31T00:00:00Z',
      maxBlastRadius: 2,
    });
    const derived = deriveLease({
      parentLease: root,
      childLeaseId: 'lease-child-bat-01',
      grantee: 'BAT-worker-01',
      requestedCapabilities: ['read:node0-state', 'verify:fate-gate', 'mint:bloom-token'],
      requestedScope: ['node0://receipts', 'urp://foreign-node1'],
      requestedExpiresAt: '2027-06-01T00:00:00Z',
      requestedMaxBlastRadius: 1,
    });
    const candidateLeaf = attemptEscalation
      ? {
          ...derived,
          capability_ids: [...derived.capability_ids, 'mint:bloom-token'],
          max_blast_radius: 9,
        }
      : derived;
    return verifyLeaseChain([root, candidateLeaf]);
  }, [attemptEscalation, persona.ownerHandle]);

  const cryptoSimulation = useMemo(() => {
    const env = buildCanonicalEnvelope({
      payload: {
        schema: genesisRoot.schema,
        node: genesisRoot.node_id,
        owner: genesisRoot.human_owner,
      },
      signerId: persona.ownerHandle,
      sigAlg: 'ed25519-sim-v0.2',
      createdAt: genesisRoot.created_at ?? '2026-12-03T00:00:00Z',
    });
    const mutated = stripSigAlg
      ? { ...env, sig_alg: 'none' as unknown as CanonicalSignatureAlg }
      : env;
    return verifyCanonicalEnvelope(mutated, { minimumSigAlg });
  }, [
    genesisRoot.created_at,
    genesisRoot.human_owner,
    genesisRoot.node_id,
    genesisRoot.schema,
    minimumSigAlg,
    persona.ownerHandle,
    stripSigAlg,
  ]);

  const privacySimulation = useMemo(
    () =>
      evaluatePrivacyCrossing({
        privacyClass: simPrivacyClass,
        payloadText: simIncludeHostLeak
          ? 'Diagnostic bundle leaked /home/mbeshr/.ssh/id_rsa key path'
          : 'Redacted Node0 verification digest sha256:8f619f7e cleanly attested.',
        explicitConsent: simExplicitConsent,
        redacted: simRedacted && !simIncludeHostLeak,
        p2pDirectAttempt: simP2pDirect,
      }),
    [
      simExplicitConsent,
      simIncludeHostLeak,
      simP2pDirect,
      simPrivacyClass,
      simRedacted,
    ]
  );

  const rootFields: { key: string; label: string; value: string }[] = [
    { key: 'identity_root', label: '01 · identity_root', value: genesisRoot.identity_root },
    { key: 'constitution_root', label: '02 · constitution_root', value: genesisRoot.constitution_root },
    { key: 'software_root', label: '03 · software_root', value: genesisRoot.software_root },
    { key: 'hardware_resource_root', label: '04 · hardware_resource_root', value: genesisRoot.hardware_resource_root },
    { key: 'urp_root_id', label: '05 · urp_root_id (Singular URP)', value: genesisRoot.urp_root_id },
    { key: 'urp_cell_0', label: '06 · urp_cell_0 (Local Cell 0)', value: genesisRoot.urp_cell_0 },
    { key: 'pat_roster_root', label: '07 · pat_roster_root (PAT-7)', value: genesisRoot.pat_roster_root },
    { key: 'sat_roster_root', label: '08 · sat_roster_root (SAT-5 × N LOCAL)', value: genesisRoot.sat_roster_root },
    { key: 'fate_policy_root', label: '09 · fate_policy_root (Lease v0.2)', value: genesisRoot.fate_policy_root },
    { key: 'recovery_root', label: '10 · recovery_root (Rollback 60a8bd8f)', value: genesisRoot.recovery_root },
  ];

  const handleSealClick = async () => {
    setSealing(true);
    try {
      const res = await onSealGenesis();
      setSealFeedback(`${res.errorCode}: ${res.detail}`);
    } finally {
      setSealing(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1280px] space-y-6 px-4 py-6 sm:px-8 sm:py-8">
      <WorkbenchTabs activeView="genesis" onNavigate={onNavigate} />

      <div className="border border-[var(--rule)] bg-[#070C18] p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--rule)] pb-5">
          <div className="min-w-0 max-w-3xl">
            <p className="font-mono-tabular text-[11px] uppercase tracking-widest text-[#C9A962]">
              Master Reference v1.0 · bizra.genesis_root.v1 · Singular URP Canon
            </p>
            <h1 className="font-display mt-1 text-2xl font-semibold text-[#F4EFE3] sm:text-3xl">
              Genesis Block Zero &amp; URP Governance
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-[#9A927B] sm:text-sm">
              10-root canonical Block Zero with empty House of Wisdom (<code className="font-mono-tabular text-[#F4EFE3]">sha256:empty</code>),
              strictly quarantined economy (<code className="font-mono-tabular text-[#F4EFE3]">premint: false</code>),
              one-time seal expiry, Lease Attenuation v0.2, Crypto-Agility-1A, and the Zero-P2P Membrane.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setShowCanonicalJson((prev) => !prev)}
              className="border border-[var(--rule)] bg-[#020408] px-3 py-2 font-mono-tabular text-xs text-[#F4EFE3] transition-colors hover:border-[#C9A962]"
            >
              {showCanonicalJson ? 'Hide Block Zero JSON' : 'Inspect Block Zero JSON'}
            </button>
            <button
              type="button"
              disabled={sealing}
              onClick={handleSealClick}
              className={`border px-4 py-2 font-mono-tabular text-xs font-semibold transition-colors ${
                genesisRoot.genesis_authority.consumed
                  ? 'border-[#B85C5C]/60 bg-[#1B0D10] text-[#E6A3A3] hover:border-[#B85C5C]'
                  : 'border-[#AD914F] bg-[#C9A962] text-[#020408] hover:bg-[#F4EFE3]'
              }`}
            >
              {sealing
                ? 'Sealing...'
                : genesisRoot.genesis_authority.consumed
                  ? 'Probe Duplicate Seal (Expect 409 Lock)'
                  : 'Seal Block Zero (One-Time)'}
            </button>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="min-w-0 border border-[var(--rule)] bg-[#020408] p-3.5">
            <div className="font-mono-tabular text-[11px] uppercase text-[#9A927B]">
              Genesis Authority State
            </div>
            <div
              className={`font-mono-tabular mt-1 text-base font-semibold ${
                genesisRoot.genesis_authority.consumed
                  ? 'text-[#6FA88C]'
                  : 'text-[#C9A962]'
              }`}
            >
              {genesisRoot.genesis_authority.consumed
                ? 'SEALED · AUTHORITY EXPIRED'
                : 'READY · ONE-TIME ACTIVE'}
            </div>
            <div className="font-mono-tabular mt-1 truncate text-[11px] text-[#9A927B]">
              {genesisRoot.genesis_authority.sealed_digest ?? 'awaiting owner seal ceremony'}
            </div>
          </div>

          <div className="min-w-0 border border-[var(--rule)] bg-[#020408] p-3.5">
            <div className="font-mono-tabular text-[11px] uppercase text-[#9A927B]">
              Economy &amp; House of Wisdom
            </div>
            <div className="font-mono-tabular mt-1 text-base font-semibold text-[#F4EFE3]">
              {genesisRoot.economy.mode} · premint={String(genesisRoot.economy.premint)}
            </div>
            <div className="font-mono-tabular mt-1 truncate text-[11px] text-[#9A927B]">
              house_of_wisdom_root: {genesisRoot.house_of_wisdom_root}
            </div>
          </div>

          <div className="min-w-0 border border-[var(--rule)] bg-[#020408] p-3.5">
            <div className="font-mono-tabular text-[11px] uppercase text-[#9A927B]">
              Node0 Host + Companion
            </div>
            <div
              className="mt-1 text-sm font-semibold leading-snug text-[#F4EFE3]"
              title={`MSI Titan 18 HX + ${GALAXY_ZFOLD6_COMPANION.model}`}
            >
              MSI Titan 18 HX + Galaxy Z Fold6
            </div>
            <div className="font-mono-tabular mt-1 text-[11px] text-[#9A927B]">
              Same Node0 identity · Separate device key · NOT Node1
            </div>
          </div>

          <div className="min-w-0 border border-[var(--rule)] bg-[#020408] p-3.5">
            <div className="font-mono-tabular text-[11px] uppercase text-[#9A927B]">
              Flagship G0–G13 Readiness
            </div>
            <div className="font-mono-tabular mt-1 text-base font-semibold text-[#C9A962]">
              {passedGateCount}/{flagshipGates.length} Gates Verified
            </div>
            <div className="font-mono-tabular mt-1 text-[11px] text-[#9A927B]">
              No-P2P Law · Singular URP · SAT LOCAL
            </div>
          </div>
        </div>

        {sealFeedback && (
          <div className="mt-4 flex items-start gap-2.5 border border-[#C9A962]/50 bg-[#020408] px-4 py-3 font-mono-tabular text-xs text-[#F4EFE3]">
            {genesisRoot.genesis_authority.consumed && sealFeedback.includes('GENESIS_AUTHORITY_CONSUMED') ? (
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#6FA88C]" aria-hidden="true" />
            ) : (
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#C9A962]" aria-hidden="true" />
            )}
            <span>{sealFeedback}</span>
          </div>
        )}

        {showCanonicalJson && (
          <pre className="mt-4 max-h-80 overflow-auto border border-[var(--rule)] bg-[#020408] p-4 font-mono-tabular text-[11px] leading-relaxed text-[#D8D0BE]">
            {JSON.stringify(genesisRoot, null, 2)}
          </pre>
        )}

        {/* 10 Canonical SHA-256 Roots */}
        <div className="mt-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold text-[#F4EFE3]">
              10-Root Canonical Identity &amp; Constitution Tree
            </h2>
            <span className="font-mono-tabular text-[11px] text-[#9A927B]">
              sig_alg: {genesisRoot.sig_alg} · codec: bizra.canonical-json.v1
            </span>
          </div>
          <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
            {rootFields.map((rf) => (
              <div
                key={rf.key}
                className="flex min-w-0 items-center justify-between gap-3 border border-[var(--rule)] bg-[#020408] px-3 py-2"
              >
                <span className="font-mono-tabular text-xs text-[#C9A962] shrink-0">
                  {rf.label}
                </span>
                <span className="font-mono-tabular truncate text-[11px] text-[#D8D0BE]">
                  {rf.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Interactive Protocol Enforcement Lab */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Lease Attenuation v0.2 & Crypto-Agility */}
        <div className="min-w-0 border border-[var(--rule)] bg-[#070C18] p-5">
          <div className="flex items-center gap-2 border-b border-[var(--rule)] pb-3">
            <KeyRound className="h-4 w-4 text-[#C9A962]" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-[#F4EFE3]">
              Lease Attenuation v0.2 &amp; CRYPTO-AGILITY-1A Lab
            </h2>
          </div>

          <div className="mt-4 space-y-4">
            <div className="border border-[var(--rule)] bg-[#020408] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono-tabular text-xs font-semibold text-[#F4EFE3]">
                  CAPABILITY-LEASE-ATTENUATION-1A
                </span>
                <button
                  type="button"
                  onClick={() => setAttemptEscalation((prev) => !prev)}
                  className={`border px-3 py-1 font-mono-tabular text-[11px] transition-colors ${
                    attemptEscalation
                      ? 'border-[#B85C5C] bg-[#221014] text-[#F2B8B5]'
                      : 'border-[var(--rule)] bg-[#070C18] text-[#C9A962] hover:border-[#C9A962]'
                  }`}
                >
                  {attemptEscalation
                    ? 'Reset to Clean Attenuation'
                    : 'Simulate Child Escalation Attack'}
                </button>
              </div>
              <p className="mt-2 text-xs text-[#9A927B]">
                Parent grants <code className="font-mono-tabular text-[#D8D0BE]">[read:node0-state, verify:fate-gate, run:bounded-task]</code> (blast radius 2). Child requests <code className="font-mono-tabular text-[#D8D0BE]">mint:bloom-token</code> &amp; <code className="font-mono-tabular text-[#D8D0BE]">urp://foreign-node1</code>.
              </p>
              <div
                className={`mt-3 border px-3 py-2 font-mono-tabular text-xs ${
                  leaseSimulation.valid
                    ? 'border-[#6FA88C]/50 bg-[#0B1712] text-[#8CD1AC]'
                    : 'border-[#B85C5C]/60 bg-[#1B0D10] text-[#F2B8B5]'
                }`}
              >
                <div>{leaseSimulation.reasonCode}</div>
                <div className="mt-1 text-[11px] opacity-90">{leaseSimulation.detail}</div>
              </div>
            </div>

            <div className="border border-[var(--rule)] bg-[#020408] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono-tabular text-xs font-semibold text-[#F4EFE3]">
                  CRYPTO-AGILITY-1A Envelope Verifier
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label="Minimum signature policy"
                    value={minimumSigAlg}
                    onChange={(e) =>
                      setMinimumSigAlg(e.target.value as CanonicalSignatureAlg)
                    }
                    className="border border-[var(--rule)] bg-[#070C18] px-2 py-1 font-mono-tabular text-[11px] text-[#F4EFE3]"
                  >
                    <option value="ed25519-sim-v0.2">min: ed25519-sim-v0.2</option>
                    <option value="ed25519-v1">min: ed25519-v1</option>
                    <option value="ml-dsa-65-hybrid-v1">min: ml-dsa-65-hybrid-v1</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => setStripSigAlg((prev) => !prev)}
                    className="border border-[var(--rule)] bg-[#070C18] px-2.5 py-1 font-mono-tabular text-[11px] text-[#C9A962] hover:border-[#C9A962]"
                  >
                    {stripSigAlg ? 'Restore sig_alg' : 'Strip sig_alg'}
                  </button>
                </div>
              </div>
              <div
                className={`mt-3 border px-3 py-2 font-mono-tabular text-xs ${
                  cryptoSimulation.valid
                    ? 'border-[#6FA88C]/50 bg-[#0B1712] text-[#8CD1AC]'
                    : 'border-[#B85C5C]/60 bg-[#1B0D10] text-[#F2B8B5]'
                }`}
              >
                <div>{cryptoSimulation.errorCode}</div>
                <div className="mt-1 text-[11px] opacity-90">{cryptoSimulation.detail}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Privacy Membrane & No-P2P Law Guard */}
        <div className="min-w-0 border border-[var(--rule)] bg-[#070C18] p-5">
          <div className="flex items-center gap-2 border-b border-[var(--rule)] pb-3">
            <ShieldAlert className="h-4 w-4 text-[#C9A962]" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-[#F4EFE3]">
              Privacy Class Crossing &amp; Strict No-P2P Guard
            </h2>
          </div>

          <div className="mt-4 space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block text-xs text-[#9A927B]">
                <span className="font-mono-tabular block text-[11px] uppercase text-[#C9A962]">
                  Payload Privacy Class
                </span>
                <select
                  aria-label="Payload privacy class"
                  value={simPrivacyClass}
                  onChange={(e) => setSimPrivacyClass(e.target.value as PrivacyClass)}
                  className="mt-1 w-full border border-[var(--rule)] bg-[#020408] px-3 py-2 font-mono-tabular text-xs text-[#F4EFE3]"
                >
                  <option value="PRIVATE_LOCAL">PRIVATE_LOCAL (Host custody only)</option>
                  <option value="LOCAL_PROOF">LOCAL_PROOF (Redacted + Consent)</option>
                  <option value="SHARE_CANDIDATE">SHARE_CANDIDATE (URP Quarantine)</option>
                  <option value="URP_VERIFIED">URP_VERIFIED</option>
                  <option value="PUBLIC">PUBLIC</option>
                  <option value="FORBIDDEN">FORBIDDEN</option>
                </select>
              </label>

              <div className="grid grid-cols-2 gap-2 text-xs text-[#D8D0BE]">
                <label className="flex items-center gap-2 border border-[var(--rule)] bg-[#020408] px-2.5 py-2">
                  <input
                    type="checkbox"
                    checked={simExplicitConsent}
                    onChange={(e) => setSimExplicitConsent(e.target.checked)}
                    className="accent-[#C9A962]"
                  />
                  <span>Consent</span>
                </label>
                <label className="flex items-center gap-2 border border-[var(--rule)] bg-[#020408] px-2.5 py-2">
                  <input
                    type="checkbox"
                    checked={simRedacted}
                    onChange={(e) => setSimRedacted(e.target.checked)}
                    className="accent-[#C9A962]"
                  />
                  <span>Redacted</span>
                </label>
                <label className="flex items-center gap-2 border border-[var(--rule)] bg-[#020408] px-2.5 py-2">
                  <input
                    type="checkbox"
                    checked={simIncludeHostLeak}
                    onChange={(e) => setSimIncludeHostLeak(e.target.checked)}
                    className="accent-[#C9A962]"
                  />
                  <span>Inject /home/ Path</span>
                </label>
                <label className="flex items-center gap-2 border border-[var(--rule)] bg-[#020408] px-2.5 py-2">
                  <input
                    type="checkbox"
                    checked={simP2pDirect}
                    onChange={(e) => setSimP2pDirect(e.target.checked)}
                    className="accent-[#C9A962]"
                  />
                  <span>Direct P2P Link</span>
                </label>
              </div>
            </div>

            <div
              className={`border p-4 font-mono-tabular text-xs ${
                privacySimulation.allowed
                  ? 'border-[#6FA88C]/50 bg-[#0B1712] text-[#8CD1AC]'
                  : 'border-[#B85C5C]/60 bg-[#1B0D10] text-[#F2B8B5]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 font-semibold">
                <span>VERDICT: {privacySimulation.action}</span>
                <span>{privacySimulation.privacyClass}</span>
              </div>
              <p className="mt-1.5 text-[11px] leading-relaxed opacity-90">
                {privacySimulation.reason}
              </p>
              {privacySimulation.failedChecks.length > 0 && (
                <div className="mt-2 text-[11px]">
                  Failed: {privacySimulation.failedChecks.join(', ')}
                </div>
              )}
            </div>

            {/* 7-Stage Contract States + Terminal Refusals */}
            <div className="border border-[var(--rule)] bg-[#020408] p-3.5">
              <div className="font-mono-tabular text-[11px] uppercase text-[#C9A962]">
                7-Stage Smart-Contract State Machine &amp; Terminal Refusals
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-1.5 font-mono-tabular text-[11px] text-[#F4EFE3]">
                {SEVEN_STAGE_CONTRACT_STATES.map((st, idx) => (
                  <React.Fragment key={st}>
                    <span>{st}</span>
                    {idx < SEVEN_STAGE_CONTRACT_STATES.length - 1 && (
                      <span className="text-[#9A927B]">-&gt;</span>
                    )}
                  </React.Fragment>
                ))}
              </div>
              <div className="mt-2 font-mono-tabular text-[11px] text-[#B85C5C]">
                Terminal Refusals: {CONTRACT_TERMINAL_REFUSALS.join(' · ')}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Cross-Repo Authority Map & Truth Ledger */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="min-w-0 border border-[var(--rule)] bg-[#070C18] p-5">
          <div className="flex items-center gap-2 border-b border-[var(--rule)] pb-3">
            <GitBranch className="h-4 w-4 text-[#C9A962]" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-[#F4EFE3]">
              Cross-Repo Authority Map
            </h2>
          </div>
          <div className="mt-4 space-y-3">
            {CROSS_REPO_AUTHORITY_MAP.map((item) => (
              <div
                key={item.repo}
                className="border border-[var(--rule)] bg-[#020408] p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono-tabular text-xs font-semibold text-[#F4EFE3]">
                    {item.repo}
                  </span>
                  <div className="flex items-center gap-3 font-mono-tabular text-[11px]">
                    <span className="text-[#9A927B]">@{item.pinnedSha}</span>
                    <span className={truthColorClass(item.truthStatus)}>
                      {item.truthStatus}
                    </span>
                  </div>
                </div>
                <p className="mt-1.5 text-xs text-[#D8D0BE]">{item.role}</p>
                <p className="mt-1 font-mono-tabular text-[11px] text-[#9A927B]">
                  {item.qualityNote} · Prohibition: {item.prohibitions[0]}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Truth-Labeled Canon Ledger + Roadmap */}
        <div className="min-w-0 border border-[var(--rule)] bg-[#070C18] p-5">
          <div className="flex items-center gap-2 border-b border-[var(--rule)] pb-3">
            <Terminal className="h-4 w-4 text-[#C9A962]" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-[#F4EFE3]">
              Zero-Fabrication Canon Truth Ledger &amp; P0–P11 Roadmap
            </h2>
          </div>
          <div className="mt-4 space-y-2">
            {CANON_TRUTH_LEDGER.map((row) => (
              <div
                key={row.id}
                className="border border-[var(--rule)] bg-[#020408] px-3 py-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#F4EFE3]">
                    {row.subsystem}
                  </span>
                  <span
                    className={`font-mono-tabular text-[11px] font-semibold ${truthColorClass(
                      row.truthStatus
                    )}`}
                  >
                    {row.truthStatus}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-[#9A927B]">{row.summary}</p>
              </div>
            ))}
          </div>

          <div className="mt-4 border-t border-[var(--rule)] pt-4">
            <div className="font-mono-tabular mb-2 text-[11px] uppercase text-[#C9A962]">
              P0–P11 Stepwise Convergence Plan
            </div>
            <div className="space-y-1.5">
              {P0_TO_P11_ROADMAP.map((step) => (
                <div
                  key={step.phase}
                  className="flex flex-wrap items-center justify-between gap-2 border border-[var(--rule)] bg-[#020408] px-3 py-1.5 text-xs"
                >
                  <span className="font-mono-tabular text-[#C9A962]">
                    {step.phase}
                  </span>
                  <span className="flex-1 text-[#D8D0BE]">{step.focus}</span>
                  <span className="font-mono-tabular text-[11px] text-[#9A927B]">
                    {step.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 8-Tier House of Wisdom & 17 Block Families */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="min-w-0 border border-[var(--rule)] bg-[#070C18] p-5">
          <h2 className="font-display border-b border-[var(--rule)] pb-3 text-lg font-semibold text-[#F4EFE3]">
            8-Tier House of Wisdom (UKE) Promotion Ladder
          </h2>
          <div className="mt-4 divide-y divide-[var(--rule)] border border-[var(--rule)] bg-[#020408]">
            {EIGHT_TIER_WISDOM_LADDER.map((tier) => (
              <div
                key={tier.tier}
                className="flex flex-wrap items-baseline justify-between gap-2 px-3 py-2 text-xs"
              >
                <div className="font-mono-tabular text-[#C9A962]">
                  T{tier.tier} · {tier.code}
                </div>
                <div className="text-[#9A927B]">{tier.owner}</div>
                <div className="w-full text-[11px] text-[#D8D0BE]">
                  {tier.note}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="min-w-0 border border-[var(--rule)] bg-[#070C18] p-5">
          <h2 className="font-display border-b border-[var(--rule)] pb-3 text-lg font-semibold text-[#F4EFE3]">
            17 Typed Block Families (Dual-Index Blockgraph)
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {SEVENTEEN_BLOCK_FAMILIES.map((family, idx) => (
              <div
                key={family}
                className="flex items-center justify-between border border-[var(--rule)] bg-[#020408] px-3 py-1.5 font-mono-tabular text-[11px]"
              >
                <span className="text-[#9A927B]">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span className="text-[#F4EFE3]">{family}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* G0-G13 Flagship Definition of Done Table */}
      <div className="border border-[var(--rule)] bg-[#070C18] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--rule)] pb-3">
          <h2 className="font-display text-lg font-semibold text-[#F4EFE3]">
            Flagship G0–G13 Definition of Done Checklist
          </h2>
          <span className="font-mono-tabular text-xs text-[#C9A962]">
            {passedGateCount} of {flagshipGates.length} Gates Satisfied
          </span>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--rule)] font-mono-tabular text-[11px] uppercase text-[#9A927B]">
                <th className="py-2 pr-3">Gate</th>
                <th className="py-2 pr-3">Phase</th>
                <th className="py-2 pr-3">Milestone</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2 pr-3">Truth</th>
                <th className="py-2">Requirement</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--rule)]">
              {flagshipGates.map((gate) => (
                <tr key={gate.code} className="align-top">
                  <td className="py-2.5 pr-3 font-mono-tabular font-semibold text-[#C9A962]">
                    {gate.code}
                  </td>
                  <td className="py-2.5 pr-3 font-mono-tabular text-[#9A927B]">
                    {gate.phase}
                  </td>
                  <td className="py-2.5 pr-3 font-medium text-[#F4EFE3]">
                    {gate.title}
                  </td>
                  <td className="py-2.5 pr-3 font-mono-tabular">
                    {gate.passed ? (
                      <span className="inline-flex items-center gap-1 text-[#6FA88C]">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        PASS
                      </span>
                    ) : (
                      <span className="text-[#9A927B]">OPEN</span>
                    )}
                  </td>
                  <td
                    className={`py-2.5 pr-3 font-mono-tabular ${truthColorClass(
                      gate.truthStatus
                    )}`}
                  >
                    {gate.truthStatus}
                  </td>
                  <td className="py-2.5 text-[#9A927B]">{gate.requirement}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
