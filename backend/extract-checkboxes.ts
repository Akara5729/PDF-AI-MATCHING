import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import fs from 'fs';

async function extractCheckboxes() {
    const data = fs.readFileSync('../uploads/JJ.pdf');
    const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(data) }).promise;

    let output = '=== EXTRACTING ALL FORM FIELDS (including checkboxes) ===\n\n';

    for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const annotations = await page.getAnnotations();

        output += `\n--- PAGE ${i} ---\n`;
        output += `Total annotations: ${annotations.length}\n\n`;

        for (const ann of annotations) {
            output += `Type: ${ann.subtype}\n`;
            output += `  fieldType: ${ann.fieldType || 'N/A'}\n`;
            output += `  fieldName: ${ann.fieldName || 'N/A'}\n`;
            output += `  fieldValue: ${JSON.stringify(ann.fieldValue) || 'N/A'}\n`;
            output += `  buttonValue: ${ann.buttonValue || 'N/A'}\n`;
            output += `  checkBox: ${ann.checkBox || 'N/A'}\n`;
            output += `  radioButton: ${ann.radioButton || 'N/A'}\n`;
            output += `  exportValue: ${ann.exportValue || 'N/A'}\n`;
            output += '---\n';
        }
    }

    fs.writeFileSync('./checkbox-fields.txt', output);
    console.log('Saved to checkbox-fields.txt');
}

extractCheckboxes();
