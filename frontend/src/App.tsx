import { useCallback, useEffect, useRef, useState } from 'react';
import {
  checkHealth,
  deleteDocument,
  discardTempPdf,
  extractPdf,
  getDocument,
  getDocumentPdfUrl,
  listDocuments,
  saveDocument,
  updateDocument,
} from './api';
import { ExtractedDataPane } from './components/ExtractedDataPane';
import { PdfUploadPane } from './components/PdfUploadPane';
import { SavedRecordsView } from './components/SavedRecordsView';
import type { DocumentDetail, DocumentFormData, DocumentSummary, ExtractionResponse } from './types';

type AppTab = 'workspace' | 'records';

interface ToastMessage {
  type: 'success' | 'error';
  text: string;
}

function mapExtractionToForm(res: ExtractionResponse): DocumentFormData {
  return {
    tempFileId: res.tempFileId,
    fileName: res.fileName,
    fileSizeBytes: res.fileSizeBytes,
    sha256Hash: res.sha256Hash,
    pageCount: res.pageCount,
    documentType: res.documentType ?? 'General Document',
    referenceNumber: res.referenceNumber ?? '',
    documentDate: res.documentDate ?? '',
    senderName: res.senderName ?? '',
    recipientName: res.recipientName ?? '',
    totalAmount: res.totalAmount ?? '',
    email: res.email ?? '',
    phone: res.phone ?? '',
    pdfTitle: res.pdfTitle ?? '',
    pdfAuthor: res.pdfAuthor ?? '',
    pdfSubject: res.pdfSubject ?? '',
    pdfKeywords: res.pdfKeywords ?? '',
    rawText: res.rawText ?? '',
    reviewerNotes: '',
    verifiedBy: '',
    status: 'VERIFIED',
    fields: res.fields ?? [],
    duplicateDocumentId: res.duplicateDocumentId,
  };
}

function mapDetailToForm(detail: DocumentDetail): DocumentFormData {
  return {
    id: detail.id,
    fileName: detail.fileName,
    fileSizeBytes: detail.fileSizeBytes,
    sha256Hash: detail.sha256Hash ?? '',
    pageCount: detail.pageCount,
    documentType: detail.documentType ?? 'General Document',
    referenceNumber: detail.referenceNumber ?? '',
    documentDate: detail.documentDate ?? '',
    senderName: detail.senderName ?? '',
    recipientName: detail.recipientName ?? '',
    totalAmount: detail.totalAmount ?? '',
    email: detail.email ?? '',
    phone: detail.phone ?? '',
    pdfTitle: detail.pdfTitle ?? '',
    pdfAuthor: detail.pdfAuthor ?? '',
    pdfSubject: detail.pdfSubject ?? '',
    pdfKeywords: detail.pdfKeywords ?? '',
    rawText: detail.rawText ?? '',
    reviewerNotes: detail.reviewerNotes ?? '',
    verifiedBy: detail.verifiedBy ?? '',
    status: detail.status || 'VERIFIED',
    fields: detail.fields ?? [],
    createdAt: detail.createdAt,
    updatedAt: detail.updatedAt,
  };
}

export function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('workspace');
  const [apiOnline, setApiOnline] = useState<boolean | null>(null);

  // Split-screen workspace state
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isBlobUrl, setIsBlobUrl] = useState(false);
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const [selectedFileSize, setSelectedFileSize] = useState(0);
  const [formData, setFormData] = useState<DocumentFormData | null>(null);
  const [isExtracting, setIsExtracting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isVerified, setIsVerified] = useState(false);

  // Saved records state
  const [records, setRecords] = useState<DocumentSummary[]>([]);
  const [recordsLoading, setRecordsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [docTypeFilter, setDocTypeFilter] = useState('');

  // Notification toast
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimer = useRef<number | null>(null);

  const showToast = useCallback((type: 'success' | 'error', text: string) => {
    if (toastTimer.current) {
      window.clearTimeout(toastTimer.current);
    }
    setToast({ type, text });
    toastTimer.current = window.setTimeout(() => setToast(null), 5000);
  }, []);

  const revokePreviewIfBlob = useCallback((url: string | null, wasBlob: boolean) => {
    if (url && wasBlob) {
      URL.revokeObjectURL(url);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    const ping = async () => {
      const ok = await checkHealth();
      if (mounted) setApiOnline(ok);
    };
    ping();
    const interval = window.setInterval(ping, 20000);
    return () => {
      mounted = false;
      window.clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    return () => {
      revokePreviewIfBlob(previewUrl, isBlobUrl);
    };
  }, [previewUrl, isBlobUrl, revokePreviewIfBlob]);

  const loadRecords = useCallback(
    async (query = searchQuery, docType = docTypeFilter) => {
      setRecordsLoading(true);
      try {
        const data = await listDocuments(query, docType);
        setRecords(data);
      } catch (err) {
        showToast('error', err instanceof Error ? err.message : 'Failed to load saved records.');
      } finally {
        setRecordsLoading(false);
      }
    },
    [searchQuery, docTypeFilter, showToast]
  );

  useEffect(() => {
    if (activeTab === 'records') {
      const handle = window.setTimeout(() => {
        loadRecords(searchQuery, docTypeFilter);
      }, 200);
      return () => window.clearTimeout(handle);
    }
  }, [activeTab, searchQuery, docTypeFilter, loadRecords]);

  const handleResetWorkspace = useCallback(() => {
    if (formData?.tempFileId && !formData.id) {
      discardTempPdf(formData.tempFileId).catch(() => undefined);
    }
    revokePreviewIfBlob(previewUrl, isBlobUrl);
    setPreviewUrl(null);
    setIsBlobUrl(false);
    setSelectedFileName(null);
    setSelectedFileSize(0);
    setFormData(null);
    setIsVerified(false);
  }, [formData, previewUrl, isBlobUrl, revokePreviewIfBlob]);

  const handleFileSelected = async (file: File) => {
    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      showToast('error', 'Please select a valid PDF (.pdf) file.');
      return;
    }

    if (formData?.tempFileId && !formData.id) {
      discardTempPdf(formData.tempFileId).catch(() => undefined);
    }

    const nextUrl = URL.createObjectURL(file);
    revokePreviewIfBlob(previewUrl, isBlobUrl);
    setPreviewUrl(nextUrl);
    setIsBlobUrl(true);
    setSelectedFileName(file.name);
    setSelectedFileSize(file.size);
    setFormData(null);
    setIsVerified(false);
    setIsExtracting(true);
    setActiveTab('workspace');

    try {
      const extracted = await extractPdf(file);
      setFormData(mapExtractionToForm(extracted));
      setApiOnline(true);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to extract PDF data.');
    } finally {
      setIsExtracting(false);
    }
  };

  const handleSave = async () => {
    if (!formData || !isVerified) return;
    setIsSaving(true);
    try {
      if (formData.id) {
        const updated = await updateDocument(formData.id, formData);
        setFormData(mapDetailToForm(updated));
        setIsVerified(false);
        showToast('success', `Record #${updated.id} updated in PostgreSQL.`);
      } else {
        const saved = await saveDocument(formData);
        showToast('success', `Saved "${saved.fileName}" to PostgreSQL as Record #${saved.id}.`);
        revokePreviewIfBlob(previewUrl, isBlobUrl);
        setPreviewUrl(getDocumentPdfUrl(saved.id));
        setIsBlobUrl(false);
        setFormData(mapDetailToForm(saved));
        setIsVerified(false);
      }
      loadRecords(searchQuery, docTypeFilter);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to save document.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleOpenRecord = async (id: number) => {
    try {
      const detail = await getDocument(id);
      revokePreviewIfBlob(previewUrl, isBlobUrl);
      setPreviewUrl(getDocumentPdfUrl(detail.id));
      setIsBlobUrl(false);
      setSelectedFileName(detail.fileName);
      setSelectedFileSize(detail.fileSizeBytes);
      setFormData(mapDetailToForm(detail));
      setIsVerified(false);
      setActiveTab('workspace');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Could not open saved record.');
    }
  };

  const handleDeleteRecord = async (id: number) => {
    try {
      await deleteDocument(id);
      showToast('success', `Deleted Record #${id} from PostgreSQL.`);
      if (formData?.id === id) {
        handleResetWorkspace();
      }
      loadRecords(searchQuery, docTypeFilter);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to delete record.');
    }
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true">
            DMS
          </div>
          <div>
            <h1>Document Management System</h1>
            <p>Upload PDF · Verify extracted data · Save to PostgreSQL</p>
          </div>
        </div>

        <nav className="main-nav" aria-label="Primary navigation">
          <button
            type="button"
            className={`nav-tab ${activeTab === 'workspace' ? 'nav-tab-active' : ''}`}
            onClick={() => setActiveTab('workspace')}
          >
            Upload &amp; Verify
          </button>
          <button
            type="button"
            className={`nav-tab ${activeTab === 'records' ? 'nav-tab-active' : ''}`}
            onClick={() => setActiveTab('records')}
          >
            Saved Records
          </button>
        </nav>

        <div className="status-indicator" title="Java Spring Boot backend status">
          <span
            className={`status-dot ${
              apiOnline === true ? 'dot-online' : apiOnline === false ? 'dot-offline' : 'dot-pending'
            }`}
          />
          <span>
            {apiOnline === true
              ? 'API Connected'
              : apiOnline === false
                ? 'API Offline'
                : 'Connecting…'}
          </span>
        </div>
      </header>

      {toast && (
        <div
          className={`toast toast-${toast.type}`}
          role={toast.type === 'error' ? 'alert' : 'status'}
        >
          <span>{toast.text}</span>
          <button
            type="button"
            className="toast-close"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
          >
            ×
          </button>
        </div>
      )}

      <main className="main-content">
        {activeTab === 'workspace' ? (
          <div className="split-workspace">
            <PdfUploadPane
              previewUrl={previewUrl}
              fileName={selectedFileName}
              fileSizeBytes={selectedFileSize}
              pageCount={formData?.pageCount ?? null}
              isExtracting={isExtracting}
              isSavedRecord={Boolean(formData?.id)}
              onFileSelected={handleFileSelected}
              onReset={handleResetWorkspace}
            />
            <ExtractedDataPane
              data={formData}
              isExtracting={isExtracting}
              isSaving={isSaving}
              isVerified={isVerified}
              onVerifiedChange={setIsVerified}
              onChange={setFormData}
              onSave={handleSave}
              onDiscard={handleResetWorkspace}
              onViewDuplicate={handleOpenRecord}
            />
          </div>
        ) : (
          <SavedRecordsView
            records={records}
            loading={recordsLoading}
            searchQuery={searchQuery}
            docTypeFilter={docTypeFilter}
            onSearchChange={setSearchQuery}
            onDocTypeChange={setDocTypeFilter}
            onRefresh={() => loadRecords(searchQuery, docTypeFilter)}
            onOpenRecord={handleOpenRecord}
            onDeleteRecord={handleDeleteRecord}
          />
        )}
      </main>
    </div>
  );
}

export default App;
