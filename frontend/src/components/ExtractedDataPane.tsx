import React, { useMemo, useState } from 'react';
import type { DocumentFormData, ExtractedField } from '../types';

type RightTab = 'summary' | 'fields' | 'raw';

interface ExtractedDataPaneProps {
  data: DocumentFormData | null;
  isExtracting: boolean;
  isSaving: boolean;
  isVerified: boolean;
  onVerifiedChange: (checked: boolean) => void;
  onChange: (next: DocumentFormData) => void;
  onSave: () => void;
  onDiscard: () => void;
  onViewDuplicate?: (id: number) => void;
}

const DOCUMENT_TYPES = [
  'General Document',
  'Invoice',
  'Purchase Order',
  'Receipt',
  'Quotation',
  'Contract',
  'Statement',
  'Certificate',
  'Report',
  'Resume',
];

function highlightMatches(text: string, query: string): React.ReactNode {
  if (!query.trim()) return text;
  const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`(${escaped})`, 'gi');
  const parts = text.split(regex);
  return parts.map((part, idx) =>
    idx % 2 === 1 ? (
      <mark key={idx} className="text-highlight">
        {part}
      </mark>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    )
  );
}

export function ExtractedDataPane({
  data,
  isExtracting,
  isSaving,
  isVerified,
  onVerifiedChange,
  onChange,
  onSave,
  onDiscard,
  onViewDuplicate,
}: ExtractedDataPaneProps) {
  const [activeTab, setActiveTab] = useState<RightTab>('summary');
  const [rawSearch, setRawSearch] = useState('');
  const [copied, setCopied] = useState(false);

  const isEditingSaved = Boolean(data?.id);

  const textStats = useMemo(() => {
    const raw = data?.rawText ?? '';
    const trimmed = raw.trim();
    if (!trimmed) return { chars: 0, words: 0, lines: 0 };
    return {
      chars: trimmed.length,
      words: trimmed.split(/\s+/).length,
      lines: trimmed.split(/\r?\n/).length,
    };
  }, [data?.rawText]);

  const matchCount = useMemo(() => {
    const raw = data?.rawText ?? '';
    const q = rawSearch.trim();
    if (!raw || !q) return 0;
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return (raw.match(new RegExp(escaped, 'gi')) ?? []).length;
  }, [data?.rawText, rawSearch]);

  const updateField = <K extends keyof DocumentFormData>(key: K, value: DocumentFormData[K]) => {
    if (!data) return;
    onChange({ ...data, [key]: value });
  };

  const updateKvField = (index: number, patch: Partial<ExtractedField>) => {
    if (!data) return;
    const nextFields = data.fields.map((item, i) =>
      i === index ? { ...item, ...patch, edited: true } : item
    );
    onChange({ ...data, fields: nextFields });
  };

  const addKvField = () => {
    if (!data) return;
    const nextFields: ExtractedField[] = [
      ...data.fields,
      { key: '', value: '', pageNumber: 1, edited: true },
    ];
    onChange({ ...data, fields: nextFields });
    setActiveTab('fields');
  };

  const removeKvField = (index: number) => {
    if (!data) return;
    const nextFields = data.fields.filter((_, i) => i !== index);
    onChange({ ...data, fields: nextFields });
  };

  const copyRawText = async () => {
    if (!data?.rawText) return;
    try {
      await navigator.clipboard.writeText(data.rawText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  if (isExtracting) {
    return (
      <section className="pane pane-right" aria-label="Extracted PDF Data">
        <div className="pane-header">
          <div>
            <h2 className="pane-title">Extracted Information</h2>
            <p className="pane-subtitle">Reading PDF contents via Java backend…</p>
          </div>
        </div>
        <div className="empty-state">
          <div className="spinner" />
          <h3>Extracting PDF Data</h3>
          <p>Parsing pages, document metadata, and key-value fields…</p>
        </div>
      </section>
    );
  }

  if (!data) {
    return (
      <section className="pane pane-right" aria-label="Extracted PDF Data">
        <div className="pane-header">
          <div>
            <h2 className="pane-title">Extracted Information</h2>
            <p className="pane-subtitle">Review and verify data before saving to PostgreSQL</p>
          </div>
        </div>
        <div className="empty-state">
          <div className="empty-icon" aria-hidden="true">
            <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4">
              <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
              <rect x="9" y="3" width="6" height="4" rx="1" />
              <line x1="9" y1="12" x2="15" y2="12" />
              <line x1="9" y1="16" x2="13" y2="16" />
            </svg>
          </div>
          <h3>No PDF uploaded yet</h3>
          <p>
            Upload a PDF on the left side. All extracted details, key-value pairs, and raw text will
            appear here for your verification before saving to PostgreSQL.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="pane pane-right" aria-label="Extracted PDF Data">
      <div className="pane-header">
        <div>
          <h2 className="pane-title">
            {isEditingSaved ? `Saved Record #${data.id}` : 'Extracted Information'}
          </h2>
          <p className="pane-subtitle">
            {isEditingSaved
              ? 'Review or edit the stored fields and update PostgreSQL'
              : 'Check every field against the PDF on the left, edit if needed, then save'}
          </p>
        </div>
        <span className={`status-badge status-${(data.status || 'VERIFIED').toLowerCase()}`}>
          {isEditingSaved ? data.status || 'VERIFIED' : 'PENDING REVIEW'}
        </span>
      </div>

      {data.duplicateDocumentId && !isEditingSaved && (
        <div className="alert-banner alert-warning" role="status">
          <span>
            An identical PDF file (same SHA-256 hash) is already saved as{' '}
            <strong>Record #{data.duplicateDocumentId}</strong>.
          </span>
          {onViewDuplicate && (
            <button
              type="button"
              className="link-button"
              onClick={() => onViewDuplicate(data.duplicateDocumentId!)}
            >
              View existing
            </button>
          )}
        </div>
      )}

      <div className="subtabs" role="tablist" aria-label="Extracted data sections">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'summary'}
          className={`subtab ${activeTab === 'summary' ? 'subtab-active' : ''}`}
          onClick={() => setActiveTab('summary')}
        >
          Summary &amp; Details
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'fields'}
          className={`subtab ${activeTab === 'fields' ? 'subtab-active' : ''}`}
          onClick={() => setActiveTab('fields')}
        >
          Key-Value Fields
          <span className="tab-count">{data.fields.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'raw'}
          className={`subtab ${activeTab === 'raw' ? 'subtab-active' : ''}`}
          onClick={() => setActiveTab('raw')}
        >
          Raw PDF Text
        </button>
      </div>

      <div className="pane-scroll-body">
        {activeTab === 'summary' && (
          <div className="form-sections">
            <div className="form-section">
              <h3 className="section-label">Core Document Fields</h3>
              <div className="form-grid">
                <label className="field">
                  <span>Document Type</span>
                  <select
                    value={data.documentType}
                    onChange={(e) => updateField('documentType', e.target.value)}
                  >
                    {!DOCUMENT_TYPES.includes(data.documentType) && data.documentType && (
                      <option value={data.documentType}>{data.documentType}</option>
                    )}
                    {DOCUMENT_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="field">
                  <span>Reference / Invoice No.</span>
                  <input
                    type="text"
                    value={data.referenceNumber}
                    placeholder="e.g. INV-2026-0042"
                    onChange={(e) => updateField('referenceNumber', e.target.value)}
                  />
                </label>

                <label className="field">
                  <span>Document Date</span>
                  <input
                    type="text"
                    value={data.documentDate}
                    placeholder="e.g. 2026-12-30"
                    onChange={(e) => updateField('documentDate', e.target.value)}
                  />
                </label>

                <label className="field">
                  <span>Total Amount</span>
                  <input
                    type="text"
                    value={data.totalAmount}
                    placeholder="e.g. $1,250.00"
                    onChange={(e) => updateField('totalAmount', e.target.value)}
                  />
                </label>

                <label className="field">
                  <span>Sender / Vendor</span>
                  <input
                    type="text"
                    value={data.senderName}
                    placeholder="Extracted vendor or issuer"
                    onChange={(e) => updateField('senderName', e.target.value)}
                  />
                </label>

                <label className="field">
                  <span>Recipient / Customer</span>
                  <input
                    type="text"
                    value={data.recipientName}
                    placeholder="Extracted recipient or client"
                    onChange={(e) => updateField('recipientName', e.target.value)}
                  />
                </label>

                <label className="field">
                  <span>Email Address</span>
                  <input
                    type="email"
                    value={data.email}
                    placeholder="name@company.com"
                    onChange={(e) => updateField('email', e.target.value)}
                  />
                </label>

                <label className="field">
                  <span>Phone Number</span>
                  <input
                    type="text"
                    value={data.phone}
                    placeholder="+1 555-0100"
                    onChange={(e) => updateField('phone', e.target.value)}
                  />
                </label>
              </div>
            </div>

            <div className="form-section">
              <h3 className="section-label">PDF Metadata</h3>
              <div className="form-grid">
                <label className="field">
                  <span>PDF Title</span>
                  <input
                    type="text"
                    value={data.pdfTitle}
                    placeholder="—"
                    onChange={(e) => updateField('pdfTitle', e.target.value)}
                  />
                </label>

                <label className="field">
                  <span>Author</span>
                  <input
                    type="text"
                    value={data.pdfAuthor}
                    placeholder="—"
                    onChange={(e) => updateField('pdfAuthor', e.target.value)}
                  />
                </label>

                <label className="field field-full">
                  <span>Subject</span>
                  <input
                    type="text"
                    value={data.pdfSubject}
                    placeholder="—"
                    onChange={(e) => updateField('pdfSubject', e.target.value)}
                  />
                </label>
              </div>
            </div>

            <div className="form-section">
              <h3 className="section-label">Verification Details</h3>
              <div className="form-grid">
                <label className="field">
                  <span>Verified By</span>
                  <input
                    type="text"
                    value={data.verifiedBy}
                    placeholder="Your name or reviewer ID"
                    onChange={(e) => updateField('verifiedBy', e.target.value)}
                  />
                </label>

                <label className="field">
                  <span>Status</span>
                  <select
                    value={data.status}
                    onChange={(e) => updateField('status', e.target.value)}
                  >
                    <option value="VERIFIED">VERIFIED</option>
                    <option value="APPROVED">APPROVED</option>
                    <option value="NEEDS_FOLLOWUP">NEEDS_FOLLOWUP</option>
                  </select>
                </label>

                <label className="field field-full">
                  <span>Reviewer Notes</span>
                  <textarea
                    rows={3}
                    value={data.reviewerNotes}
                    placeholder="Optional notes or remarks about this document…"
                    onChange={(e) => updateField('reviewerNotes', e.target.value)}
                  />
                </label>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'fields' && (
          <div className="kv-section">
            <div className="kv-toolbar">
              <p className="kv-hint">
                Automatically detected <code>Key: Value</code> pairs from the PDF. Edit any row or
                add missing fields.
              </p>
              <button type="button" className="btn btn-secondary btn-sm" onClick={addKvField}>
                + Add Field
              </button>
            </div>

            {data.fields.length === 0 ? (
              <div className="kv-empty">
                No <code>Key: Value</code> lines were automatically detected in this PDF. You can
                click <strong>+ Add Field</strong> to record custom fields manually.
              </div>
            ) : (
              <div className="kv-table-wrap">
                <table className="kv-table">
                  <thead>
                    <tr>
                      <th style={{ width: '32%' }}>Field Name</th>
                      <th>Value</th>
                      <th style={{ width: '64px' }}>Page</th>
                      <th style={{ width: '48px' }} aria-label="Delete" />
                    </tr>
                  </thead>
                  <tbody>
                    {data.fields.map((field, index) => (
                      <tr key={index}>
                        <td>
                          <div className="kv-key-cell">
                            <input
                              type="text"
                              value={field.key}
                              placeholder="Field name"
                              onChange={(e) => updateKvField(index, { key: e.target.value })}
                            />
                            {field.edited && <span className="edited-pill">Edited</span>}
                          </div>
                        </td>
                        <td>
                          <input
                            type="text"
                            value={field.value}
                            placeholder="Value"
                            onChange={(e) => updateKvField(index, { value: e.target.value })}
                          />
                        </td>
                        <td className="kv-page-cell">{field.pageNumber ?? '—'}</td>
                        <td>
                          <button
                            type="button"
                            className="icon-btn icon-btn-danger"
                            title="Remove field"
                            onClick={() => removeKvField(index)}
                            aria-label={`Remove ${field.key || 'field'}`}
                          >
                            ×
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeTab === 'raw' && (
          <div className="raw-section">
            <div className="raw-toolbar">
              <input
                type="search"
                className="raw-search-input"
                placeholder="Search extracted text…"
                value={rawSearch}
                onChange={(e) => setRawSearch(e.target.value)}
              />
              {rawSearch.trim() && (
                <span className="raw-match-count">
                  {matchCount} {matchCount === 1 ? 'match' : 'matches'}
                </span>
              )}
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={copyRawText}
                disabled={!data.rawText}
              >
                {copied ? 'Copied!' : 'Copy Text'}
              </button>
            </div>
            <div className="raw-stats">
              <span>{data.pageCount} {data.pageCount === 1 ? 'page' : 'pages'}</span>
              <span>{textStats.lines} lines</span>
              <span>{textStats.words} words</span>
              <span>{textStats.chars} characters</span>
            </div>
            {data.rawText ? (
              <pre className="raw-text-box">{highlightMatches(data.rawText, rawSearch)}</pre>
            ) : (
              <div className="kv-empty">
                No selectable text was found in this PDF. (Scanned image-only PDFs require OCR.)
              </div>
            )}
          </div>
        )}
      </div>

      <footer className="pane-footer">
        <label className="verify-checkbox">
          <input
            type="checkbox"
            checked={isVerified}
            onChange={(e) => onVerifiedChange(e.target.checked)}
          />
          <span>
            I have checked all information read from the PDF and confirm it is accurate to save.
          </span>
        </label>

        <div className="footer-actions">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={onDiscard}
            disabled={isSaving}
          >
            {isEditingSaved ? 'Close' : 'Discard'}
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={onSave}
            disabled={!isVerified || isSaving}
          >
            {isSaving
              ? 'Saving…'
              : isEditingSaved
                ? 'Update in Database'
                : 'Save to Database'}
          </button>
        </div>
      </footer>
    </section>
  );
}
