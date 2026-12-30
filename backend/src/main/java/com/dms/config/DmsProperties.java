package com.dms.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.List;

@ConfigurationProperties(prefix = "dms")
public class DmsProperties {

    private String storageDir = "./storage";
    private List<String> corsOrigins = List.of("http://localhost:5173");
    private long maxPdfSizeBytes = 26_214_400L; // 25 MB

    public String getStorageDir() {
        return storageDir;
    }

    public void setStorageDir(String storageDir) {
        this.storageDir = storageDir;
    }

    public List<String> getCorsOrigins() {
        return corsOrigins;
    }

    public void setCorsOrigins(List<String> corsOrigins) {
        this.corsOrigins = corsOrigins;
    }

    public long getMaxPdfSizeBytes() {
        return maxPdfSizeBytes;
    }

    public void setMaxPdfSizeBytes(long maxPdfSizeBytes) {
        this.maxPdfSizeBytes = maxPdfSizeBytes;
    }
}
