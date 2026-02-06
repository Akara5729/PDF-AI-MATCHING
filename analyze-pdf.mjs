import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import fs from 'fs';

const pdfPath = process.argv[2] || 'C:/Users/Administrator/Downloads/demo_docugrader_ssa-827.pdf';
const buffer = fs.readFileSync(pdfPath);

const loadingTask = pdfjsLib.getDocument({
  data: new Uint8Array(buffer),
  useSystemFonts: true,
});

const pdf = await loadingTask.promise;
console.log(`PDF Pages: ${pdf.numPages}`);

let fullText = '';

for (let i = 1; i <= pdf.numPages; i++) {
  console.log(`\n=== PAGE ${i} ===`);
  const page = await pdf.getPage(i);
  const textContent = await page.getTextContent();
  const pageText = textContent.items.map((item) => item.str).join(' ');
  fullText += pageText + '\n\n';
  console.log(pageText.substring(0, 500));
}

console.log('\n=== FULL TEXT (first 3000 chars) ===');
console.log(fullText.substring(0, 3000));

console.log('\n=== TEXT LENGTH ===');
console.log(`Total characters: ${fullText.length}`);

// Try to find fields
const fieldPattern = /([A-Za-z][A-Za-z0-9\s\/\(\)\-]{2,50}):\s*/g;
const matches = fullText.matchAll(fieldPattern);
const fields = [...matches].map(m => m[1]);

console.log('\n=== DETECTED FIELD LABELS ===');
console.log(`Total fields found: ${fields.length}`);
fields.forEach((f, i) => console.log(`${i+1}. ${f}`));
