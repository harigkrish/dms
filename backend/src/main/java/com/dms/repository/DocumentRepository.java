package com.dms.repository;

import com.dms.model.DocumentEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface DocumentRepository extends JpaRepository<DocumentEntity, Long> {

    Optional<DocumentEntity> findFirstBySha256HashOrderByCreatedAtDesc(String sha256Hash);

    List<DocumentEntity> findAllByOrderByCreatedAtDesc();

    @Query("""
            SELECT d FROM DocumentEntity d
            WHERE (
                :query = ''
                OR LOWER(d.fileName) LIKE LOWER(CONCAT('%', :query, '%'))
                OR LOWER(COALESCE(d.referenceNumber, '')) LIKE LOWER(CONCAT('%', :query, '%'))
                OR LOWER(COALESCE(d.senderName, '')) LIKE LOWER(CONCAT('%', :query, '%'))
                OR LOWER(COALESCE(d.recipientName, '')) LIKE LOWER(CONCAT('%', :query, '%'))
                OR LOWER(COALESCE(d.email, '')) LIKE LOWER(CONCAT('%', :query, '%'))
                OR LOWER(COALESCE(d.documentType, '')) LIKE LOWER(CONCAT('%', :query, '%'))
                OR LOWER(COALESCE(d.pdfTitle, '')) LIKE LOWER(CONCAT('%', :query, '%'))
                OR LOWER(COALESCE(d.rawText, '')) LIKE LOWER(CONCAT('%', :query, '%'))
            )
            AND (:docType = '' OR LOWER(COALESCE(d.documentType, '')) = LOWER(:docType))
            ORDER BY d.createdAt DESC
            """)
    List<DocumentEntity> searchDocuments(@Param("query") String query, @Param("docType") String docType);
    @Query("""
            SELECT f.document.id, COUNT(f)
            FROM DocumentFieldEntity f
            WHERE f.document.id IN :docIds
            GROUP BY f.document.id
            """)
    List<Object[]> countFieldsByDocumentIds(@Param("docIds") List<Long> docIds);
}
