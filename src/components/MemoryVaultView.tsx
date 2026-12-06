import React, { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileText,
  FolderUp,
  Pin,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { ingestUserDocument, searchVaultChunks } from '../engine/memoryVault';
import type { AskTurn, OutboxAction, VaultDocument } from '../types/bizra';
import type { AppView } from './TopBar';

interface MemoryVaultViewProps {
  vaultDocuments: VaultDocument[];
  outboxActions: OutboxAction[];
  askHistory: AskTurn[];
  onAddDocument: (doc: VaultDocument) => void;
  onDeleteDocument: (docId: string) => void;
  onAuthorizeOutbox: (actionId: string) => void;
  onRollbackOutbox: (actionId: string) => void;
  onTogglePinAsk: (askId: string) => void;
  onNavigate: (view: AppView) => void;
}

export const MemoryVaultView: React.FC<MemoryVaultViewProps> = ({
  vaultDocuments,
  outboxActions,
  askHistory,
  onAddDocument,
  onDeleteDocument,
  onAuthorizeOutbox,
  onRollbackOutbox,
  onTogglePinAsk,
  onNavigate,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteBody, setNoteBody] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedOutboxId, setExpandedOutboxId] = useState<string | null>(
    outboxActions[0]?.id ?? null
  );
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);

  const searchResults = useMemo(
    () => searchVaultChunks(vaultDocuments, searchQuery, 8),
    [searchQuery, vaultDocuments]
  );

  const pinnedAsks = useMemo(
    () => askHistory.filter((a) => a.pinned),
    [askHistory]
  );

  const totalChunks = useMemo(
    () => vaultDocuments.reduce((acc, doc) => acc + doc.chunkCount, 0),
    [vaultDocuments]
  );

  const stagedCount = outboxActions.filter((a) => a.status === 'STAGED').length;
  const executedCount = outboxActions.filter((a) => a.status === 'EXECUTED').length;

  const processFileList = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    let added = 0;
    for (const file of Array.from(files).slice(0, 8)) {
      try {
        const isPdf =
          file.name.toLowerCase().endsWith('.pdf') ||
          file.type.toLowerCase().includes('pdf');
        const text = isPdf
          ? new TextDecoder('latin1').decode(await file.arrayBuffer())
          : await file.text();
        const doc = ingestUserDocument({
          filename: file.name,
          content: text,
          mimeType: file.type || (isPdf ? 'application/pdf' : 'text/plain'),
          timestamp: new Date().toISOString(),
        });
        onAddDocument(doc);
        added += 1;
      } catch {
        // Skip unreadable binary streams gracefully
      }
    }
    if (added > 0) {
      setUploadStatus(
        `Indexed ${added} document${added > 1 ? 's' : ''} with SHA-256 hashes & line chunks.`
      );
    }
  };

  const handleSaveQuickNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteBody.trim()) return;
    const filename = noteTitle.trim()
      ? noteTitle.trim().endsWith('.md')
        ? noteTitle.trim()
        : `${noteTitle.trim()}.md`
      : `steward-note-${new Date().toISOString().slice(0, 10)}.md`;

    const doc = ingestUserDocument({
      filename,
      content: noteBody.trim(),
      mimeType: 'text/markdown',
      timestamp: new Date().toISOString(),
    });
    onAddDocument(doc);
    setNoteTitle('');
    setNoteBody('');
    setUploadStatus(`Saved & indexed "${doc.filename}" (${doc.chunkCount} chunks).`);
  };

  const handleDownloadOutbox = (action: OutboxAction) => {
    const blob = new Blob([action.artifactContent], {
      type: 'text/markdown;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = action.targetPath.split('/').pop() || 'node0-brief.md';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-[1280px] space-y-8 px-4 py-8 sm:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--rule)] pb-6 lg:flex-row lg:items-end">
        <div>
          <p className="font-mono-tabular text-xs text-[#AD914F]">
            Sovereign Local Memory · PAT-2 Extractor × Reversible Action Outbox
          </p>
          <h1 className="font-display mt-1 text-3xl font-semibold text-[#F4EFE3]">
            Personal Memory Vault &amp; Staged Outbox
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-[#C8BFA7]">
            Drop your own notes, specs, CSVs, or logs for SHA-256 citation grounding across both local and frontier models, then approve or roll back every staged action with a single click.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('dema')}
            className="border border-[#AD914F] bg-[#C9A962] px-4 py-2 text-xs font-semibold text-[#020408] whitespace-nowrap hover:bg-[#F4EFE3]"
          >
            Query Vault in Talk &amp; Bond
          </button>
          <button
            type="button"
            onClick={() => onNavigate('gate')}
            className="border border-[var(--rule)] bg-[#0F1626] px-4 py-2 text-xs font-medium text-[#F4EFE3] whitespace-nowrap hover:border-[#C9A962]"
          >
            Inspect WAL Receipts
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 border border-[var(--rule)] bg-[#070C18] lg:grid-cols-4">
        <div className="border-b border-r border-[var(--rule)] p-4 lg:border-b-0">
          <p className="text-xs text-[#9A927B]">Indexed Vault Docs</p>
          <p className="font-mono-tabular mt-1 text-xl font-semibold text-[#C9A962]">
            {vaultDocuments.length}
          </p>
          <p className="font-mono-tabular mt-0.5 text-[11px] text-[#C8BFA7]">
            {totalChunks} searchable line chunks
          </p>
        </div>
        <div className="border-b border-[var(--rule)] p-4 lg:border-b-0 lg:border-r">
          <p className="text-xs text-[#9A927B]">Staged Outbox Queue</p>
          <p className="font-mono-tabular mt-1 text-xl font-semibold text-[#D4A574]">
            {stagedCount} awaiting approval
          </p>
          <p className="font-mono-tabular mt-0.5 text-[11px] text-[#C8BFA7]">
            {executedCount} authorized · 1-click Undo
          </p>
        </div>
        <div className="border-r border-[var(--rule)] p-4">
          <p className="text-xs text-[#9A927B]">Pinned Decisions</p>
          <p className="font-mono-tabular mt-1 text-xl font-semibold text-[#7BA098]">
            {pinnedAsks.length}
          </p>
          <p className="font-mono-tabular mt-0.5 text-[11px] text-[#C8BFA7]">
            Survive commit cutovers
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs text-[#9A927B]">Storage Custody</p>
          <p className="font-mono-tabular mt-1 text-base font-semibold text-[#F4EFE3]">
            PRIVATE_LOCAL
          </p>
          <p className="font-mono-tabular mt-0.5 text-[11px] text-[#9A927B]">
            Persisted in Node0 WAL
          </p>
        </div>
      </div>

      {/* Main Grid: Document Drop + Search on Left, Staged Outbox on Right */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Vault Ingestion + Search + File Inventory */}
        <section
          aria-label="Personal Document Drop and Indexed Search"
          className="min-w-0 space-y-5 border border-[var(--rule)] bg-[#070C18] p-6 lg:col-span-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--rule)] pb-3">
            <div className="flex items-center gap-2">
              <FolderUp className="h-4 w-4 text-[#C9A962]" aria-hidden="true" />
              <h2 className="text-base font-semibold text-[#F4EFE3]">
                1. Drop Files or Capture Local Knowledge
              </h2>
            </div>
            <span className="font-mono-tabular text-[11px] text-[#7BA098]">
              SHA-256 Chunked
            </span>
          </div>

          {/* Drag-and-drop Zone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              void processFileList(e.dataTransfer.files);
            }}
            className={`border border-dashed p-5 text-center transition-colors ${
              dragActive
                ? 'border-[#C9A962] bg-[#0F1626]'
                : 'border-[var(--rule)] bg-[#020408]'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".txt,.md,.markdown,.json,.csv,.tsv,.pdf,.log,.ts,.py,.rs"
              aria-label="Upload text, CSV, PDF, or markdown documents to Node0 Vault"
              onChange={(e) => {
                void processFileList(e.target.files);
                e.target.value = '';
              }}
              className="hidden"
            />
            <p className="text-xs font-medium text-[#F4EFE3]">
              Drag &amp; drop <span className="font-mono-tabular text-[#C9A962]">.md · .pdf · .csv · .json · .txt · .log</span> files here
            </p>
            <p className="mt-1 text-[11px] text-[#9A927B]">
              Files are parsed (tables/PDF streams normalized), hashed locally, indexed into line-numbered chunks, and kept in Node0 custody.
            </p>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="mt-3 inline-flex items-center gap-1.5 border border-[#AD914F] bg-[#0F1626] px-4 py-1.5 text-xs font-semibold text-[#C9A962] hover:bg-[#162036]"
            >
              <FolderUp className="h-3.5 w-3.5" aria-hidden="true" />
              Browse Local Files
            </button>
          </div>

          {uploadStatus && (
            <p
              role="status"
              className="border border-[#7BA098]/50 bg-[#0A1916] px-3 py-2 font-mono-tabular text-[11px] text-[#7BA098]"
            >
              {uploadStatus}
            </p>
          )}

          {/* Quick Local Note Composer */}
          <form onSubmit={handleSaveQuickNote} className="space-y-2.5 border border-[var(--rule)] bg-[#020408] p-4">
            <div className="flex items-center justify-between">
              <span className="font-mono-tabular text-[11px] text-[#AD914F]">
                QUICK NOTE / SPEC INGESTION
              </span>
              <span className="font-mono-tabular text-[11px] text-[#9A927B]">
                Auto-hashed into Vault
              </span>
            </div>
            <input
              type="text"
              aria-label="New Vault note filename"
              value={noteTitle}
              onChange={(e) => setNoteTitle(e.target.value)}
              placeholder="Title (e.g. q4-architecture-decisions.md)"
              className="font-mono-tabular w-full border border-[var(--rule)] bg-[#070C18] px-3 py-1.5 text-xs text-[#F4EFE3] placeholder:text-[#9A927B]"
            />
            <textarea
              rows={3}
              aria-label="New Vault note content"
              value={noteBody}
              onChange={(e) => setNoteBody(e.target.value)}
              placeholder="Paste project constraints, research excerpts, or benchmark numbers..."
              className="w-full border border-[var(--rule)] bg-[#070C18] px-3 py-2 text-xs text-[#F4EFE3] placeholder:text-[#9A927B]"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 border border-[#AD914F] bg-[#C9A962] px-3.5 py-1.5 text-xs font-semibold text-[#020408] hover:bg-[#F4EFE3]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add Note to Vault
              </button>
            </div>
          </form>

          {/* Search Vault Chunks */}
          <div className="space-y-3 border-t border-[var(--rule)] pt-4">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-[#9A927B]"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Search indexed Vault chunks"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search across all Vault files (e.g. Gemma 4, Pi-Loop, Haru-4B)..."
                className="font-mono-tabular w-full border border-[var(--rule)] bg-[#020408] py-2 pl-9 pr-3 text-xs text-[#F4EFE3] placeholder:text-[#9A927B]"
              />
            </div>

            {searchQuery.trim() && (
              <div className="space-y-2 border border-[#AD914F]/40 bg-[#020408] p-3">
                <p className="font-mono-tabular text-[11px] text-[#AD914F]">
                  LIVE CITATION MATCHES ({searchResults.length})
                </p>
                {searchResults.length === 0 ? (
                  <p className="text-xs text-[#9A927B]">
                    No chunks match "{searchQuery}" under ZANN_ZERO.
                  </p>
                ) : (
                  searchResults.map((hit) => (
                    <div
                      key={hit.chunkId}
                      className="border-t border-[var(--rule)] pt-2 first:border-t-0 first:pt-0 text-xs"
                    >
                      <div className="flex items-center justify-between font-mono-tabular text-[11px]">
                        <span className="text-[#C9A962]">
                          {hit.filename} · L{hit.lineStart}–{hit.lineEnd}
                        </span>
                        <span className="text-[#7BA098]">
                          score {hit.score.toFixed(2)}
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-[11px] text-[#D8D0BE]">
                        {hit.text}
                      </p>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* Stored Documents List */}
            <div className="max-h-72 space-y-2 overflow-y-auto">
              {vaultDocuments.map((doc) => (
                <article
                  key={doc.id}
                  className="flex items-start justify-between gap-3 border border-[var(--rule)] bg-[#020408] p-3 text-xs"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 font-mono-tabular">
                      <FileText className="h-3.5 w-3.5 shrink-0 text-[#C9A962]" aria-hidden="true" />
                      <span className="truncate font-semibold text-[#F4EFE3]">
                        {doc.filename}
                      </span>
                      <span className="text-[11px] text-[#7BA098]">
                        {doc.lineCount} lines · {doc.chunkCount} chunks
                      </span>
                    </div>
                    <p className="truncate text-[11px] text-[#C8BFA7]">{doc.preview}</p>
                    <p className="font-mono-tabular text-[11px] text-[#9A927B]">
                      {doc.contentHash.slice(0, 26)}... · {(doc.sizeBytes / 1024).toFixed(1)} KB
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteDocument(doc.id)}
                    aria-label={`Remove ${doc.filename} from Vault`}
                    className="shrink-0 border border-[var(--rule)] p-1.5 text-[#9A927B] hover:border-[#C38787] hover:text-[#C38787]"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Right: Staged Outbox (Approve & Undo) + Pinned Decisions */}
        <section
          aria-label="Staged Outbox and Reversible Approvals"
          className="min-w-0 space-y-5 border border-[var(--rule)] bg-[#070C18] p-6 lg:col-span-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--rule)] pb-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#C9A962]" aria-hidden="true" />
              <h2 className="text-base font-semibold text-[#F4EFE3]">
                2. Staged Outbox · 1-Click Approval &amp; Undo
              </h2>
            </div>
            <span className="font-mono-tabular text-[11px] text-[#AD914F]">
              Zero Unapproved Writes
            </span>
          </div>

          <p className="text-xs leading-relaxed text-[#C8BFA7]">
            Every synthesis brief staged from Talk &amp; Bond lands here first. Inspect its target path and blast radius, authorize execution to seal a SHA-256 WAL receipt, or click Undo to roll back cleanly.
          </p>

          <div className="max-h-[430px] space-y-3 overflow-y-auto pr-1">
            {outboxActions.map((action) => {
              const expanded = expandedOutboxId === action.id;
              return (
                <article
                  key={action.id}
                  className={`border p-4 space-y-3 ${
                    action.status === 'EXECUTED'
                      ? 'border-[#7BA098]/60 bg-[#0A1916]'
                      : action.status === 'ROLLED_BACK'
                        ? 'border-[#C38787]/60 bg-[#1B0E11]'
                        : 'border-[#AD914F]/60 bg-[#020408]'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-mono-tabular text-xs font-semibold text-[#F4EFE3]">
                        {action.title}
                      </div>
                      <div className="font-mono-tabular mt-0.5 text-[11px] text-[#AD914F]">
                        {action.targetPath} · {action.artifactHash.slice(0, 20)}...
                      </div>
                    </div>
                    <span
                      className={`font-mono-tabular text-[11px] font-semibold ${
                        action.status === 'EXECUTED'
                          ? 'text-[#7BA098]'
                          : action.status === 'ROLLED_BACK'
                            ? 'text-[#C38787]'
                            : 'text-[#C9A962]'
                      }`}
                    >
                      {action.status}
                    </span>
                  </div>

                  <div className="grid gap-1 text-[11px] text-[#C8BFA7]">
                    <div>
                      <span className="font-mono-tabular text-[#9A927B]">Blast Radius: </span>
                      {action.blastRadius}
                    </div>
                    <div>
                      <span className="font-mono-tabular text-[#9A927B]">Reversibility: </span>
                      {action.reversibilityNote}
                    </div>
                    {action.executionMode === 'DISK_SANDBOX' && action.diskRealizedPath && (
                      <div className="font-mono-tabular text-[#7BA098]">
                        Disk Sandbox File: {action.diskRealizedPath} ({action.diskBytes ?? 0} B · {action.diskSha256?.slice(0, 18) ?? ''}...)
                      </div>
                    )}
                    {action.receiptHash && (
                      <div className="font-mono-tabular text-[#7BA098]">
                        Execute WAL Receipt: {action.receiptHash.slice(0, 26)}...
                      </div>
                    )}
                    {action.rollbackReceiptHash && (
                      <div className="font-mono-tabular text-[#C38787]">
                        Rollback WAL Receipt: {action.rollbackReceiptHash.slice(0, 26)}... (disk artifact reverted)
                      </div>
                    )}
                  </div>

                  {expanded && (
                    <pre className="max-h-40 overflow-y-auto whitespace-pre-wrap border border-[var(--rule)] bg-[#020408] p-3 font-mono-tabular text-[11px] leading-relaxed text-[#E9DFC5]">
                      {action.artifactContent}
                    </pre>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedOutboxId(expanded ? null : action.id)
                      }
                      className="border border-[var(--rule)] bg-[#0F1626] px-2.5 py-1.5 text-[11px] font-medium text-[#F4EFE3] hover:border-[#C9A962]"
                    >
                      {expanded ? 'Hide Artifact' : 'Inspect Diff / Brief'}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDownloadOutbox(action)}
                      className="inline-flex items-center gap-1 border border-[var(--rule)] bg-[#0F1626] px-2.5 py-1.5 text-[11px] font-medium text-[#C8BFA7] hover:text-[#F4EFE3]"
                    >
                      <Download className="h-3 w-3" aria-hidden="true" />
                      Download
                    </button>

                    {action.status !== 'EXECUTED' && (
                      <button
                        type="button"
                        onClick={() => onAuthorizeOutbox(action.id)}
                        className="inline-flex items-center gap-1 border border-[#AD914F] bg-[#C9A962] px-3 py-1.5 text-[11px] font-semibold text-[#020408] hover:bg-[#F4EFE3]"
                      >
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        Authorize &amp; Seal Receipt
                      </button>
                    )}

                    {action.status !== 'ROLLED_BACK' && (
                      <button
                        type="button"
                        onClick={() => onRollbackOutbox(action.id)}
                        className="inline-flex items-center gap-1 border border-[#C38787]/60 bg-[#210F12] px-3 py-1.5 text-[11px] font-semibold text-[#F4EFE3] hover:border-[#C38787]"
                      >
                        <RotateCcw className="h-3 w-3" aria-hidden="true" />
                        1-Click Undo
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          {/* Pinned Sovereign Decisions */}
          <div className="space-y-2.5 border-t border-[var(--rule)] pt-4">
            <div className="flex items-center justify-between font-mono-tabular text-[11px]">
              <span className="text-[#AD914F]">
                PINNED DECISIONS ({pinnedAsks.length})
              </span>
              <span className="text-[#9A927B]">A³RE Protected Knowledge</span>
            </div>
            {pinnedAsks.length === 0 ? (
              <p className="text-xs text-[#9A927B]">
                Pin answers in Talk &amp; Bond to preserve verified conclusions here across upgrades.
              </p>
            ) : (
              pinnedAsks.slice(0, 4).map((turn) => (
                <div
                  key={turn.id}
                  className="flex items-start justify-between gap-2 border border-[var(--rule)] bg-[#020408] p-3 text-xs"
                >
                  <div className="min-w-0 space-y-1">
                    <p className="font-mono-tabular text-[11px] text-[#C9A962]">
                      &gt; {turn.query}
                    </p>
                    <p className="line-clamp-2 text-[11px] text-[#D8D0BE]">
                      {turn.answer}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onTogglePinAsk(turn.id)}
                    aria-label={`Unpin decision ${turn.id}`}
                    className="shrink-0 border border-[#7BA098] bg-[#0A1916] p-1 text-[#7BA098]"
                  >
                    <Pin className="h-3 w-3" aria-hidden="true" />
                  </button>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
