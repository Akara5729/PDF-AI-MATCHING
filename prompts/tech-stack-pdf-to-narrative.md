# 🔧 Technology Stack: PDF Input → Narrative Output

Dokumentasi lengkap teknologi yang digunakan untuk membaca file PDF dan menghasilkan narasi sesuai prompt yang ditentukan.

---

## 🎯 Flow Lengkap: PDF → Narasi

```mermaid
flowchart LR
    A[📄 Upload PDF] --> B[pdfjs-dist]
    B --> C[Extract Fields]
    C --> D[Field Data JSON]
    D --> E[Prompt Template]
    E --> F[Cloudflare AI API]
    F --> G[✨ Narasi Story]
    
    style A fill:#e3f2fd
    style G fill:#c8e6c9
    style F fill:#fff9c4
```

---

## 📚 Technology Stack by Layer

### **Layer 1: PDF Reading & Parsing**

#### **1.1 pdfjs-dist (Mozilla PDF.js)**
```json
{
  "library": "pdfjs-dist",
  "version": "^5.4.530",
  "purpose": "Parse PDF dan extract form fields"
}
```

**Fungsi:**
- ✅ Membaca structure PDF file
- ✅ Mengekstrak AcroForm fields (fillable fields)
- ✅ Mendapatkan field names, values, types
- ✅ Membaca annotations (checkboxes, text fields, dropdowns)

**Code Example:**
```typescript
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';

// Load PDF
const pdf = await pdfjsLib.getDocument({
  data: new Uint8Array(pdfBuffer),
  useSystemFonts: true
}).promise;

// Extract fields dari setiap page
for (let i = 1; i <= pdf.numPages; i++) {
  const page = await pdf.getPage(i);
  const annotations = await page.getAnnotations();
  
  // Tiap annotation adalah field (text, checkbox, dll)
  for (const ann of annotations) {
    if (ann.fieldType) {
      fields.push({
        name: ann.alternativeText || ann.fieldName,
        value: ann.fieldValue || '',
        type: ann.fieldType // 'Tx', 'Btn', 'Ch'
      });
    }
  }
}
```

**Output:**
```json
[
  { "name": "Buyer Name", "value": "John Smith", "type": "Tx" },
  { "name": "Contract Date", "value": "02/04/2026", "type": "Tx" },
  { "name": "Commission", "value": "3%", "type": "Tx" }
]
```

---

#### **1.2 pdf-to-png-converter (Fallback untuk Scanned PDF)**
```json
{
  "library": "pdf-to-png-converter",
  "version": "^3.11.0",
  "purpose": "Convert PDF ke gambar untuk OCR"
}
```

**Kapan Dipakai:**
- Jika PDF tidak punya fillable fields (scanned document)
- Jika text extraction kosong (<50 characters)

**Code Example:**
```typescript
import { pdfToPng } from 'pdf-to-png-converter';

// Convert PDF to PNG images
const pngPages = await pdfToPng(Buffer.from(pdfBuffer), {
  outputType: 'buffer',
  strictPagesToProcess: false,
  verbosityLevel: 0
});

// pngPages[0].content = Buffer image untuk page 1
```

---

#### **1.3 Tesseract.js (OCR Engine)**
```json
{
  "library": "tesseract.js",
  "version": "^7.0.0",
  "purpose": "OCR untuk extract text dari gambar PDF"
}
```

**Fungsi:**
- ✅ Membaca text dari scanned/image PDF
- ✅ Mengenali karakter dari gambar
- ✅ Support berbagai bahasa (default: English)

**Code Example:**
```typescript
import Tesseract from 'tesseract.js';

// Perform OCR on image buffer
const result = await Tesseract.recognize(
  imageBuffer,
  'eng', // Language
  {
    logger: (m) => {
      console.log(`OCR progress: ${m.progress * 100}%`);
    }
  }
);

const extractedText = result.data.text;
```

---

### **Layer 2: Data Processing & Validation**

#### **2.1 TypeScript**
```json
{
  "language": "TypeScript",
  "version": "^5.x",
  "purpose": "Type-safe data processing"
}
```

**Fungsi:**
- ✅ Type definitions untuk field structure
- ✅ Data validation
- ✅ Business logic

**Interfaces:**
```typescript
interface ExtractedField {
  name: string;    // "Buyer Name"
  value: string;   // "John Smith"
}

interface CheckboxField {
  name: string;      // "Check Box 18"
  label: string;     // "Any property in Michigan"
  expected: boolean; // true/false
}
```

---

#### **2.2 Regular Expressions (Regex)**
**Purpose:** Parse field names dari static text PDF

**Code Example:**
```typescript
// Pattern untuk detect field labels
const labelPattern = /[•\*]?\s*([A-Za-z][A-Za-z0-9\s\/\(\)\-']{2,50}?):\s*(?:_+|\s|$)/g;

// Extract dari text
const fieldNames = [];
let match;
while ((match = labelPattern.exec(text)) !== null) {
  fieldNames.push(match[1].trim());
}

// Output: ["Buyer Name", "Contract Date", "Email Address", ...]
```

---

### **Layer 3: Prompt Engineering**

#### **3.1 Markdown Template Files (.md)**
```
prompts/
├── article-generation-prompt.md
└── sample-data-generation-prompt.md
```

**Fungsi:**
- ✅ Menyimpan prompt template yang reusable
- ✅ Pisahkan prompt dari code logic
- ✅ Mudah di-update tanpa ubah code

**Template Structure:**
```markdown
## System Message
You are a professional scenario writer...

## User Prompt Template
TODAY'S DATE: {{TODAY_DATE}}
Generate a story using these fields:
{{FIELDS_LIST}}
```

---

#### **3.2 Prompt Loader Utility**
**File:** `prompts/prompt-loader.ts`

**Fungsi:**
- ✅ Load prompt dari .md files
- ✅ Replace variables ({{FIELDS_LIST}}, {{TODAY_DATE}})
- ✅ Return system message + user prompt

**Code Example:**
```typescript
import { loadArticleGenerationPrompt } from './prompts/prompt-loader';

// Load prompt dan inject data
const prompt = loadArticleGenerationPrompt([
  { name: "Buyer Name", value: "John Smith" },
  { name: "Contract Date", value: "02/04/2026" }
]);

// Result:
// {
//   systemMessage: "You are a professional scenario writer...",
//   userPromptTemplate: "TODAY'S DATE: February 4, 2026\n..."
// }
```

---

### **Layer 4: AI Processing**

#### **4.1 Cloudflare Workers AI**
```json
{
  "provider": "Cloudflare Workers AI",
  "model": "@cf/meta/llama-3.1-70b-instruct",
  "max_tokens": 2048,
  "endpoint": "https://api.cloudflare.com/client/v4/accounts/{accountId}/ai/run/"
}
```

**Fungsi:**
- ✅ Generate narasi story dari field data
- ✅ Generate sample data untuk blank forms
- ✅ Follow prompt instructions

**API Call:**
```typescript
const response = await fetch(
  `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/@cf/meta/llama-3.1-70b-instruct`,
  {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      messages: [
        { role: 'system', content: prompt.systemMessage },
        { role: 'user', content: prompt.userPromptTemplate }
      ],
      max_tokens: 2048
    })
  }
);

const result = await response.json();
const narrative = result.result?.response;
```

**Input ke AI:**
```
System: You are a professional scenario writer...

User: TODAY'S DATE: February 4, 2026 (Tuesday)

Generate a story using these fields:
Buyer Name: John Smith
Contract Date: February 4, 2026
Email: john@example.com
Commission: 3%

RULES:
1. Write a detailed, flowing story (3-5 paragraphs)
2. Focus on PEOPLE and SITUATION
3. NO bullet points, NO headings, NO lists
...
```

**Output dari AI:**
```
John Smith had been searching for his dream home in Ann Arbor, Michigan 
for the past two months. After viewing dozens of properties, he finally 
connected with Sarah Johnson, a buyer's agent at Great Lakes Realty...

On February 4, 2026, John decided to formalize his working relationship 
with Sarah by signing a buyer's agency agreement. John can be reached 
at john@example.com...

The agreement will remain active for six months. Under the terms, Sarah 
will earn a commission of 3% of the purchase price, which will be paid 
by the seller at closing.
```

---

### **Layer 5: Backend Framework**

#### **5.1 Elysia.js**
```json
{
  "framework": "Elysia.js",
  "version": "^1.4.19",
  "runtime": "Bun",
  "port": 3737
}
```

**Fungsi:**
- ✅ Handle HTTP requests (upload, API endpoints)
- ✅ Route management
- ✅ Middleware (CORS, static files)
- ✅ Type-safe endpoints

**Endpoints:**
```typescript
app.post('/api/upload', async ({ body }) => {
  // 1. Receive PDF file
  const file = body.pdf;
  
  // 2. Extract fields using pdfjs-dist
  const fields = await extractAcroFormFields(await file.arrayBuffer());
  
  // 3. Load prompt template
  const prompt = loadArticleGenerationPrompt(fields);
  
  // 4. Call Cloudflare AI
  const narrative = await generateArticle(fields, cloudflareConfig);
  
  // 5. Return result
  return { fields, narrative, scenarioId: '...' };
});
```

---

#### **5.2 Additional Backend Libraries**

```typescript
// CORS Support
import { cors } from '@elysiajs/cors';
app.use(cors());

// Static File Serving
import { staticPlugin } from '@elysiajs/static';
app.use(staticPlugin({
  assets: './uploads',
  prefix: '/uploads'
}));

// Environment Variables
import dotenv from 'dotenv';
dotenv.config();
```

---

### **Layer 6: Frontend (User Interface)**

#### **6.1 Svelte**
```json
{
  "framework": "Svelte",
  "version": "^4.x",
  "purpose": "Reactive UI components"
}
```

**Components:**
```
frontend/src/components/
├── Upload.svelte    → Upload PDF UI
├── Results.svelte   → Display narrative
└── Match.svelte     → User input form
```

**Example Component:**
```svelte
<script>
  let pdfFile;
  let narrative = '';
  
  async function handleUpload() {
    const formData = new FormData();
    formData.append('pdf', pdfFile);
    
    const response = await fetch('http://localhost:3737/api/upload', {
      method: 'POST',
      body: formData
    });
    
    const data = await response.json();
    narrative = data.article;
  }
</script>

<input type="file" bind:files={pdfFile} accept=".pdf">
<button on:click={handleUpload}>Upload & Generate</button>

{#if narrative}
  <div class="narrative">{narrative}</div>
{/if}
```

---

#### **6.2 Vite (Build Tool)**
```json
{
  "tool": "Vite",
  "version": "^5.x",
  "purpose": "Fast dev server & build"
}
```

**Features:**
- ✅ Hot Module Reload (HMR)
- ✅ Fast build (<1s)
- ✅ ES modules native
- ✅ TypeScript support

---

#### **6.3 TailwindCSS (Styling)**
```json
{
  "library": "TailwindCSS",
  "version": "^3.x",
  "purpose": "Utility-first CSS styling"
}
```

---

## 🔄 Complete Technology Flow

```mermaid
sequenceDiagram
    participant User
    participant Svelte Frontend
    participant Elysia Backend
    participant pdfjs-dist
    participant PromptLoader
    participant CloudflareAI

    User->>Svelte Frontend: 1. Upload PDF file
    Svelte Frontend->>Elysia Backend: 2. POST /api/upload (FormData)
    Elysia Backend->>pdfjs-dist: 3. extractAcroFormFields(buffer)
    pdfjs-dist-->>Elysia Backend: 4. Return fields array
    Elysia Backend->>PromptLoader: 5. loadArticleGenerationPrompt(fields)
    PromptLoader-->>Elysia Backend: 6. Return prompt with data injected
    Elysia Backend->>CloudflareAI: 7. POST /ai/run (messages)
    CloudflareAI-->>Elysia Backend: 8. Return AI-generated narrative
    Elysia Backend-->>Svelte Frontend: 9. JSON response {fields, article}
    Svelte Frontend-->>User: 10. Display narrative story
```

---

## 📦 Complete Dependency List

### **Backend Dependencies (package.json)**
```json
{
  "dependencies": {
    "elysia": "^1.4.19",              // Web framework
    "@elysiajs/cors": "^1.4.1",       // CORS middleware
    "@elysiajs/static": "^1.4.7",     // Static file serving
    "dotenv": "^17.2.3",              // Environment variables
    "pdfjs-dist": "^5.4.530",         // PDF parsing ⭐
    "pdf-to-png-converter": "^3.11.0", // PDF to image
    "tesseract.js": "^7.0.0"          // OCR engine
  }
}
```

### **Frontend Dependencies**
```json
{
  "dependencies": {
    "svelte": "^4.x",        // UI framework
    "vite": "^5.x",          // Build tool
    "tailwindcss": "^3.x"    // CSS framework
  }
}
```

---

## 🎓 Technology Summary

### **PDF Processing Pipeline:**
```
PDF File → pdfjs-dist → Extract Fields → JSON Data
                ↓
        (if scanned PDF)
                ↓
    pdf-to-png → Tesseract OCR → Text Data
```

### **AI Generation Pipeline:**
```
Field Data → Prompt Template → Variable Replacement → Cloudflare AI → Narrative
```

### **Full Stack:**
```
[Frontend]  Svelte + Vite + TailwindCSS
     ↕
[Backend]   Elysia.js (Bun runtime)
     ↕
[PDF Layer] pdfjs-dist + Tesseract.js
     ↕
[AI Layer]  Cloudflare Workers AI (Llama 3.1 70B)
```

---

## ⚡ Why This Stack?

| Technology | Alternative | Why Chosen |
|------------|-------------|------------|
| **pdfjs-dist** | PyPDF2, pdf-lib | ✅ Most mature PDF.js library, browser & Node compatible |
| **Tesseract.js** | Google Vision API | ✅ Free, offline-capable, no API costs |
| **Elysia.js** | Express, Fastify | ✅ Type-safe, ultra fast on Bun runtime |
| **Svelte** | React, Vue | ✅ Smaller bundle, compiled (no virtual DOM) |
| **Cloudflare AI** | OpenAI, Claude | ✅ Free tier, fast, serverless |
| **Bun** | Node.js | ✅ 3x faster, built-in TypeScript support |

---

## 🔧 Installation Requirements

```bash
# 1. Install Bun runtime
curl -fsSL https://bun.sh/install | bash

# 2. Install dependencies
bun install

# 3. Setup environment variables
cp .env.example .env
# Edit .env with your Cloudflare credentials

# 4. Start development
bun run dev
```

---

Inilah complete technology stack dari PDF input sampai narrative output! 🚀
