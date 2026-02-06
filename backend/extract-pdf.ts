import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import fs from 'fs';

async function extractPDF() {
    const data = fs.readFileSync('../uploads/JJ.pdf');
    const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(data) }).promise;

    console.log('PDF pages:', pdf.numPages);

    let text = '';
    for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const content = await page.getTextContent();
        text += `\n\n========== PAGE ${i} ==========\n\n`;
        text += content.items.map((item: any) => item.str).join(' ');
    }

    fs.writeFileSync('./jj-extracted.txt', text);
    console.log('Saved to jj-extracted.txt');
}

extractPDF();
