import { useState } from 'react';
import { getDocumentPdfUrl } from '../api';
import type { DocumentSummary } from '../types';
import { formatBytes, formatTimestamp } from '../utils/format';

interface SavedRecordsViewProps {
  records: DocumentSummary[];
  loading: boolean;
  searchQuery: string;
  docTypeFilter: string;
  onSearchChange: (q: string) => void;
  onDocTypeChange: (type: string) => void;
  onRefresh: () => void;
  onOpenRecord: (id: number) => void;
  onDeleteRecord: (id: number) => void;
}

const DOC_TYPE_OPTIONS = [
  'Invoice',
  'Purchase Order',
  'Receipt',
  'Quotation',
  'Contract',
  'Statement',
  'Certificate',
  'Report',
  'Resume',
  'General Document',
];

export function SavedRecordsView({
  records,
  loading,
  searchQuery,
  docTypeFilter,
  onSearchChange,
  onDocTypeChange,
  onRefresh,
  onOpenRecord,
  onDeleteRecord,
}: SavedRecordsViewProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const totalPages = records.reduce((acc, r) => acc + r.pageCount, 0);
  const uniqueTypes = new Set(records.map((r) => r.documentType || 'General Document')).size;

  return (
    <div className="records-page">
      <div className="stats-row">
        <div className="stat-card">
          <span className="stat-label">Saved Documents</span>
          <strong className="stat-value">{records.length}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Total Pages Indexed</span>
          <strong className="stat-value">{totalPages}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Document Types</span>
          <strong className="stat-value">{uniqueTypes}</strong>
        </div>
      </div>

      <div className="records-card">
        <div className="records-toolbar">
          <input
            type="search"
            className="search-input"
            placeholder="Search by file name, reference no., sender, email, or text…"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
          />
          <select
            className="filter-select"
            value={docTypeFilter}
            onChange={(e) => onDocTypeChange(e.target.value)}
          >
            <option value="">All Document Types</option>
            {DOC_TYPE_OPTIONS.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onRefresh}
            disabled={loading}
          >
            {loading ? 'Refreshing…' : 'Refresh'}
          </button>
        </div>

        {loading && records.length === 0 ? (
          <div className="empty-state compact">
            <div className="spinner" />
            <p>Loading saved records from PostgreSQL…</p>
          </div>
        ) : records.length === 0 ? (
          <div className="empty-state compact">
            <h3>No saved documents found</h3>
            <p>
              {searchQuery || docTypeFilter
                ? 'Try clearing your search or filter criteria.'
                : 'Upload and verify a PDF in the Upload & Verify tab to save your first record.'}
            </p>
          </div>
        ) : (
          <div className="table-scroll">
            <table className="records-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Document</th>
                  <th>Type</th>
                  <th>Reference</th>
                  <th>Sender</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Saved At</th>
                  <th style={{ width: '210px' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {records.map((record) => (
                  <tr key={record.id}>
                    <td className="mono">#{record.id}</td>
                    <td>
                      <div className="doc-cell">
                        <strong>{record.fileName}</strong>
                        <span>
                          {record.pageCount} {record.pageCount === 1 ? 'page' : 'pages'} ·{' '}
                          {formatBytes(record.fileSizeBytes)} · {record.fieldCount} fields
                        </span>
                      </div>
                    </td>
                    <td>{record.documentType || '—'}</td>
                    <td className="mono">{record.referenceNumber || '—'}</td>
                    <td>{record.senderName || '—'}</td>
                    <td className="mono">{record.totalAmount || '—'}</td>
                    <td>
                      <span className={`status-badge status-${record.status.toLowerCase()}`}>
                        {record.status}
                      </span>
                    </td>
                    <td className="nowrap">{formatTimestamp(record.createdAt)}</td>
                    <td>
                      <div className="row-actions">
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => onOpenRecord(record.id)}
                        >
                          View / Edit
                        </button>
                        <a
                          href={getDocumentPdfUrl(record.id)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-ghost btn-sm"
                        >
                          PDF ↗
                        </a>
                        {confirmDeleteId === record.id ? (
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => {
                              setConfirmDeleteId(null);
                              onDeleteRecord(record.id);
                            }}
                          >
                            Confirm
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm text-danger"
                            onClick={() => setConfirmDeleteId(record.id)}
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
