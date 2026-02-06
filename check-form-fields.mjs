import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import fs from 'fs';

const pdfPath = process.argv[2] || 'C:/Users/Administrator/Downloads/demo_docugrader_ssa-827.pdf';
const buffer = fs.readFileSync(pdfPath);

const loadingTask = pdfjsLib.getDocument({
  data: new Uint8Array(buffer),
  useSystemFonts: true,
});

const pdf = await loadingTask.promise;

console.log('=== PDF METADATA ===');
const metadata = await pdf.getMetadata();
console.log('Producer:', metadata.info.Producer);
console.log('Creator:', metadata.info.Creator);
console.log('Has Form:', !!metadata.metadata);

// Try to get form fields
for (let i = 1; i <= pdf.numPages; i++) {
  console.log(`\n=== PAGE ${i} ANNOTATIONS ===`);
  const page = await pdf.getPage(i);
  const annotations = await page.getAnnotations();

  console.log(`Total annotations: ${annotations.length}`);

  annotations.forEach((ann, idx) => {
    if (ann.fieldType) {
      console.log(`\nField ${idx + 1}:`);
      console.log(`  Name: ${ann.fieldName}`);
      console.log(`  Type: ${ann.fieldType}`);
      console.log(`  Value: ${ann.fieldValue || '(empty)'}`);
      console.log(`  Default: ${ann.defaultFieldValue || '(none)'}`);
    }
  });
}
