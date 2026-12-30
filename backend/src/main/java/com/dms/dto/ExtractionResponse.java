package com.dms.dto;

import java.util.List;

public record ExtractionResponse(
        String tempFileId,
        String fileName,
        long fileSizeBytes,
        String sha256Hash,
        int pageCount,
        String documentType,
        String referenceNumber,
        String documentDate,
        String senderName,
        String recipientName,
        String totalAmount,
        String email,
        String phone,
        String pdfTitle,
        String pdfAuthor,
        String pdfSubject,
        String pdfKeywords,
        String rawText,
        List<ExtractedFieldDto> fields,
        Long duplicateDocumentId
) {
}
