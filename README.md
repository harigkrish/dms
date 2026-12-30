# DMS — Document Management System

A full-stack **Document Management System** that lets users upload a PDF, view the PDF side-by-side with its automatically extracted data on the **right-hand side**, review and edit any field, confirm verification, and save the verified data into **PostgreSQL**.

## Tech Stack

- **Backend:** Java 21+ / Spring Boot 3.5, Spring Data JPA, Apache PDFBox 3.0.4, Maven
- **Frontend:** React 18, TypeScript, Vite 6 (split-pane verification UI)
- **Database:** PostgreSQL 16

## Project Structure

```text
dms/
├── backend/                     # Java Spring Boot REST API
│   ├── pom.xml
│   └── src/main/
│       ├── java/com/dms/
│       │   ├── config/          # CORS and DMS properties
│       │   ├── controller/      # REST endpoints (/api/documents/...)
│       │   ├── dto/             # Request/response records
│       │   ├── exception/       # Global error handling
│       │   ├── model/           # JPA entities (documents, document_fields)
│       │   ├── repository/      # Spring Data JPA repository + search queries
│       │   └── service/         # PDFBox extraction, text parser, storage, CRUD
│       └── resources/
│           └── application.properties
├── frontend/                    # React + TypeScript + Vite web app
│   ├── src/
│   │   ├── components/
│   │   │   ├── PdfUploadPane.tsx       # Left side: PDF upload & live preview
│   │   │   ├── ExtractedDataPane.tsx   # Right side: verify, edit & save panel
│   │   │   └── SavedRecordsView.tsx    # Searchable PostgreSQL records table
│   │   ├── api.ts
│   │   ├── App.tsx
│   │   ├── styles.css
│   │   └── types.ts
│   └── vite.config.ts
├── database/
│   └── schema.sql               # PostgreSQL tables, indexes & trigger
├── samples/
│   └── sample-invoice.pdf       # Ready-to-test sample PDF
├── docker-compose.yml           # One-command PostgreSQL 16 startup
└── .env.example
```

## Features

- **Side-by-Side Verification:** Upload a PDF (drag-and-drop or browse) to preview it on the left while extracted data renders on the right.
- **Smart PDF Extraction (Apache PDFBox):** Reads metadata (title, author, subject, keywords), page count, SHA-256 hash (for duplicate detection), full text, and `Key: Value` pairs automatically—plus detects document type, reference/invoice number, date, sender, recipient, total amount, email, and phone.
- **Human-in-the-Loop Editing:** Edit any summary field, add/edit/remove custom key-value pairs (tracked with an `Edited` badge), search inside the raw PDF text, and add reviewer notes.
- **Explicit Save Confirmation:** The **Save to Database** button stays disabled until the user checks the verification box confirming all extracted information has been reviewed.
- **PostgreSQL Persistence & Records View:** Search saved records, filter by document type, re-open any saved record side-by-side with its stored PDF, edit & update, or delete.

## Prerequisites

- **Java 21+** (works with JDK 21 and JDK 25)
- **Maven 3.9+** (`mvn`)
- **Node.js 18+** & **npm**
- **PostgreSQL 16+** (or Docker to start PostgreSQL automatically)

## Quick Start

### 1. Start PostgreSQL

Using Docker:
```bash
docker compose up -d
```

Or using a local PostgreSQL installation:
```bash
createdb dms_db
psql -U postgres -d dms_db -f database/schema.sql
```

*(Default connection settings: `localhost:5432`, database `dms_db`, user `postgres`, password `postgres`. Override via `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`.)*

### 2. Run the Java Backend

```bash
cd backend
mvn spring-boot:run
```

The API starts at `http://localhost:8080`. Health check: `http://localhost:8080/api/health`.

### 3. Run the React Frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser. Vite proxies `/api/*` requests directly to `http://localhost:8080`.

### 4. Try It Out

Upload `samples/sample-invoice.pdf` on the left side, review the extracted invoice fields on the right side, check the verification box, and click **Save to Database**. Then switch to **Saved Records** to search, re-open, edit, or delete it.

## REST API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/health` | Backend health check |
| `POST` | `/api/documents/extract` | Upload a PDF (`multipart/form-data`, field `file`) and return extracted data without saving to DB |
| `DELETE` | `/api/documents/temp/{tempFileId}` | Discard a temporary uploaded PDF |
| `POST` | `/api/documents` | Save user-verified document data and key-value fields into PostgreSQL |
| `GET` | `/api/documents?q=&docType=` | List and search saved documents |
| `GET` | `/api/documents/{id}` | Fetch full details and fields for a saved document |
| `GET` | `/api/documents/{id}/file` | Stream the saved PDF inline for preview |
| `PUT` | `/api/documents/{id}` | Update a saved document's verified data |
| `DELETE` | `/api/documents/{id}` | Delete a saved document and its stored PDF |
