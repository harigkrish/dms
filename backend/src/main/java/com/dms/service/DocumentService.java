package com.dms.service;

import com.dms.dto.DocumentDetailDto;
import com.dms.dto.DocumentSummaryDto;
import com.dms.dto.ExtractedFieldDto;
import com.dms.dto.SaveDocumentRequest;
import com.dms.exception.ResourceNotFoundException;
import com.dms.model.DocumentEntity;
import com.dms.model.DocumentFieldEntity;
import com.dms.repository.DocumentRepository;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class DocumentService {

    private final DocumentRepository documentRepository;
    private final FileStorageService fileStorageService;

    public DocumentService(DocumentRepository documentRepository, FileStorageService fileStorageService) {
        this.documentRepository = documentRepository;
        this.fileStorageService = fileStorageService;
    }

    @Transactional
    public DocumentDetailDto save(SaveDocumentRequest request) {
        String storedFileName = fileStorageService.commitTempPdf(request.tempFileId());

        DocumentEntity entity = new DocumentEntity();
        entity.setFileName(request.fileName().trim());
        entity.setStoredFileName(storedFileName);
        entity.setFileSizeBytes(Math.max(0L, request.fileSizeBytes()));
        entity.setSha256Hash(blankToNull(request.sha256Hash()));
        entity.setPageCount(Math.max(0, request.pageCount()));
        applyEditableFields(entity, request);

        DocumentEntity saved = documentRepository.save(entity);
        return toDetailDto(saved);
    }

    @Transactional(readOnly = true)
    public List<DocumentSummaryDto> list(String query, String docType) {
        String safeQuery = query == null ? "" : query.trim();
        String safeDocType = docType == null ? "" : docType.trim();

        List<DocumentEntity> results = (safeQuery.isEmpty() && safeDocType.isEmpty())
                ? documentRepository.findAllByOrderByCreatedAtDesc()
                : documentRepository.searchDocuments(safeQuery, safeDocType);

        if (results.isEmpty()) {
            return List.of();
        }
        List<Long> ids = results.stream().map(DocumentEntity::getId).toList();
        Map<Long, Integer> fieldCounts = new HashMap<>();
        for (Object[] row : documentRepository.countFieldsByDocumentIds(ids)) {
            fieldCounts.put((Long) row[0], ((Number) row[1]).intValue());
        }

        return results.stream()
                .map(entity -> toSummaryDto(entity, fieldCounts.getOrDefault(entity.getId(), 0)))
                .toList();
    }

    @Transactional(readOnly = true)
    public DocumentDetailDto getById(Long id) {
        return toDetailDto(findEntity(id));
    }

    @Transactional
    public DocumentDetailDto update(Long id, SaveDocumentRequest request) {
        DocumentEntity entity = findEntity(id);
        applyEditableFields(entity, request);
        DocumentEntity saved = documentRepository.save(entity);
        return toDetailDto(saved);
    }

    @Transactional
    public void delete(Long id) {
        DocumentEntity entity = findEntity(id);
        String storedFileName = entity.getStoredFileName();
        documentRepository.delete(entity);
        fileStorageService.deleteSavedPdf(storedFileName);
    }

    @Transactional(readOnly = true)
    public StoredPdf loadPdf(Long id) {
        DocumentEntity entity = findEntity(id);
        Resource resource = fileStorageService.loadSavedPdf(entity.getStoredFileName());
        return new StoredPdf(entity.getFileName(), resource);
    }

    public record StoredPdf(String fileName, Resource resource) {
    }

    private DocumentEntity findEntity(Long id) {
        return documentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Document with ID " + id + " was not found."));
    }

    private void applyEditableFields(DocumentEntity entity, SaveDocumentRequest request) {
        entity.setDocumentType(blankToNull(request.documentType()));
        entity.setReferenceNumber(blankToNull(request.referenceNumber()));
        entity.setDocumentDate(blankToNull(request.documentDate()));
        entity.setSenderName(blankToNull(request.senderName()));
        entity.setRecipientName(blankToNull(request.recipientName()));
        entity.setTotalAmount(blankToNull(request.totalAmount()));
        entity.setEmail(blankToNull(request.email()));
        entity.setPhone(blankToNull(request.phone()));
        entity.setPdfTitle(blankToNull(request.pdfTitle()));
        entity.setPdfAuthor(blankToNull(request.pdfAuthor()));
        entity.setPdfSubject(blankToNull(request.pdfSubject()));
        entity.setPdfKeywords(blankToNull(request.pdfKeywords()));
        entity.setRawText(request.rawText());
        entity.setReviewerNotes(blankToNull(request.reviewerNotes()));
        entity.setVerifiedBy(blankToNull(request.verifiedBy()));
        entity.setStatus(request.status() == null || request.status().isBlank() ? "VERIFIED" : request.status().trim());

        List<DocumentFieldEntity> fieldEntities = request.fields() == null
                ? List.of()
                : request.fields().stream()
                .filter(f -> f != null && f.key() != null && !f.key().isBlank())
                .map(f -> new DocumentFieldEntity(
                        f.key().trim(),
                        f.value(),
                        f.pageNumber(),
                        f.edited()
                ))
                .toList();
        entity.replaceFields(fieldEntities);
    }

    private DocumentSummaryDto toSummaryDto(DocumentEntity entity, int fieldCount) {
        return new DocumentSummaryDto(
                entity.getId(),
                entity.getFileName(),
                entity.getFileSizeBytes(),
                entity.getPageCount(),
                entity.getDocumentType(),
                entity.getReferenceNumber(),
                entity.getDocumentDate(),
                entity.getSenderName(),
                entity.getTotalAmount(),
                entity.getVerifiedBy(),
                entity.getStatus(),
                fieldCount,
                entity.getCreatedAt(),
                entity.getUpdatedAt()
        );
    }

    private DocumentDetailDto toDetailDto(DocumentEntity entity) {
        List<ExtractedFieldDto> fields = entity.getFields().stream()
                .map(f -> new ExtractedFieldDto(
                        f.getFieldKey(),
                        f.getFieldValue(),
                        f.getPageNumber(),
                        Boolean.TRUE.equals(f.getEdited())
                ))
                .toList();

        return new DocumentDetailDto(
                entity.getId(),
                entity.getFileName(),
                entity.getFileSizeBytes(),
                entity.getSha256Hash(),
                entity.getPageCount(),
                entity.getDocumentType(),
                entity.getReferenceNumber(),
                entity.getDocumentDate(),
                entity.getSenderName(),
                entity.getRecipientName(),
                entity.getTotalAmount(),
                entity.getEmail(),
                entity.getPhone(),
                entity.getPdfTitle(),
                entity.getPdfAuthor(),
                entity.getPdfSubject(),
                entity.getPdfKeywords(),
                entity.getRawText(),
                entity.getReviewerNotes(),
                entity.getVerifiedBy(),
                entity.getStatus(),
                fields,
                entity.getCreatedAt(),
                entity.getUpdatedAt()
        );
    }

    private String blankToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
