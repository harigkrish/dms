package com.dms.service;

import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;

class PdfTextParserTest {

    @Test
    void parsesInvoiceFieldsAndKeyValuePairs() {
        String page1 = """
                TAX INVOICE
                Invoice Number: INV-2026-0042
                Invoice Date: 2026-12-30
                From: Acme Software Solutions Pvt Ltd
                Bill To: Sunrise Retail Corp
                Email: billing@acmesoftware.example
                Phone: +1 555-234-5678
                Payment Terms: Net 30
                Grand Total: $1,450.00
                """;

        PdfTextParser.ParsedDocumentData result = PdfTextParser.parse(List.of(page1));

        assertEquals("Invoice", result.documentType());
        assertEquals("INV-2026-0042", result.referenceNumber());
        assertEquals("2026-12-30", result.documentDate());
        assertEquals("Acme Software Solutions Pvt Ltd", result.senderName());
        assertEquals("Sunrise Retail Corp", result.recipientName());
        assertEquals("billing@acmesoftware.example", result.email());
        assertEquals("+1 555-234-5678", result.phone());
        assertEquals("$1,450.00", result.totalAmount());
        assertFalse(result.fields().isEmpty());
        assertNotNull(result.fields().stream()
                .filter(f -> f.key().equals("Payment Terms") && f.value().equals("Net 30"))
                .findFirst()
                .orElse(null));
    }
}
