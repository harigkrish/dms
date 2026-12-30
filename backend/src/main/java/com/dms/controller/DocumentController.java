package com.dms.controller;

import com.dms.dto.DocumentDetailDto;
import com.dms.dto.DocumentSummaryDto;
import com.dms.dto.ExtractionResponse;
import com.dms.dto.SaveDocumentRequest;
import com.dms.service.DocumentService;
import com.dms.service.FileStorageService;
import com.dms.service.PdfExtractionService;
import jakarta.validation.Valid;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class DocumentController {

    private final PdfExtractionService extractionService;
    private final DocumentService documentService;
    private final FileStorageService fileStorageService;

    public DocumentController(
            PdfExtractionService extractionService,
            DocumentService documentService,
            FileStorageService fileStorageService
    ) {
        this.extractionService = extractionService;
        this.documentService = documentService;
        this.fileStorageService = fileStorageService;
    }

    @GetMapping("/health")
    public Map<String, Object> health() {
        return Map.of("status", "UP", "service", "dms-backend");
    }

    @PostMapping(value = "/documents/extract", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ExtractionResponse extractPdf(@RequestParam("file") MultipartFile file) {
        return extractionService.extract(file);
    }

    @DeleteMapping("/documents/temp/{tempFileId}")
    public ResponseEntity<Void> discardTemp(@PathVariable String tempFileId) {
        fileStorageService.discardTempPdf(tempFileId);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/documents")
    public ResponseEntity<DocumentDetailDto> saveDocument(@Valid @RequestBody SaveDocumentRequest request) {
        DocumentDetailDto saved = documentService.save(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @GetMapping("/documents")
    public List<DocumentSummaryDto> listDocuments(
            @RequestParam(value = "q", required = false) String query,
            @RequestParam(value = "docType", required = false) String docType
    ) {
        return documentService.list(query, docType);
    }

    @GetMapping("/documents/{id}")
    public DocumentDetailDto getDocument(@PathVariable Long id) {
        return documentService.getById(id);
    }

    @PutMapping("/documents/{id}")
    public DocumentDetailDto updateDocument(
            @PathVariable Long id,
            @Valid @RequestBody SaveDocumentRequest request
    ) {
        return documentService.update(id, request);
    }

    @DeleteMapping("/documents/{id}")
    public ResponseEntity<Void> deleteDocument(@PathVariable Long id) {
        documentService.delete(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/documents/{id}/file")
    public ResponseEntity<Resource> viewPdf(@PathVariable Long id) {
        DocumentService.StoredPdf stored = documentService.loadPdf(id);
        ContentDisposition disposition = ContentDisposition.inline()
                .filename(stored.fileName(), StandardCharsets.UTF_8)
                .build();

        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION, disposition.toString())
                .body(stored.resource());
    }
}
