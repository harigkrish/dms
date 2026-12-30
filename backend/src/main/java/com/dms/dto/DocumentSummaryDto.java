package com.dms.dto;

import java.time.Instant;

public record DocumentSummaryDto(
        Long id,
        String fileName,
        long fileSizeBytes,
        int pageCount,
        String documentType,
        String referenceNumber,
        String documentDate,
        String senderName,
        String totalAmount,
        String verifiedBy,
        String status,
        int fieldCount,
        Instant createdAt,
        Instant updatedAt
) {
}
