package com.dms.service;

import com.dms.config.DmsProperties;
import com.dms.dto.ExtractedFieldDto;
import com.dms.dto.ExtractionResponse;
import com.dms.exception.BadRequestException;
import com.dms.model.DocumentEntity;
import com.dms.repository.DocumentRepository;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDDocumentInformation;
import org.apache.pdfbox.text.PDFTextStripper;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Paths;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.List;
import java.util.Locale;

@Service
public class PdfExtractionService {

    private static final byte[] PDF_MAGIC = {'%', 'P', 'D', 'F', '-'};

    private final DmsProperties properties;
    private final FileStorageService fileStorageService;
    private final DocumentRepository documentRepository;

    public PdfExtractionService(
            DmsProperties properties,
            FileStorageService fileStorageService,
            DocumentRepository documentRepository
    ) {
        this.properties = properties;
        this.fileStorageService = fileStorageService;
        this.documentRepository = documentRepository;
    }

    public ExtractionResponse extract(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Please select a non-empty PDF file to upload.");
        }
        if (file.getSize() > properties.getMaxPdfSizeBytes()) {
            throw new BadRequestException("PDF file exceeds the maximum allowed size of 25 MB.");
        }

        String originalName = sanitizeFileName(file.getOriginalFilename());
        if (!originalName.toLowerCase(Locale.ROOT).endsWith(".pdf")) {
            throw new BadRequestException("Only .pdf files are supported.");
        }

        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException ex) {
            throw new BadRequestException("Could not read the uploaded PDF file.", ex);
        }

        if (!hasPdfHeader(bytes)) {
            throw new BadRequestException("The uploaded file is not a valid PDF document.");
        }

        String sha256 = computeSha256(bytes);
        Long duplicateId = documentRepository
                .findFirstBySha256HashOrderByCreatedAtDesc(sha256)
                .map(DocumentEntity::getId)
                .orElse(null);

        try (PDDocument pdf = Loader.loadPDF(bytes)) {
            if (pdf.isEncrypted()) {
                throw new BadRequestException("Password-protected PDF files cannot be read automatically. Please upload an unlocked PDF.");
            }

            int pageCount = pdf.getNumberOfPages();
            PDDocumentInformation info = pdf.getDocumentInformation();

            PDFTextStripper stripper = new PDFTextStripper();
            stripper.setSortByPosition(true);

            List<String> pageTexts = new ArrayList<>(pageCount);
            StringBuilder rawTextBuilder = new StringBuilder();

            for (int page = 1; page <= pageCount; page++) {
                stripper.setStartPage(page);
                stripper.setEndPage(page);
                String text = stripper.getText(pdf);
                pageTexts.add(text == null ? "" : text);
                if (pageCount > 1) {
                    rawTextBuilder.append("--- Page ").append(page).append(" ---\n");
                }
                rawTextBuilder.append(text == null ? "" : text.trim());
                if (page < pageCount) {
                    rawTextBuilder.append("\n\n");
                }
            }

            PdfTextParser.ParsedDocumentData parsed = PdfTextParser.parse(pageTexts);
            List<ExtractedFieldDto> fields = parsed.fields().stream()
                    .map(f -> new ExtractedFieldDto(f.key(), f.value(), f.pageNumber(), false))
                    .toList();

            String tempFileId = fileStorageService.saveTempPdf(bytes);

            return new ExtractionResponse(
                    tempFileId,
                    originalName,
                    bytes.length,
                    sha256,
                    pageCount,
                    parsed.documentType(),
                    parsed.referenceNumber(),
                    parsed.documentDate(),
                    parsed.senderName(),
                    parsed.recipientName(),
                    parsed.totalAmount(),
                    parsed.email(),
                    parsed.phone(),
                    clean(info != null ? info.getTitle() : null, 500),
                    clean(info != null ? info.getAuthor() : null, 255),
                    clean(info != null ? info.getSubject() : null, 500),
                    clean(info != null ? info.getKeywords() : null, 500),
                    rawTextBuilder.toString().trim(),
                    fields,
                    duplicateId
            );
        } catch (BadRequestException ex) {
            throw ex;
        } catch (IOException ex) {
            throw new BadRequestException("Failed to parse PDF content. The file may be corrupted.", ex);
        }
    }

    private boolean hasPdfHeader(byte[] bytes) {
        if (bytes.length < PDF_MAGIC.length) {
            return false;
        }
        for (int i = 0; i < PDF_MAGIC.length; i++) {
            if (bytes[i] != PDF_MAGIC[i]) {
                return false;
            }
        }
        return true;
    }

    private String sanitizeFileName(String rawName) {
        if (rawName == null || rawName.isBlank()) {
            return "document.pdf";
        }
        String base = Paths.get(rawName).getFileName().toString().trim();
        base = base.replaceAll("[\\r\\n]", "");
        return base.length() > 255 ? base.substring(base.length() - 255) : base;
    }

    private String computeSha256(byte[] bytes) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(digest.digest(bytes));
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 algorithm is not available.", ex);
        }
    }

    private String clean(String value, int maxLen) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        if (trimmed.isEmpty()) {
            return null;
        }
        return trimmed.length() > maxLen ? trimmed.substring(0, maxLen) : trimmed;
    }
}
