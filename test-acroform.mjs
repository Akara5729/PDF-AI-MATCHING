import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import fs from 'fs';

const pdfPath = process.argv[2] || 'C:/Users/Administrator/Downloads/demo_docugrader_ssa-827.pdf';
const buffer = fs.readFileSync(pdfPath);

console.log('Testing AcroForm extraction...\n');

const loadingTask = pdfjsLib.getDocument({
  data: new Uint8Array(buffer),
  useSystemFonts: true,
});

const pdf = await loadingTask.promise;
console.log(`PDF Pages: ${pdf.numPages}\n`);

const fields = [];

for (let i = 1; i <= pdf.numPages; i++) {
  const page = await pdf.getPage(i);
  const annotations = await page.getAnnotations();

  for (const ann of annotations) {
    if (ann.fieldType && ann.fieldName) {
      // Skip ReadOnly and system fields first
      const rawName = ann.fieldName.toLowerCase();
      if (rawName.includes('readonly')) continue;
      if (rawName.includes('endofform')) continue;

      let value = '';

      if (ann.fieldType === 'Tx') {
        value = ann.fieldValue || '';
      } else if (ann.fieldType === 'Btn') {
        value = ann.fieldValue === 'Off' ? '' : ann.fieldValue || '';
      } else if (ann.fieldType === 'Ch') {
        value = ann.fieldValue || '';
      }

      // Convert technical field name to readable name
      let friendlyName = ann.fieldName
        .replace(/^form\d+\[\d+\]\.Page\d+\[\d+\]\./, '')
        .replace(/^P\d+[-_]/, '')
        .replace(/_FLD\[\d+\]$/, '')
        .replace(/_CB\[\d+\]$/, '')
        .replace(/\d+$/, '')
        .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
        .replace(/([a-z])([A-Z])/g, '$1 $2')
        .replace(/[_-]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

      fields.push({
        name: friendlyName,
        value: value.trim(),
        originalName: ann.fieldName,
        type: ann.fieldType
      });
    }
  }
}

console.log(`✅ Total AcroForm fields extracted: ${fields.length}\n`);

console.log('=== FIELD DETAILS ===\n');
fields.forEach((f, idx) => {
  console.log(`${idx + 1}. ${f.name}`);
  console.log(`   Original: ${f.originalName}`);
  console.log(`   Type: ${f.type}`);
  console.log(`   Value: ${f.value || '(empty)'}`);
  console.log('');
});

console.log('=== SUMMARY ===');
console.log(`Total fields: ${fields.length}`);
console.log(`Fields with values: ${fields.filter(f => f.value).length}`);
console.log(`Empty fields: ${fields.filter(f => !f.value).length}`);
