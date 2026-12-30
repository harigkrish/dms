package com.dms.service;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Pure Java parser that turns extracted PDF text (per page) into structured
 * summary fields and key-value pairs ready for end-user verification.
 */
public final class PdfTextParser {

    private static final Pattern EMAIL_PATTERN =
            Pattern.compile("[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}");

    private static final Pattern PHONE_PATTERN =
            Pattern.compile("(?:\\+?\\d{1,3}[\\s.-]?)?(?:\\(\\d{2,4}\\)[\\s.-]?)?\\d{3,4}[\\s.-]?\\d{3,4}[\\s.-]?\\d{0,4}");

    private static final Pattern DATE_PATTERN =
            Pattern.compile("\\b(?:\\d{4}-\\d{2}-\\d{2}|\\d{1,2}[/-]\\d{1,2}[/-]\\d{2,4}|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\\s+\\d{1,2},?\\s+\\d{4})\\b", Pattern.CASE_INSENSITIVE);

    private static final Pattern AMOUNT_PATTERN =
            Pattern.compile("(?:USD|EUR|GBP|INR|Rs\\.?|\\$|€|£|₹)\\s*[0-9]{1,3}(?:,[0-9]{2,3})*(?:\\.[0-9]{2})?|(?:[0-9]{1,3}(?:,[0-9]{2,3})*(?:\\.[0-9]{2}))\\s*(?:USD|EUR|GBP|INR)", Pattern.CASE_INSENSITIVE);

    private static final Pattern KEY_VALUE_PATTERN =
            Pattern.compile("^([A-Za-z][A-Za-z0-9 /#&().,_-]{1,50})\\s*:\\s*(.+)$");

    private PdfTextParser() {
    }

    public record ParsedField(String key, String value, Integer pageNumber) {
    }

    public record ParsedDocumentData(
            String documentType,
            String referenceNumber,
            String documentDate,
            String senderName,
            String recipientName,
            String totalAmount,
            String email,
            String phone,
            List<ParsedField> fields
    ) {
    }

    public static ParsedDocumentData parse(List<String> pageTexts) {
        List<ParsedField> fields = new ArrayList<>();
        Map<String, String> normalizedLookup = new LinkedHashMap<>();
        StringBuilder fullTextBuilder = new StringBuilder();

        for (int i = 0; i < pageTexts.size(); i++) {
            int pageNum = i + 1;
            String pageText = pageTexts.get(i) == null ? "" : pageTexts.get(i);
            if (!fullTextBuilder.isEmpty()) {
                fullTextBuilder.append("\n");
            }
            fullTextBuilder.append(pageText);

            String[] lines = pageText.split("\\R");
            for (String rawLine : lines) {
                String line = rawLine.trim();
                if (line.isEmpty() || line.startsWith("http://") || line.startsWith("https://")) {
                    continue;
                }
                Matcher matcher = KEY_VALUE_PATTERN.matcher(line);
                if (matcher.matches()) {
                    String key = cleanText(matcher.group(1), 150);
                    String value = cleanText(matcher.group(2), 1000);
                    if (!key.isEmpty() && !value.isEmpty() && !isUrlKey(key)) {
                        fields.add(new ParsedField(key, value, pageNum));
                        normalizedLookup.putIfAbsent(normalizeKey(key), value);
                    }
                }
            }
        }

        String fullText = fullTextBuilder.toString();

        String documentType = detectDocumentType(fullText, normalizedLookup);
        String referenceNumber = firstMatch(normalizedLookup,
                "invoice no", "invoice number", "invoice #", "invoice id",
                "receipt no", "receipt number", "order no", "order number",
                "po number", "purchase order", "reference", "reference no",
                "reference number", "ref no", "ref", "document no", "doc no",
                "policy number", "account number", "bill no", "contract no"
        );
        String documentDate = firstMatch(normalizedLookup,
                "invoice date", "date", "issue date", "issued date",
                "bill date", "order date", "document date", "statement date",
                "created date", "effective date"
        );
        if (documentDate == null) {
            Matcher dateMatcher = DATE_PATTERN.matcher(fullText);
            if (dateMatcher.find()) {
                documentDate = dateMatcher.group().trim();
            }
        }

        String senderName = firstMatch(normalizedLookup,
                "from", "vendor", "vendor name", "supplier", "seller",
                "company", "company name", "billed by", "issued by", "sender"
        );
        String recipientName = firstMatch(normalizedLookup,
                "to", "bill to", "billed to", "customer", "customer name",
                "client", "client name", "recipient", "ship to", "prepared for"
        );

        String totalAmount = firstMatch(normalizedLookup,
                "grand total", "total amount", "amount due", "balance due",
                "total due", "net total", "invoice total", "total"
        );
        if (totalAmount == null) {
            totalAmount = findLastCurrencyAmount(fullText);
        }

        String email = firstMatch(normalizedLookup, "email", "e-mail", "contact email", "email address");
        if (email == null) {
            Matcher emailMatcher = EMAIL_PATTERN.matcher(fullText);
            if (emailMatcher.find()) {
                email = emailMatcher.group();
            }
        } else {
            Matcher emailMatcher = EMAIL_PATTERN.matcher(email);
            if (emailMatcher.find()) {
                email = emailMatcher.group();
            }
        }

        String phone = firstMatch(normalizedLookup, "phone", "tel", "telephone", "mobile", "contact", "phone number");
        if (phone == null) {
            phone = findPhoneNumber(fullText);
        }

        return new ParsedDocumentData(
                documentType,
                truncate(referenceNumber, 120),
                truncate(documentDate, 50),
                truncate(senderName, 255),
                truncate(recipientName, 255),
                truncate(totalAmount, 80),
                truncate(email, 255),
                truncate(phone, 80),
                fields
        );
    }

    private static String detectDocumentType(String fullText, Map<String, String> lookup) {
        String explicit = firstMatch(lookup, "document type", "doc type", "type");
        if (explicit != null) {
            return truncate(explicit, 100);
        }

        String lower = fullText.toLowerCase(Locale.ROOT);
        if (lower.contains("tax invoice") || lower.contains("invoice")) {
            return "Invoice";
        }
        if (lower.contains("purchase order")) {
            return "Purchase Order";
        }
        if (lower.contains("receipt")) {
            return "Receipt";
        }
        if (lower.contains("quotation") || lower.contains("quote")) {
            return "Quotation";
        }
        if (lower.contains("contract") || lower.contains("agreement")) {
            return "Contract";
        }
        if (lower.contains("resume") || lower.contains("curriculum vitae")) {
            return "Resume";
        }
        if (lower.contains("statement")) {
            return "Statement";
        }
        if (lower.contains("certificate")) {
            return "Certificate";
        }
        if (lower.contains("report")) {
            return "Report";
        }
        return "General Document";
    }

    private static String findLastCurrencyAmount(String text) {
        Matcher matcher = AMOUNT_PATTERN.matcher(text);
        String last = null;
        while (matcher.find()) {
            last = matcher.group().trim();
        }
        return last;
    }

    private static String findPhoneNumber(String text) {
        Matcher matcher = PHONE_PATTERN.matcher(text);
        while (matcher.find()) {
            String candidate = matcher.group().trim();
            String digits = candidate.replaceAll("\\D", "");
            if (digits.length() >= 8 && digits.length() <= 15) {
                return candidate;
            }
        }
        return null;
    }

    private static String firstMatch(Map<String, String> lookup, String... candidates) {
        for (String candidate : candidates) {
            String value = lookup.get(normalizeKey(candidate));
            if (value != null && !value.isBlank()) {
                return value.trim();
            }
        }
        // Partial match fallback for labels like "Invoice No." or "Vendor / Supplier"
        for (String candidate : candidates) {
            String target = normalizeKey(candidate);
            for (Map.Entry<String, String> entry : lookup.entrySet()) {
                if (entry.getKey().equals(target) || entry.getKey().startsWith(target + " ")) {
                    if (entry.getValue() != null && !entry.getValue().isBlank()) {
                        return entry.getValue().trim();
                    }
                }
            }
        }
        return null;
    }

    private static String normalizeKey(String key) {
        return key.toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9# ]", " ")
                .replaceAll("\\s+", " ")
                .trim();
    }

    private static boolean isUrlKey(String key) {
        String lower = key.toLowerCase(Locale.ROOT);
        return lower.equals("http") || lower.equals("https") || lower.equals("mailto");
    }

    private static String cleanText(String input, int maxLength) {
        String cleaned = input.replaceAll("\\s+", " ").trim();
        return cleaned.length() > maxLength ? cleaned.substring(0, maxLength).trim() : cleaned;
    }

    private static String truncate(String value, int maxLength) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        if (trimmed.isEmpty()) {
            return null;
        }
        return trimmed.length() > maxLength ? trimmed.substring(0, maxLength) : trimmed;
    }
}
