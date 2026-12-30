import type {
  DocumentDetail,
  DocumentFormData,
  DocumentSummary,
  ExtractionResponse,
} from './types';

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '/api';

async function parseError(response: Response): Promise<string> {
  try {
    const data = await response.json();
    if (data && typeof data.message === 'string') {
      if (data.fieldErrors && typeof data.fieldErrors === 'object') {
        const details = Object.entries(data.fieldErrors)
          .map(([k, v]) => `${k}: ${v}`)
          .join(', ');
        if (details) return `${data.message} (${details})`;
      }
      return data.message;
    }
  } catch {
    // Ignore JSON parsing failure and fall back to status text
  }
  return `Request failed (${response.status} ${response.statusText})`;
}

export async function checkHealth(): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/health`);
    return res.ok;
  } catch {
    return false;
  }
}

export async function extractPdf(file: File): Promise<ExtractionResponse> {
  const formData = new FormData();
  formData.append('file', file);

  const res = await fetch(`${API_BASE}/documents/extract`, {
    method: 'POST',
    body: formData,
  });

  if (!res.ok) {
    throw new Error(await parseError(res));
  }
  return res.json();
}

export async function discardTempPdf(tempFileId: string): Promise<void> {
  await fetch(`${API_BASE}/documents/temp/${encodeURIComponent(tempFileId)}`, {
    method: 'DELETE',
  });
}

function toPayload(form: DocumentFormData) {
  return {
    tempFileId: form.tempFileId ?? null,
    fileName: form.fileName,
    fileSizeBytes: form.fileSizeBytes,
    sha256Hash: form.sha256Hash || null,
    pageCount: form.pageCount,
    documentType: form.documentType || null,
    referenceNumber: form.referenceNumber || null,
    documentDate: form.documentDate || null,
    senderName: form.senderName || null,
    recipientName: form.recipientName || null,
    totalAmount: form.totalAmount || null,
    email: form.email || null,
    phone: form.phone || null,
    pdfTitle: form.pdfTitle || null,
    pdfAuthor: form.pdfAuthor || null,
    pdfSubject: form.pdfSubject || null,
    pdfKeywords: form.pdfKeywords || null,
    rawText: form.rawText,
    reviewerNotes: form.reviewerNotes || null,
    verifiedBy: form.verifiedBy || null,
    status: form.status || 'VERIFIED',
    fields: form.fields
      .filter((f) => f.key.trim().length > 0)
      .map((f) => ({
        key: f.key.trim(),
        value: f.value,
        pageNumber: f.pageNumber,
        edited: f.edited,
      })),
  };
}

export async function saveDocument(form: DocumentFormData): Promise<DocumentDetail> {
  const res = await fetch(`${API_BASE}/documents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(toPayload(form)),
  });

  if (!res.ok) {
    throw new Error(await parseError(res));
  }
  return res.json();
}

export async function updateDocument(id: number, form: DocumentFormData): Promise<DocumentDetail> {
  const res = await fetch(`${API_BASE}/documents/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(toPayload(form)),
  });

  if (!res.ok) {
    throw new Error(await parseError(res));
  }
  return res.json();
}

export async function listDocuments(query = '', docType = ''): Promise<DocumentSummary[]> {
  const params = new URLSearchParams();
  if (query.trim()) params.set('q', query.trim());
  if (docType.trim()) params.set('docType', docType.trim());
  const qs = params.toString();

  const res = await fetch(`${API_BASE}/documents${qs ? `?${qs}` : ''}`);
  if (!res.ok) {
    throw new Error(await parseError(res));
  }
  return res.json();
}

export async function getDocument(id: number): Promise<DocumentDetail> {
  const res = await fetch(`${API_BASE}/documents/${id}`);
  if (!res.ok) {
    throw new Error(await parseError(res));
  }
  return res.json();
}

export async function deleteDocument(id: number): Promise<void> {
  const res = await fetch(`${API_BASE}/documents/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) {
    throw new Error(await parseError(res));
  }
}

export function getDocumentPdfUrl(id: number): string {
  return `${API_BASE}/documents/${id}/file`;
}
