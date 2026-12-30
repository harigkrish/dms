import React, { useRef, useState } from 'react';
import { formatBytes } from '../utils/format';

interface PdfUploadPaneProps {
  previewUrl: string | null;
  fileName: string | null;
  fileSizeBytes: number;
  pageCount: number | null;
  isExtracting: boolean;
  isSavedRecord: boolean;
  onFileSelected: (file: File) => void;
  onReset: () => void;
}

export function PdfUploadPane({
  previewUrl,
  fileName,
  fileSizeBytes,
  pageCount,
  isExtracting,
  isSavedRecord,
  onFileSelected,
  onReset,
}: PdfUploadPaneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    onFileSelected(file);
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    handleFiles(e.dataTransfer.files);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  return (
    <section className="pane pane-left" aria-label="PDF Upload and Preview">
      <div className="pane-header">
        <div>
          <h2 className="pane-title">Source PDF</h2>
          <p className="pane-subtitle">
            {isSavedRecord
              ? 'Stored PDF retrieved from the server'
              : 'Upload a PDF to read its data on the right'}
          </p>
        </div>

        <div className="pane-header-actions">
          <input
            ref={inputRef}
            type="file"
            accept="application/pdf,.pdf"
            className="visually-hidden"
            onChange={(e) => handleFiles(e.target.files)}
          />
          {previewUrl && (
            <>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => inputRef.current?.click()}
                disabled={isExtracting}
              >
                Upload New PDF
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={onReset}
                disabled={isExtracting}
              >
                Clear
              </button>
            </>
          )}
        </div>
      </div>

      {!previewUrl ? (
        <div
          className={`dropzone ${isDragging ? 'dropzone-active' : ''}`}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onClick={() => inputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
        >
          <div className="dropzone-icon" aria-hidden="true">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="12" y1="18" x2="12" y2="12" />
              <polyline points="9 15 12 12 15 15" />
            </svg>
          </div>
          <h3>Drop your PDF file here</h3>
          <p>or click to browse from your computer</p>
          <span className="dropzone-hint">Supports unlocked PDF files up to 25 MB</span>
        </div>
      ) : (
        <div className="pdf-preview-wrapper">
          <div className="file-meta-bar">
            <div className="file-meta-name" title={fileName ?? undefined}>
              <span className="pdf-badge">PDF</span>
              <span>{fileName}</span>
            </div>
            <div className="file-meta-chips">
              {pageCount !== null && pageCount > 0 && (
                <span className="meta-chip">{pageCount} {pageCount === 1 ? 'page' : 'pages'}</span>
              )}
              <span className="meta-chip">{formatBytes(fileSizeBytes)}</span>
              <a
                href={previewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="meta-link"
              >
                Open in tab ↗
              </a>
            </div>
          </div>

          <div className="pdf-frame-container">
            {isExtracting && (
              <div className="pdf-overlay">
                <div className="spinner" />
                <p>Reading PDF text and fields…</p>
              </div>
            )}
            <iframe
              src={previewUrl}
              title={fileName ?? 'PDF preview'}
              className="pdf-iframe"
            />
          </div>
        </div>
      )}
    </section>
  );
}
