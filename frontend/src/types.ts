export interface ExtractedField {
  key: string;
  value: string;
  pageNumber: number | null;
  edited: boolean;
}

export interface DocumentFormData {
  id?: number;
  tempFileId?: string;
  fileName: string;
  fileSizeBytes: number;
  sha256Hash: string;
  pageCount: number;
  documentType: string;
  referenceNumber: string;
  documentDate: string;
  senderName: string;
  recipientName: string;
  totalAmount: string;
  email: string;
  phone: string;
  pdfTitle: string;
  pdfAuthor: string;
  pdfSubject: string;
  pdfKeywords: string;
  rawText: string;
  reviewerNotes: string;
  verifiedBy: string;
  status: string;
  fields: ExtractedField[];
  duplicateDocumentId?: number | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface ExtractionResponse {
  tempFileId: string;
  fileName: string;
  fileSizeBytes: number;
  sha256Hash: string;
  pageCount: number;
  documentType: string | null;
  referenceNumber: string | null;
  documentDate: string | null;
  senderName: string | null;
  recipientName: string | null;
  totalAmount: string | null;
  email: string | null;
  phone: string | null;
  pdfTitle: string | null;
  pdfAuthor: string | null;
  pdfSubject: string | null;
  pdfKeywords: string | null;
  rawText: string | null;
  fields: ExtractedField[];
  duplicateDocumentId: number | null;
}

export interface DocumentSummary {
  id: number;
  fileName: string;
  fileSizeBytes: number;
  pageCount: number;
  documentType: string | null;
  referenceNumber: string | null;
  documentDate: string | null;
  senderName: string | null;
  totalAmount: string | null;
  verifiedBy: string | null;
  status: string;
  fieldCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface DocumentDetail {
  id: number;
  fileName: string;
  fileSizeBytes: number;
  sha256Hash: string | null;
  pageCount: number;
  documentType: string | null;
  referenceNumber: string | null;
  documentDate: string | null;
  senderName: string | null;
  recipientName: string | null;
  totalAmount: string | null;
  email: string | null;
  phone: string | null;
  pdfTitle: string | null;
  pdfAuthor: string | null;
  pdfSubject: string | null;
  pdfKeywords: string | null;
  rawText: string | null;
  reviewerNotes: string | null;
  verifiedBy: string | null;
  status: string;
  fields: ExtractedField[];
  createdAt: string;
  updatedAt: string;
}
