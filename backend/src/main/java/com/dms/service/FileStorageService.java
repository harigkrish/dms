package com.dms.service;

import com.dms.config.DmsProperties;
import com.dms.exception.BadRequestException;
import com.dms.exception.ResourceNotFoundException;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.UUID;

@Service
public class FileStorageService {

    private final Path tempDir;
    private final Path permanentDir;

    public FileStorageService(DmsProperties properties) {
        Path root = Paths.get(properties.getStorageDir()).toAbsolutePath().normalize();
        this.tempDir = root.resolve("temp").normalize();
        this.permanentDir = root.resolve("documents").normalize();
        try {
            Files.createDirectories(this.tempDir);
            Files.createDirectories(this.permanentDir);
        } catch (IOException ex) {
            throw new IllegalStateException("Could not initialize DMS file storage directories.", ex);
        }
    }

    public String saveTempPdf(byte[] pdfBytes) {
        String tempFileId = UUID.randomUUID() + ".pdf";
        Path target = resolveSafe(tempDir, tempFileId);
        try {
            Files.write(target, pdfBytes);
            return tempFileId;
        } catch (IOException ex) {
            throw new BadRequestException("Failed to store temporary PDF file for verification.", ex);
        }
    }

    public String commitTempPdf(String tempFileId) {
        if (tempFileId == null || tempFileId.isBlank()) {
            return UUID.randomUUID() + ".pdf";
        }
        validateFileId(tempFileId);
        Path source = resolveSafe(tempDir, tempFileId);
        if (!Files.exists(source)) {
            throw new BadRequestException("Temporary PDF upload has expired or was not found. Please upload the PDF again.");
        }
        String storedFileName = UUID.randomUUID() + ".pdf";
        Path destination = resolveSafe(permanentDir, storedFileName);
        try {
            Files.move(source, destination, StandardCopyOption.REPLACE_EXISTING);
            return storedFileName;
        } catch (IOException ex) {
            throw new IllegalStateException("Failed to persist verified PDF file.", ex);
        }
    }

    public void discardTempPdf(String tempFileId) {
        if (tempFileId == null || tempFileId.isBlank()) {
            return;
        }
        try {
            validateFileId(tempFileId);
            Files.deleteIfExists(resolveSafe(tempDir, tempFileId));
        } catch (IOException | BadRequestException ignored) {
            // Best-effort cleanup
        }
    }

    public Resource loadSavedPdf(String storedFileName) {
        validateFileId(storedFileName);
        Path file = resolveSafe(permanentDir, storedFileName);
        if (!Files.exists(file)) {
            throw new ResourceNotFoundException("Stored PDF file could not be found on disk.");
        }
        try {
            return new UrlResource(file.toUri());
        } catch (MalformedURLException ex) {
            throw new ResourceNotFoundException("Stored PDF file path is invalid.");
        }
    }

    public void deleteSavedPdf(String storedFileName) {
        if (storedFileName == null || storedFileName.isBlank()) {
            return;
        }
        try {
            validateFileId(storedFileName);
            Files.deleteIfExists(resolveSafe(permanentDir, storedFileName));
        } catch (IOException | BadRequestException ignored) {
            // Best-effort cleanup
        }
    }

    private void validateFileId(String fileId) {
        if (!fileId.matches("^[a-fA-F0-9-]{36}\\.pdf$")) {
            throw new BadRequestException("Invalid file reference identifier.");
        }
    }

    private Path resolveSafe(Path baseDir, String fileName) {
        Path resolved = baseDir.resolve(fileName).normalize();
        if (!resolved.startsWith(baseDir)) {
            throw new BadRequestException("Invalid file path.");
        }
        return resolved;
    }
}
