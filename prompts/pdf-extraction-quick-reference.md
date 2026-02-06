# 🤖 Quick Reference: PDF Field Extraction for AI

**TL;DR:** Extract form fields from PDF files using `pdfjs-dist` library in JavaScript/TypeScript.

---

## 📌 Essential Code Snippet

```typescript
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';

// Extract fields from PDF
async function extractPDFFields(pdfBuffer: ArrayBuffer) {
  const pdf = await pdfjsLib.getDocument({
    data: new Uint8Array(pdfBuffer),
    useSystemFonts: true
  }).promise;

  const fields = [];

  // Loop through all pages
  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const annotations = await page.getAnnotations();

    // Extract each field
    for (const ann of annotations) {
      if (ann.fieldType && ann.fieldName) {
        fields.push({
          name: ann.alternativeText || ann.fieldName,
          value: ann.fieldValue || '',
          type: ann.fieldType // 'Tx' = text, 'Btn' = checkbox, 'Ch' = dropdown
        });
      }
    }
  }

  return fields;
}
```

---

## 📋 Field Types

| Type | Code | Description | Value Example |
|------|------|-------------|---------------|
| Text | `Tx` | Text input | `"John Smith"` |
| Checkbox | `Btn` (with `checkBox: true`) | Checkbox | `"Off"` or `"Yes"` |
| Radio | `Btn` (with `radioButton: true`) | Radio button | `"Option1"` |
| Dropdown | `Ch` | Dropdown list | `"Michigan"` |

---

## 🔑 Key Properties

```typescript
annotation.fieldName        // "P1_BuyerName_FLD" (technical name)
annotation.alternativeText  // "Buyer Name" (human-readable label) ⭐ USE THIS
annotation.fieldValue       // "John Smith" (filled value)
annotation.fieldType        // "Tx" | "Btn" | "Ch"
annotation.checkBox         // true (if checkbox)
```

---

## ✅ Checkbox Detection

```typescript
if (ann.fieldType === 'Btn' && ann.checkBox) {
  const isChecked = ann.fieldValue !== 'Off' && ann.fieldValue !== '';
  console.log(`${ann.fieldName}: ${isChecked}`);
}
```

---

## 📤 Output Format

```json
[
  { "name": "Buyer Name", "value": "John Smith" },
  { "name": "Email", "value": "john@example.com" },
  { "name": "Property Type", "value": "Yes" }
]
```

---

## 🚦 Workflow

```
1. Load PDF with pdfjs-dist
2. Loop through pages
3. Get annotations (form fields)
4. Filter by fieldType
5. Extract name + value
6. Return as JSON array
```

---

## 📚 Full Documentation

See [`how-to-extract-pdf-fields.md`](./how-to-extract-pdf-fields.md) for complete guide with:
- Code examples for all field types
- OCR fallback for scanned PDFs
- Error handling
- Real-world usage examples

---

**Install:** `npm install pdfjs-dist`  
**Docs:** https://mozilla.github.io/pdf.js/
