-- ============================================================
-- DMS (Document Management System) - PostgreSQL Schema
-- ============================================================
-- Run this script once against your PostgreSQL database if you
-- prefer manual schema creation instead of JPA auto-ddl.
--
-- Example:
--   createdb dms_db
--   psql -U postgres -d dms_db -f database/schema.sql
-- ============================================================

CREATE TABLE IF NOT EXISTS documents (
    id                BIGSERIAL PRIMARY KEY,
    file_name         VARCHAR(255) NOT NULL,
    stored_file_name  VARCHAR(255) NOT NULL UNIQUE,
    file_size_bytes   BIGINT NOT NULL CHECK (file_size_bytes >= 0),
    sha256_hash       VARCHAR(64),
    page_count        INTEGER NOT NULL DEFAULT 0 CHECK (page_count >= 0),

    -- Core auto-extracted & user-verified fields
    document_type     VARCHAR(100),
    reference_number  VARCHAR(120),
    document_date     VARCHAR(50),
    sender_name       VARCHAR(255),
    recipient_name    VARCHAR(255),
    total_amount      VARCHAR(80),
    email             VARCHAR(255),
    phone             VARCHAR(80),

    -- PDF metadata
    pdf_title         VARCHAR(500),
    pdf_author        VARCHAR(255),
    pdf_subject       VARCHAR(500),
    pdf_keywords      VARCHAR(500),

    -- Full extracted content & review information
    raw_text          TEXT,
    reviewer_notes    TEXT,
    verified_by       VARCHAR(150),
    status            VARCHAR(40) NOT NULL DEFAULT 'VERIFIED',

    created_at        TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS document_fields (
    id           BIGSERIAL PRIMARY KEY,
    document_id  BIGINT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    field_key    VARCHAR(150) NOT NULL,
    field_value  TEXT,
    page_number  INTEGER,
    sort_order   INTEGER NOT NULL DEFAULT 0,
    is_edited    BOOLEAN NOT NULL DEFAULT FALSE
);

-- Indexes for fast searching and duplicate detection
CREATE INDEX IF NOT EXISTS idx_documents_sha256 ON documents(sha256_hash);
CREATE INDEX IF NOT EXISTS idx_documents_type ON documents(document_type);
CREATE INDEX IF NOT EXISTS idx_documents_reference ON documents(reference_number);
CREATE INDEX IF NOT EXISTS idx_documents_created_at ON documents(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_document_fields_doc_id ON document_fields(document_id);
CREATE INDEX IF NOT EXISTS idx_document_fields_key ON document_fields(field_key);

-- Optional trigger to keep updated_at current on direct SQL updates
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_documents_updated_at ON documents;
CREATE TRIGGER trg_documents_updated_at
    BEFORE UPDATE ON documents
    FOR EACH ROW
    EXECUTE FUNCTION set_updated_at();
