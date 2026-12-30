package com.dms.dto;

import java.time.Instant;
import java.util.List;

public record DocumentDetailDto(
        Long id,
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
        String reviewerNotes,
        String verifiedBy,
        String status,
        List<ExtractedFieldDto> fields,
        Instant createdAt,
        Instant updatedAt
) {
}
