# 📄 How to Extract Fields from PDF Files

This document explains the complete process of extracting form fields from PDF documents using JavaScript/TypeScript. This guide can be given to AI assistants to understand the PDF field extraction workflow.

---

## 🎯 Overview

**Goal:** Extract fillable form fields (AcroForm fields) and their values from PDF documents, including text fields, checkboxes, radio buttons, and dropdown menus.

**Use Case:** Converting blank or filled PDF forms into structured JSON data for AI processing, form validation, or data analysis.

---

## 🛠️ Technology Stack

### Required Libraries

```json
{
  "pdfjs-dist": "^4.x.x",        // PDF parsing and field extraction
  "pdf-to-png-converter": "^3.x", // Convert PDF to images (for OCR fallback)
  "tesseract.js": "^5.x"          // OCR for scanned/image-based PDFs
}
```

### Installation
```bash
npm install pdfjs-dist pdf-to-png-converter tesseract.js
# or
bun add pdfjs-dist pdf-to-png-converter tesseract.js
```

---

## 📋 Types of PDF Fields

### 1. **AcroForm Fields** (Fillable Forms)
PDF files can contain interactive form fields:

| Field Type | Code | Description | Example Value |
|------------|------|-------------|---------------|
| Text Field | `Tx` | Single/multi-line text input | "John Smith", "123 Main St" |
| Button/Checkbox | `Btn` | Checkbox or radio button | `true`/`false`, "Yes"/"Off" |
| Choice Field | `Ch` | Dropdown or list box | "Option 1", "Michigan" |

### 2. **Annotations** (Added by PDF Editors)
Non-form annotations added by users:

- **FreeText**: Text boxes added by Adobe/Foxit
- **Stamp**: Custom stamps with text
- **Comments**: Pop-up notes and comments

### 3. **Text Content** (Static Text)
Text embedded in the PDF (not fillable):
- Form labels (e.g., "Buyer Name:", "Date:")
- Instructions and legal text
- Pre-filled values

---

## 🔍 Extraction Methods

### Method 1: Extract AcroForm Fields (For Fillable PDFs)

This extracts **filled or empty** form fields from interactive PDFs.

```typescript
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';

interface ExtractedField {
  name: string;    // Field label or name
  value: string;   // Field value (empty string if blank)
}

async function extractAcroFormFields(buffer: ArrayBuffer): Promise<ExtractedField[]> {
  // Load PDF document
  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(buffer),
    useSystemFonts: true,
  });

  const pdf = await loadingTask.promise;
  const fields: ExtractedField[] = [];

  // Loop through all pages
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const annotations = await page.getAnnotations();

    for (const ann of annotations) {
      // Check if it's a form field
      if (ann.fieldType && ann.fieldName) {
        let value = '';

        // Extract value based on field type
        if (ann.fieldType === 'Tx') {
          // Text field
          value = ann.fieldValue || '';
        } else if (ann.fieldType === 'Btn') {
          // Button/Checkbox/Radio
          // 'Off' means unchecked, anything else means checked
          value = ann.fieldValue === 'Off' ? '' : ann.fieldValue || '';
        } else if (ann.fieldType === 'Ch') {
          // Choice (dropdown/listbox)
          value = ann.fieldValue || '';
        }

        // Get friendly field name
        // Use alternativeText (tooltip/label) if available
        let friendlyName = ann.alternativeText || ann.fieldName;

        // Clean up technical field names
        // Example: "P1_BuyerName_FLD" -> "Buyer Name"
        if (friendlyName.startsWith('P') || friendlyName.includes('_FLD')) {
          friendlyName = ann.fieldName
            .replace(/^P\d+[-_]/, '')           // Remove page prefix
            .replace(/_FLD\[\d+\]$/, '')        // Remove field suffix
            .replace(/_CB\[\d+\]$/, '')         // Remove checkbox suffix
            .replace(/([a-z])([A-Z])/g, '$1 $2') // Add space before capitals
            .replace(/[_-]/g, ' ')               // Replace underscores with spaces
            .trim();
        }

        // Skip system fields
        if (friendlyName.toLowerCase().includes('readonly')) continue;
        if (friendlyName.toLowerCase().includes('endofform')) continue;

        fields.push({
          name: friendlyName,
          value: value.trim()
        });
      }
    }
  }

  return fields;
}
```

**Example Output:**
```json
[
  { "name": "Buyer Name", "value": "John Smith" },
  { "name": "Contract Date", "value": "02/04/2026" },
  { "name": "Email Address", "value": "john@example.com" },
  { "name": "Property Type Checkbox", "value": "Yes" }
]
```

---

### Method 2: Extract Checkbox States

Checkboxes need special handling to determine checked/unchecked state.

```typescript
async function extractCheckboxFields(buffer: ArrayBuffer): Promise<{ name: string; value: boolean }[]> {
  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(buffer),
    useSystemFonts: true,
  });

  const pdf = await loadingTask.promise;
  const checkboxes: { name: string; value: boolean }[] = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const annotations = await page.getAnnotations();

    for (const ann of annotations) {
      // Check if it's a checkbox (fieldType = 'Btn' and checkBox = true)
      if (ann.fieldType === 'Btn' && ann.checkBox) {
        const fieldName = ann.fieldName || '';
        
        // Checkbox is checked if fieldValue is NOT "Off"
        const isChecked = 
          ann.fieldValue !== 'Off' && 
          ann.fieldValue !== '' && 
          ann.fieldValue !== null;

        checkboxes.push({
          name: fieldName,
          value: isChecked
        });
      }
    }
  }

  return checkboxes;
}
```

**Example Output:**
```json
[
  { "name": "Check Box 18", "value": true },
  { "name": "Check Box 19", "value": false },
  { "name": "Retainer Fee", "value": false },
  { "name": "Commission", "value": true }
]
```

---

### Method 3: Extract Static Text (For Blank PDFs)

When PDF has no filled fields, extract field **labels** from static text.

```typescript
async function extractTextFromPDF(buffer: ArrayBuffer): Promise<string> {
  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(buffer),
    useSystemFonts: true,
  });

  const pdf = await loadingTask.promise;
  let fullText = '';

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const textContent = await page.getTextContent();
    
    // Combine all text items
    const pageText = textContent.items
      .map((item: any) => item.str)
      .join(' ');
    
    fullText += pageText + '\n';
  }

  return fullText;
}

// Extract field names from text using regex patterns
function extractFieldNamesFromText(text: string): string[] {
  const fieldNames: string[] = [];
  
  // Pattern: "Label:" or "Label: ___"
  const labelPattern = /[•\*]?\s*([A-Za-z][A-Za-z0-9\s\/\(\)\-']{2,50}?):\s*(?:_+|\s|$)/g;

  let match;
  while ((match = labelPattern.exec(text)) !== null) {
    let fieldName = match[1].trim();
    
    // Skip very short names
    if (fieldName.length < 3) continue;
    
    // Skip section headers
    if (fieldName.match(/^(FORM|NOTE|SECTION)/i)) continue;
    
    fieldNames.push(fieldName);
  }

  return fieldNames;
}
```

**Example Output:**
```javascript
[
  "Buyer Name",
  "Contract Date",
  "Expiration Date",
  "Email Address",
  "Phone Number",
  "Brokerage Firm",
  "Designated Agent"
]
```

---

### Method 4: OCR for Scanned PDFs (Fallback)

If PDF is image-based (scanned document), use OCR.

```typescript
import { pdfToPng } from 'pdf-to-png-converter';
import Tesseract from 'tesseract.js';

async function extractTextWithOCR(buffer: ArrayBuffer): Promise<string> {
  // Convert PDF pages to PNG images
  const pngPages = await pdfToPng(Buffer.from(new Uint8Array(buffer)), {
    outputType: 'buffer',
    strictPagesToProcess: false,
    verbosityLevel: 0
  });

  let ocrText = '';
  
  // Perform OCR on each page
  for (let i = 0; i < pngPages.length; i++) {
    const result = await Tesseract.recognize(
      pngPages[i].content,
      'eng',  // Language: English
      {
        logger: (m) => {
          if (m.status === 'recognizing text') {
            console.log(`OCR progress: ${Math.round(m.progress * 100)}%`);
          }
        }
      }
    );

    ocrText += result.data.text + '\n';
  }

  return ocrText;
}
```

---

## 🔄 Complete Extraction Workflow

```mermaid
flowchart TD
    A[Upload PDF File] --> B{PDF Type?}
    B -->|Fillable Form| C[Extract AcroForm Fields]
    B -->|Static/Blank| D[Extract Text Content]
    B -->|Scanned Image| E[Convert to PNG]
    
    C --> F[Get Field Names & Values]
    D --> G[Parse Field Labels with Regex]
    E --> H[Perform OCR]
    H --> G
    
    F --> I[Return Structured Data]
    G --> J[Generate Sample Values with AI]
    J --> I
    
    I --> K[Send to AI for Processing]
```

---

## 📊 Output Format

### Standard Output Structure

```typescript
interface PDFExtractionResult {
  fields: ExtractedField[];      // All text fields
  checkboxes: CheckboxField[];   // Checkbox states
  metadata: {
    totalPages: number;
    hasAcroForm: boolean;
    extractionMethod: 'acroform' | 'text' | 'ocr';
  };
}
```

### Example Complete Output

```json
{
  "fields": [
    { "name": "Buyer Name", "value": "John Smith" },
    { "name": "Contract Date", "value": "February 4, 2026" },
    { "name": "Email", "value": "john@example.com" },
    { "name": "Commission", "value": "3%" }
  ],
  "checkboxes": [
    { "name": "Any Property", "label": "Any real property in Michigan", "expected": true },
    { "name": "Specific Property", "label": "Specific property only", "expected": false },
    { "name": "Commission Type", "label": "Commission", "expected": true }
  ],
  "metadata": {
    "totalPages": 3,
    "hasAcroForm": true,
    "extractionMethod": "acroform"
  }
}
```

---

## ⚙️ Usage Example

```typescript
// Complete extraction function
async function extractPDFData(pdfFile: File): Promise<PDFExtractionResult> {
  const arrayBuffer = await pdfFile.arrayBuffer();
  
  // Try AcroForm extraction first
  const fields = await extractAcroFormFields(arrayBuffer);
  const checkboxes = await extractCheckboxFields(arrayBuffer);
  
  // If no fields found, try text extraction
  if (fields.length === 0) {
    const text = await extractTextFromPDF(arrayBuffer);
    const fieldNames = extractFieldNamesFromText(text);
    
    // Generate sample data using AI
    const sampleFields = await generateSampleData(fieldNames);
    
    return {
      fields: sampleFields,
      checkboxes: [],
      metadata: {
        totalPages: 1,
        hasAcroForm: false,
        extractionMethod: 'text'
      }
    };
  }
  
  return {
    fields,
    checkboxes,
    metadata: {
      totalPages: 1,
      hasAcroForm: true,
      extractionMethod: 'acroform'
    }
  };
}
```

---

## 🎓 Key Concepts for AI to Understand

### 1. **AcroForm vs Static Text**
- **AcroForm**: Interactive, fillable fields with names and values
- **Static Text**: Non-interactive text (labels, instructions)
- Most PDFs are either one or the other, not both

### 2. **Field Name Cleaning**
PDF field names are often technical (e.g., `P1_BuyerName_FLD[0]`). We need to:
- Remove page prefixes (`P1_`, `form1[0].`)
- Remove suffixes (`_FLD`, `_CB`)
- Convert camelCase to "Proper Case"
- Use `alternativeText` (tooltip) when available

### 3. **Checkbox Detection**
- Field type: `Btn` with `checkBox: true`
- Value `"Off"` = unchecked
- Any other value = checked
- Need to map technical names to human labels

### 4. **Fallback Strategy**
```
1. Try AcroForm extraction
   ↓ (if no fields found)
2. Try text extraction + regex parsing
   ↓ (if text too short)
3. Try OCR (for scanned PDFs)
```

---

## 🔧 Common Issues & Solutions

### Issue 1: Field Names are Generic
**Problem:** Fields named "Text Field 1", "Check Box 18"  
**Solution:** Use `alternativeText` property or parse from nearby labels

### Issue 2: Empty Values Not Captured
**Problem:** Blank fields return `null` or `undefined`  
**Solution:** Default to empty string `''` and still capture field name

### Issue 3: Checkbox Values are Confusing
**Problem:** Checkbox value is "Yes" or "/Yes" instead of boolean  
**Solution:** Convert: `value !== 'Off' && value !== ''` = `true`

### Issue 4: Field Order is Random
**Problem:** Fields not in document order  
**Solution:** Sort by page number + Y-coordinate, or use field tab order

---

## 📦 Ready-to-Use Code

See the actual implementation in:
- **`backend/server.ts`** - Lines 192-318 (AcroForm extraction)
- **`backend/server.ts`** - Lines 283-318 (Checkbox extraction)
- **`backend/server.ts`** - Lines 363-422 (Text + OCR extraction)
- **`backend/server.ts`** - Lines 425-494 (Field name parsing)

---

## 💡 Tips for AI Assistants

When helping users extract PDF fields:

1. **Ask about PDF type first**
   - "Is this a fillable PDF form or a scanned document?"
   
2. **Check if pdfjs-dist is installed**
   - Required for all PDF operations
   
3. **Handle both empty and filled forms**
   - Empty: Extract field names only
   - Filled: Extract names + values
   
4. **Provide clear output format**
   - Use consistent JSON structure
   - Include metadata about extraction method
   
5. **Suggest OCR for scanned PDFs**
   - Only if text extraction returns < 50 characters

---

This document provides a complete reference for PDF field extraction that can be given to any AI assistant to understand the process.
