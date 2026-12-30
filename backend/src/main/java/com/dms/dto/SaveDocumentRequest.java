package com.dms.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.List;

public record SaveDocumentRequest(
        String tempFileId,
        @NotBlank(message = "File name is required")
        @Size(max = 255)
        String fileName,
        long fileSizeBytes,
        @Size(max = 64)
        String sha256Hash,
        int pageCount,
        @Size(max = 100)
        String documentType,
        @Size(max = 120)
        String referenceNumber,
        @Size(max = 50)
        String documentDate,
        @Size(max = 255)
        String senderName,
        @Size(max = 255)
        String recipientName,
        @Size(max = 80)
        String totalAmount,
        @Size(max = 255)
        String email,
        @Size(max = 80)
        String phone,
        @Size(max = 500)
        String pdfTitle,
        @Size(max = 255)
        String pdfAuthor,
        @Size(max = 500)
        String pdfSubject,
        @Size(max = 500)
        String pdfKeywords,
        String rawText,
        String reviewerNotes,
        @Size(max = 150)
        String verifiedBy,
        @Size(max = 40)
        String status,
        @Valid
        List<ExtractedFieldDto> fields
) {
}
