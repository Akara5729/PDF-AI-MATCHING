import { Elysia } from 'elysia';
import { cors } from '@elysiajs/cors';
import { staticPlugin } from '@elysiajs/static';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import dotenv from 'dotenv';
import { pdfToPng } from 'pdf-to-png-converter';
import Tesseract from 'tesseract.js';
import path from 'path';
import { fileURLToPath } from 'url';

// Get current directory (ES modules)
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables
dotenv.config();

interface ExtractedField {
  name: string;
  value: string;
}

// Checkbox validation types
interface CheckboxField {
  name: string;      // PDF field name (e.g., "Check Box 18")
  label: string;     // Human-readable label
  expected: boolean; // Expected value from AI
}

interface ScenarioData {
  id: string;
  fields: ExtractedField[];
  checkboxes: CheckboxField[];  // Added checkbox expectations
  article: string;
  pdfUrl: string;
}

// Checkbox mapping for JJ.pdf form
const CHECKBOX_MAPPING: { name: string; label: string }[] = [
  // Page 1 - Property Type
  { name: "Check Box 18", label: "Any real property in Michigan" },
  { name: "Check Box 19", label: "Specific property only" },
  // Page 2 - Payment Type
  { name: "Check Box 21", label: "Retainer Fee" },
  { name: "Check Box 22", label: "Hourly Fee" },
  { name: "Check Box 23", label: "Flat Fee" },
  { name: "Check Box 24", label: "Commission" },
  // Page 3 - Conflict of Interest
  { name: "Check Box 28", label: "Agreement terminates for seller property" },
  { name: "Check Box 29", label: "Dual agent" },
  { name: "Check Box 30", label: "Transaction coordinator" },
];

// In-memory storage (production should use database)
const scenarios: Map<string, ScenarioData> = new Map();

// Cloudflare Workers AI integration
async function generateArticle(fields: ExtractedField[], cloudflareConfig: { accountId: string; apiToken: string }): Promise<string> {
  const fieldsList = fields.map(f => `${f.name}: ${f.value}`).join('\n');

  // Get current date information
  const today = new Date();
  const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  const dayOfWeek = daysOfWeek[today.getDay()];
  const formattedDate = `${months[today.getMonth()]} ${today.getDate()}, ${today.getFullYear()}`;

  const prompt = `TODAY'S DATE: ${formattedDate} (${dayOfWeek})

IMPORTANT: When generating dates for this scenario:
- Use realistic dates relative to today (${formattedDate})
- If the document mentions "today", "current date", or shows blank date fields, use dates around ${formattedDate}
- For past events, use dates before ${formattedDate}
- For future deadlines/appointments, use dates after ${formattedDate}
- Make all dates realistic and contextually appropriate

Generate a clear, realistic scenario story that fits the context of the uploaded document.
The goal is to give the user a believable situation where all required information in the document's blanks can be inferred naturally from the narrative.

CRITICAL RULES - FOLLOW EXACTLY:
  1. Write a detailed, flowing story (3-5 paragraphs as needed for all information)
  2. Focus on the PEOPLE and SITUATION - not explaining contract clauses
  3. NO bullet points, NO headings, NO lists
  4. DO NOT explain legal concepts (disclosure, conflicts of interest, termination clauses, etc.)
  5. DO NOT mention websites, consulting professionals, or legal requirements
  6. DO NOT describe signing ceremony details ("laid out on table", "acknowledged receipt", etc.)
  7. Keep it natural - like a blog post about people, not a contract summary
  8. Include ALL information naturally: names, dates, addresses, contact info, commission, fees, terms
  9. Write like you're telling a friend about someone's journey (buying a home, signing a contract, etc.)
  10. Plain paragraphs only - no formatting, no markdown

EXAMPLE OF CORRECT FORMAT:
"David and Jessica Miller have been searching for their first home in Grand Rapids, Michigan for the past three months. After attending several open houses, they connected with Sarah Jenkins, a buyer's agent at KangRealty, who has been helping them navigate the competitive housing market. Sarah works under the supervision of Michael Chen, the firm's managing broker.

On December 14, 2025, David and Jessica decided to formalize their working relationship with Sarah by signing a buyer's agency agreement. The couple currently lives at 452 Oakwood Drive, Apartment 2B in Grand Rapids. David can be reached at (616) 555-0145 or david.miller88@email.com, while Jessica prefers to be contacted at (616) 555-0146 or jess.miller90@email.com.

The agreement they signed will remain in effect for six months, expiring on June 14, 2026. Under the terms, Sarah will earn a commission of 3% of the purchase price, which will be paid by the seller at closing."

BAD EXAMPLES - NEVER WRITE THESE PHRASES:
❌ "disclosing relevant personal and financial information"
❌ "visit the website" or "floodsmart.gov" or "consult with professionals"
❌ "JJ-1" or any contract numbers
❌ "acknowledged with their signatures"
❌ "conflicts of interest" or "conflict of interest"
❌ "inform all parties of his role"
❌ "may show them properties represented by other agents"
❌ "this agreement also applies to situations where they may wish to lease or option"
❌ "will not obtain or order services or products from outside sources"
❌ "committed to disclosing" or "understand that"
❌ Any sentence explaining legal requirements, clauses, or procedures

GOOD EXAMPLES (WRITE LIKE THIS):
✅ "The agreement will be active for six months, ending on June 14, 2026 at 11:59 PM"
✅ "James will earn a 3% commission, paid by the seller at closing"
✅ "With the paperwork complete, they were ready to begin their home search"
✅ "Sarah can be reached at sarah@realty.com or (555) 123-4567"

CRITICAL: You MUST use ALL the information provided below. Do NOT ignore any fields. Do NOT make up random scenarios unrelated to these fields:

${fieldsList}

Output ONLY the finished scenario as a flowing story in plain paragraphs.`;

  try {
    const response = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${cloudflareConfig.accountId}/ai/run/@cf/meta/llama-3.1-70b-instruct`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${cloudflareConfig.apiToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messages: [
            { role: 'system', content: 'You are a professional scenario writer. You create realistic, flowing narrative stories that naturally incorporate specific details from documents. Write in plain paragraphs only - no formatting, no lists, no headings.' },
            { role: 'user', content: prompt }
          ],
          max_tokens: 2048
        })
      }
    );

    const result = await response.json() as any;

    // Debug logging for API response
    console.log('Cloudflare API Response Status:', response.status);
    console.log('Cloudflare API Response:', JSON.stringify(result, null, 2));

    if (!response.ok) {
      console.error('Cloudflare API Error:', result.errors || result.error || result);
      return `Article generation failed: ${result.errors?.[0]?.message || 'Unknown API error'}`;
    }

    return result.result?.response || result.result?.content || 'Article generation failed';
  } catch (error) {
    console.error('Workers AI Error:', error);
    throw new Error('Failed to generate article with Workers AI');
  }
}

// OCR using Tesseract.js (simple, no AI needed)
async function performOCR(imageBuffer: Buffer): Promise<string> {
  try {
    console.log('Performing OCR with Tesseract.js...');

    const result = await Tesseract.recognize(
      imageBuffer,
      'eng',
      {
        logger: (m) => {
          if (m.status === 'recognizing text') {
            console.log(`OCR progress: ${Math.round(m.progress * 100)}%`);
          }
        }
      }
    );

    const extractedText = result.data.text;
    console.log('OCR completed! Text length:', extractedText.length);
    console.log('OCR text preview:', extractedText.substring(0, 300));

    return extractedText;
  } catch (error) {
    console.error('OCR Error:', error);
    return '';
  }
}

// Extract text from PDF using pdfjs-dist and OCR fallback
// Extract AcroForm fields from PDF (for fillable forms)
async function extractAcroFormFields(buffer: ArrayBuffer): Promise<ExtractedField[]> {
  try {
    const loadingTask = pdfjsLib.getDocument({
      data: new Uint8Array(buffer),
      useSystemFonts: true,
    });

    const pdf = await loadingTask.promise;
    const fields: ExtractedField[] = [];

    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const annotations = await page.getAnnotations();

      for (const ann of annotations) {
        // Handle AcroForm fields (Text, Button, Choice)
        if (ann.fieldType && ann.fieldName) {
          // Get field value
          let value = '';

          if (ann.fieldType === 'Tx') {
            // Text field
            value = ann.fieldValue || '';
          } else if (ann.fieldType === 'Btn') {
            // Button/Checkbox/Radio
            value = ann.fieldValue === 'Off' ? '' : ann.fieldValue || '';
          } else if (ann.fieldType === 'Ch') {
            // Choice (dropdown/listbox)
            value = ann.fieldValue || '';
          }

          // Skip ReadOnly and system fields first (before name conversion)
          const rawName = ann.fieldName.toLowerCase();
          if (rawName.includes('readonly')) continue;
          if (rawName.includes('endofform')) continue;

          // Use alternativeText (field label) if available, otherwise use fieldName
          let friendlyName = ann.alternativeText || ann.fieldName || 'Unknown Field';

          // If friendlyName is still generic, try to extract from fieldName
          if (friendlyName === 'Text Field' || friendlyName === 'Check Box' || friendlyName.startsWith('Text') || friendlyName.startsWith('Check')) {
            // Try to convert technical field name to readable name
            // e.g., "P1_Name1_FLD" -> "Name"
            friendlyName = ann.fieldName
              .replace(/^form\d+\[\d+\]\.Page\d+\[\d+\]\./, '') // Remove form prefix
              .replace(/^P\d+[-_]/, '') // Remove page prefix with - or _
              .replace(/_FLD\[\d+\]$/, '') // Remove field suffix
              .replace(/_CB\[\d+\]$/, '') // Remove checkbox suffix
              .replace(/\d+$/, '') // Remove trailing numbers
              .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2') // Handle acronyms (SSN -> SSN, not S S N)
              .replace(/([a-z])([A-Z])/g, '$1 $2') // Add space before capitals
              .replace(/[_-]/g, ' ') // Replace underscores and hyphens with spaces
              .replace(/\s+/g, ' ') // Collapse multiple spaces
              .trim();
          }

          // Clean up the friendly name
          friendlyName = friendlyName.trim();

          // Skip if still generic or empty
          if (!friendlyName || friendlyName === 'Text Field' || friendlyName === 'Check Box') {
            continue;
          }

          fields.push({
            name: friendlyName,
            value: value.trim()
          });
        }
        // Handle FreeText annotations (added by PDF editors like Adobe/Foxit)
        else if (ann.subtype === 'FreeText' && ann.contents) {
          const value = (ann.contents || '').trim();
          if (value.length > 0) {
            console.log(`  Found FreeText annotation: "${value.substring(0, 50)}..."`);
            fields.push({
              name: `Annotation_${fields.length + 1}`,
              value: value
            });
          }
        }
      }
    }

    return fields;
  } catch (error) {
    console.error('AcroForm extraction error:', error);
    return [];
  }
}

// Extract checkbox field values from PDF
async function extractCheckboxFields(buffer: ArrayBuffer): Promise<{ name: string; value: boolean }[]> {
  try {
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
        // Check if it's a checkbox field (fieldType = 'Btn' and checkBox = true)
        if (ann.fieldType === 'Btn' && ann.checkBox) {
          const fieldName = ann.fieldName || '';
          // Checkbox is checked if fieldValue is not "Off"
          const isChecked = ann.fieldValue !== 'Off' && ann.fieldValue !== '' && ann.fieldValue !== null;

          checkboxes.push({
            name: fieldName,
            value: isChecked
          });
        }
      }
    }

    console.log('Extracted checkboxes:', checkboxes);
    return checkboxes;
  } catch (error) {
    console.error('Checkbox extraction error:', error);
    return [];
  }
}

// Extract all text annotations from PDF (FreeText, Stamp, etc.)
async function extractAllAnnotations(buffer: ArrayBuffer): Promise<string[]> {
  try {
    const loadingTask = pdfjsLib.getDocument({
      data: new Uint8Array(buffer),
      useSystemFonts: true,
    });

    const pdf = await loadingTask.promise;
    const texts: string[] = [];

    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const annotations = await page.getAnnotations();

      for (const ann of annotations) {
        // FreeText annotations (text boxes added by PDF editors)
        if (ann.subtype === 'FreeText' && ann.contents) {
          texts.push(ann.contents.trim());
        }
        // Stamp annotations with custom text
        else if (ann.subtype === 'Stamp' && ann.contents) {
          texts.push(ann.contents.trim());
        }
        // Pop-up/Note annotations
        else if (ann.subtype === 'Text' && ann.contents) {
          texts.push(ann.contents.trim());
        }
        // Widget with value but no fieldType (some PDF editors)
        else if (ann.subtype === 'Widget' && ann.fieldValue) {
          texts.push(String(ann.fieldValue).trim());
        }
      }
    }

    console.log(`  Found ${texts.length} text annotation(s) in PDF`);
    return texts.filter(t => t.length > 0);
  } catch (error) {
    console.error('Annotation extraction error:', error);
    return [];
  }
}

async function extractTextFromPDF(buffer: ArrayBuffer, cloudflareConfig?: { accountId: string; apiToken: string }): Promise<string> {
  try {
    // Convert to Uint8Array first
    const uint8Array = new Uint8Array(buffer);

    // Try standard text extraction first
    const loadingTask = pdfjsLib.getDocument({
      data: uint8Array,
      useSystemFonts: true,
    });

    const pdf = await loadingTask.promise;
    let fullText = '';

    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      const pageText = textContent.items
        .map((item: any) => item.str)
        .join(' ');
      fullText += pageText + '\n';
    }

    // If text is too short (likely image-based PDF), try OCR
    if (fullText.trim().length < 50 && cloudflareConfig) {
      console.log('Text extraction insufficient, attempting OCR...');

      try {
        // Convert PDF to PNG images using Uint8Array
        const pngPages = await pdfToPng(Buffer.from(uint8Array), {
          outputType: 'buffer',
          strictPagesToProcess: false,
          verbosityLevel: 0
        });

        console.log(`PDF converted to ${pngPages.length} page(s)`);

        // Perform OCR on each page
        let ocrText = '';
        for (let i = 0; i < pngPages.length; i++) {
          console.log(`Performing OCR on page ${i + 1}...`);
          const pageOcrText = await performOCR(pngPages[i].content);
          ocrText += pageOcrText + '\n';
        }

        if (ocrText.trim().length > 0) {
          console.log('OCR successful, text length:', ocrText.length);
          return ocrText;
        }
      } catch (ocrError) {
        console.error('OCR failed:', ocrError);
      }
    }

    return fullText;
  } catch (error) {
    console.error('PDF extraction error:', error);
    throw new Error('Failed to extract text from PDF');
  }
}

// Extract field NAMES from PDF (for blank forms)
function extractFieldNamesFromPDF(text: string): string[] {
  const fieldNames: string[] = [];

  // Pattern 1: "Label:" or "Label: ___" or "• Label:" 
  // Also handle apostrophes like "Buyer's Address:"
  const labelPattern = /[«•\*]?\s*([A-Za-z][A-Za-z0-9\s\/\(\)\-']{2,50}?):\s*(?:_+|\s|$)/g;

  let match;
  while ((match = labelPattern.exec(text)) !== null) {
    if (!match[1]) continue;
    let fieldName = match[1].trim();

    // Skip very short names
    if (fieldName.length < 3) continue;

    // Skip common non-field text
    if (fieldName.match(/^(FORM|NOTE|SECTION|PART|PAGE)/i)) continue;

    // FILTER: Skip ALL CAPS section headers (these are not fillable fields)
    const sectionHeaders = [
      'DESIGNATED AGENCY', 'EXCLUSIVE AGENT', 'COMPENSATION OF BROKER',
      'COMPENSATION CREDIT', 'CONFLICT OF INTEREST', 'BUYER DISCLOSURE',
      'LEASING OR OPTIONING', 'INDEMNIFICATION', 'NON-DISCRIMINATION',
      'COUNTERPARTS', 'ELECTRONIC COMMUNICATIONS', 'CONDITION OF PROPERTY',
      'LIMITATION', 'MERGER', 'CANCELLATION', 'OTHER', 'RECEIPT',
      'S ROLE', 'SERVICES OR PRODUCTS'
    ];

    const fieldUpper = fieldName.toUpperCase();
    if (sectionHeaders.some(h => fieldUpper.includes(h))) continue;

    // Skip if mostly uppercase (likely a section header)
    const upperCount = (fieldName.match(/[A-Z]/g) || []).length;
    const lowerCount = (fieldName.match(/[a-z]/g) || []).length;
    if (upperCount > lowerCount * 2 && fieldName.length > 10) continue;

    // Clean up truncated field names starting with 's ' (from "Buyer's " split)
    if (fieldName.match(/^s\s+/i)) {
      fieldName = "Buyer'" + fieldName; // Restore "Buyer's ..."
    }

    // Avoid duplicates
    if (!fieldNames.includes(fieldName)) {
      fieldNames.push(fieldName);
    }
  }

  // FILTER: Remove checkbox-related fields (these are descriptions, not text inputs)
  const checkboxRelatedPatterns = [
    /presented by/i,
    /check as applicable/i,
    /fees to pay broker as follows/i,
    /as follows \(check/i,
    /\(check as/i
  ];

  const withoutCheckboxFields = fieldNames.filter(fn => {
    return !checkboxRelatedPatterns.some(pattern => pattern.test(fn));
  });

  // Focus on main fillable fields - filter to keep only important ones
  const importantKeywords = ['date', 'name', 'address', 'email', 'phone', 'agent', 'broker', 'buyer', 'seller', 'firm', 'expiration', 'commission', 'fee', 'insert'];
  const filtered = withoutCheckboxFields.filter(fn => {
    const fnLower = fn.toLowerCase();
    return importantKeywords.some(kw => fnLower.includes(kw));
  });

  // If we found important fields, use those; otherwise use all (fallback)
  return filtered.length >= 5 ? filtered : fieldNames;
}

// Extract fields with VALUES from PDF (for filled forms)
function extractFieldsFromPDF(text: string): ExtractedField[] {
  const fields: ExtractedField[] = [];

  // Generic pattern: find "Label: Value" where value is not empty/underscores
  const labelValuePattern = /([A-Za-z][A-Za-z0-9\s\/\(\)\-]+?):\s*([^\n:]{1,200}?)(?=\s{2,}|[A-Za-z][A-Za-z\s]+?:|$)/g;

  let match;
  while ((match = labelValuePattern.exec(text)) !== null) {
    if (!match[1] || !match[2]) continue;
    const fieldName = match[1].trim();
    let value = match[2].trim();

    if (fieldName.length < 3) continue;

    // Clean value
    value = value.replace(/_{3,}/g, '').trim();
    value = value.replace(/^[«*☐☑☒O0\s\-]+$/g, '').trim();

    // Only include if has real data
    if (!value || value.length === 0) continue;
    if (value.match(/^[«*☐☑☒O0_\s\-]+$/)) continue;

    // FILTER: Skip template/instruction text (not user input)
    if (!isLikelyUserInput(value)) continue;

    fields.push({ name: fieldName, value });
  }

  return fields;
}

// Helper: Check if a value looks like user input vs template text
function isLikelyUserInput(value: string): boolean {
  // Reject very short values (likely form codes or fragments)
  if (value.length < 3) return false;

  // Reject single word/number that's too short
  if (/^[A-Za-z]{1,2}$/.test(value)) return false;  // "D", "PM", etc.
  if (/^\d{1,2}$/.test(value)) return false;        // "59", "11", etc.
  if (/^[A-Z]{2,4}-?\d+$/i.test(value)) return false;  // "JJ-4", "PM-1", form codes

  // Template text patterns (legal/instruction phrases)
  const templatePatterns = [
    /^(Buyer|Seller|Broker|Agent|Party|This|The|Any|All|If|At|In|On|For|By|To|As|Or|And)\s+(agrees?|acknowledges?|shall|will|may|is|are|has|have|hereby|understands?|consents?)/i,
    /^(Buyer|Seller|Broker|Agent|Brokerage|Designated)\s+/i,
    /^\(/,  // Starts with parenthesis like "(Designated Agent)"
    /^through\s+/i,
    /^that\s+/i,
    /agreement|contract|pursuant|herein|thereof|thereto|notwithstanding/i,
    /indemnify|waive|disclaim|terminate|cancel|revoke/i,
    /property|transaction|closing|escrow|contingenc/i,
    /retainer\s+fee|commission|compensation|non-refundable/i,
    /^[A-Z]{2,}\s+/,  // Starts with all caps word (section headers)
    /^\d+\.\s*/,      // Starts with number + period (list items)
    /Firm's|Agent's|Broker's|Buyer's|Seller's/i,  // Possessives in templates
    /not\s+set\s+by\s+law/i,
    /services\s+rendered/i,
  ];

  // Reject if matches template pattern
  for (const pattern of templatePatterns) {
    if (pattern.test(value)) return false;
  }

  // Reject if too long (user input is typically short)
  if (value.length > 80) return false;

  // Reject if contains too many words
  const wordCount = value.split(/\s+/).length;
  if (wordCount > 10) return false;

  // STRICT: Must match a known data pattern to be accepted
  const dataPatterns = [
    /^[A-Z][a-z]+\s+[A-Z][a-z]+/,           // Name: "John Smith" or "Emily Wilson"
    /^[A-Z][a-z]+\s+and\s+[A-Z][a-z]+/i,    // Names: "Emily and Michael"
    /^\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}/,   // Date: 01/20/2026
    /^[A-Z][a-z]+\s+\d{1,2},?\s*\d{4}/,     // Date: January 20, 2026
    /^\$\d+/,                                // Money: $500
    /^\d+\.?\d*\s*%$/,                       // Percentage: 2.5%
    /^\(\d{3}\)\s*\d{3}[\-\s]\d{4}/,        // Phone: (503) 555-6789
    /^\d{3}[\-\.\s]\d{3}[\-\.\s]\d{4}/,     // Phone: 503-555-6789
    /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/, // Email with TLD
    /^\d+\s+[A-Z][a-z]+\s+(Street|St|Avenue|Ave|Road|Rd|Drive|Dr|Boulevard|Blvd|Lane|Ln|Way)/i,  // Address
    /^(Apartment|Apt|Suite|Unit|#)\s*\d+/i, // Apt number
  ];

  for (const pattern of dataPatterns) {
    if (pattern.test(value)) {
      console.log(`  ✓ Accepted as user input: "${value.substring(0, 50)}..."`);
      return true;
    }
  }

  // Reject everything else - be strict
  console.log(`  ✗ Rejected as template text: "${value.substring(0, 50)}..."`);
  return false;
}

// Generate sample data using AI based on field names
async function generateSampleDataWithAI(fieldNames: string[], cloudflareConfig: { accountId: string; apiToken: string }, documentContext?: string): Promise<ExtractedField[]> {
  const fieldsList = fieldNames.join(', ');

  // Get current date for realistic date generation
  const today = new Date();
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const formattedDate = `${months[today.getMonth()]} ${today.getDate()}, ${today.getFullYear()}`;
  const dayOfWeek = daysOfWeek[today.getDay()];

  const prompt = `TODAY'S DATE: ${formattedDate} (${dayOfWeek})

You are a data generator. Generate realistic sample data for the following form fields from this document type:
${documentContext || 'Form fields'}

Fields to fill: ${fieldsList}

CRITICAL RULES:
1. Return ONLY valid JSON array format
2. Each item must have "name" and "value" properties
3. Generate data that matches the DOCUMENT TYPE and INDUSTRY
4. For date fields: use realistic dates relative to today (${formattedDate})
5. For contract dates: use today or recent past dates
6. For expiration dates: use future dates (3-12 months from today)
7. Use proper formats (dates, phone numbers, emails, addresses, percentages)
8. Make names, locations, and details realistic and professional
9. For percentage/commission fields: use ONLY the number with % symbol (e.g., "2.5%", "3%", NOT "2.5% of purchase price")

Example for Real Estate Buyer Agency Contract:
[
  {"name": "Contract Date", "value": "January 12, 2026"},
  {"name": "Expiration", "value": "July 12, 2026"},
  {"name": "Brokerage Firm", "value": "Great Lakes Realty"},
  {"name": "Designated Agent", "value": "Amelia Reed"},
  {"name": "Designated Agent Email Address", "value": "amelia.reed@greatlakesrealty.com"},
  {"name": "Designated Agent Phone", "value": "(734) 555-0182"},
  {"name": "Supervisory Broker", "value": "David Chen"},
  {"name": "Buyer", "value": "Eleanor and Robert Vance"},
  {"name": "Buyer Home Address", "value": "1550 Arborview Blvd, Ann Arbor, MI 48103"},
  {"name": "Buyer Email Address", "value": "evance.retiree@email.com"},
  {"name": "Buyer Phone Number", "value": "(734) 555-0125"},
  {"name": "Commission", "value": "2.5%"}
]

Generate sample data for ALL fields listed above in JSON format. Match the industry and document type:`;

  try {
    const response = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${cloudflareConfig.accountId}/ai/run/@cf/meta/llama-3.1-70b-instruct`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${cloudflareConfig.apiToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messages: [
            { role: 'system', content: 'You are a JSON data generator for form fields. Always respond with valid JSON only. Match the industry and document type when generating sample data.' },
            { role: 'user', content: prompt }
          ],
          max_tokens: 2048
        })
      }
    );

    const result = await response.json();
    const aiResponse = result.result?.response || '';

    // Try to parse JSON from AI response
    const jsonMatch = aiResponse.match(/\[[\s\S]*\]/);
    if (jsonMatch) {
      const sampleData = JSON.parse(jsonMatch[0]);
      console.log('AI generated sample data:', sampleData);
      return sampleData;
    }

    // Fallback: couldn't parse AI response
    console.error('AI response not valid JSON:', aiResponse);
    throw new Error('AI failed to generate valid data');

  } catch (error) {
    console.error('Sample data generation error:', error);
    // Fallback: generate simple placeholder data
    return fieldNames.map(name => ({
      name,
      value: `Sample ${name}`
    }));
  }
}

// Generate checkbox expectations based on field data
function generateCheckboxExpectations(fields: ExtractedField[]): CheckboxField[] {
  const checkboxes: CheckboxField[] = [];

  // Analyze fields to determine checkbox states
  const fieldNames = fields.map(f => f.name.toLowerCase());
  const fieldValues = fields.map(f => f.value.toLowerCase());
  const allText = [...fieldNames, ...fieldValues].join(' ');

  // Property Type (Check Box 18 & 19)
  // If specific address is mentioned, use "Specific property only"
  const hasSpecificAddress = fields.some(f =>
    f.name.toLowerCase().includes('address') &&
    f.value.length > 10 &&
    !f.name.toLowerCase().includes('buyer') &&
    !f.name.toLowerCase().includes('email')
  );

  checkboxes.push({
    name: "Check Box 18",
    label: "Any real property in Michigan",
    expected: !hasSpecificAddress  // True if no specific property address
  });

  checkboxes.push({
    name: "Check Box 19",
    label: "Specific property only",
    expected: hasSpecificAddress  // True if specific property address exists
  });

  // Payment Type (Check Box 21-24) - Only ONE should be selected
  const hasRetainer = allText.includes('retainer');
  const hasHourly = allText.includes('hourly');
  const hasFlatFee = allText.includes('flat fee') || allText.includes('flatfee');
  const hasCommission = allText.includes('commission') || allText.includes('%');

  // Default to Commission if none specified or if percentage is found
  checkboxes.push({
    name: "Check Box 21",
    label: "Retainer Fee",
    expected: hasRetainer && !hasCommission
  });

  checkboxes.push({
    name: "Check Box 22",
    label: "Hourly Fee",
    expected: hasHourly && !hasCommission
  });

  checkboxes.push({
    name: "Check Box 23",
    label: "Flat Fee",
    expected: hasFlatFee && !hasCommission
  });

  checkboxes.push({
    name: "Check Box 24",
    label: "Commission",
    expected: hasCommission || (!hasRetainer && !hasHourly && !hasFlatFee)  // Default to commission
  });

  // Conflict of Interest (Check Box 28-30) - Can be multiple or none
  const hasDualAgent = allText.includes('dual agent') || allText.includes('dual-agent');
  const hasTransactionCoordinator = allText.includes('transaction coordinator');
  const hasTermination = allText.includes('terminate') || allText.includes('termination');

  checkboxes.push({
    name: "Check Box 28",
    label: "Agreement terminates for seller property",
    expected: hasTermination
  });

  checkboxes.push({
    name: "Check Box 29",
    label: "Dual agent",
    expected: hasDualAgent || (!hasTermination && !hasTransactionCoordinator)  // Default option
  });

  checkboxes.push({
    name: "Check Box 30",
    label: "Transaction coordinator",
    expected: hasTransactionCoordinator
  });

  return checkboxes;
}

// Check if frontend dist exists
const frontendDistPath = path.join(__dirname, '..', 'frontend', 'dist');
const isFrontendBuilt = await Bun.file(path.join(frontendDistPath, 'index.html')).exists();

let app = new Elysia()
  .use(cors())
  // Serve uploaded PDFs
  .use(staticPlugin({
    assets: path.join(__dirname, '..', 'uploads'),
    prefix: '/uploads'
  }));

// Define API routes first (they take precedence)
app = app.post('/api/upload', async ({ body }) => {
  try {
    const formData = body as any;
    const file = formData.pdf;

    // Get credentials from environment variables
    const cloudflareAccountId = process.env.CLOUDFLARE_ACCOUNT_ID;
    const cloudflareApiToken = process.env.CLOUDFLARE_API_TOKEN;

    console.log('Upload request received');
    console.log('File:', file ? 'Present' : 'Missing');
    console.log('Account ID:', cloudflareAccountId ? 'Configured' : 'Missing');
    console.log('API Token:', cloudflareApiToken ? 'Configured' : 'Missing');

    if (!file) {
      return { error: 'No PDF file provided' };
    }

    if (!cloudflareAccountId || !cloudflareApiToken) {
      return {
        error: 'Cloudflare credentials not configured. Please set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN in .env file'
      };
    }

    // Read PDF and create multiple copies to avoid "detached buffer" issue
    console.log('Starting PDF extraction...');
    const buffer = await file.arrayBuffer();
    console.log('Buffer size:', buffer.byteLength);

    // Create copies for different operations
    const bufferForAcroForm = buffer.slice(0);
    const bufferForText = buffer.slice(0);

    // Try AcroForm extraction first (for fillable PDFs like SSA-827)
    let extractedFields = await extractAcroFormFields(bufferForAcroForm);
    console.log('AcroForm fields extracted:', extractedFields.length);

    // If no AcroForm fields found, fallback to text extraction
    if (extractedFields.length === 0) {
      const text = await extractTextFromPDF(bufferForText, {
        accountId: cloudflareAccountId,
        apiToken: cloudflareApiToken
      });
      console.log('Text extracted, length:', text.length);
      console.log('Text preview:', text.substring(0, 200));

      // Try to extract fields WITH values (filled form)
      extractedFields = extractFieldsFromPDF(text);
      console.log('Text-based fields extracted:', extractedFields.length);
    }

    let fieldsWithData = extractedFields.filter(f => f.value && f.value.length > 0);

    // If no filled data, this is likely a BLANK TEMPLATE
    if (fieldsWithData.length === 0) {
      console.log('No filled data found. Extracting field names from blank template...');

      // Get field names - either from AcroForm fields or text extraction
      let fieldNames: string[];
      let documentText = '';

      // Always extract text for better field name detection
      // Use a fresh buffer copy
      const bufferForBlankTemplate = buffer.slice(0);
      documentText = await extractTextFromPDF(bufferForBlankTemplate, {
        accountId: cloudflareAccountId,
        apiToken: cloudflareApiToken
      });

      if (extractedFields.length > 0) {
        // We have AcroForm fields but names are generic ("Text Field")
        // Extract better field names from PDF text
        const textFieldNames = extractFieldNamesFromPDF(documentText);

        if (textFieldNames.length > 0) {
          // Use text-based field names (more readable)
          fieldNames = textFieldNames;
          console.log('Using text-extracted field names:', fieldNames.length, fieldNames);
        } else {
          // Fallback to AcroForm field names
          fieldNames = extractedFields.map(f => f.name).filter(n => n && n !== 'Text Field' && n !== 'Check Box');
          console.log('Using AcroForm field names:', fieldNames.length, fieldNames);
        }
      } else {
        // No AcroForm - extract from text (already extracted above)
        fieldNames = extractFieldNamesFromPDF(documentText);
        console.log('Field names extracted from text (no AcroForm):', fieldNames.length, fieldNames);
      }

      if (fieldNames.length === 0) {
        return {
          error: 'No form fields could be detected in PDF. Please upload a valid PDF form with labeled fields (e.g., "Name:", "Address:", etc.).'
        };
      }

      // Extract document type/title from first 500 characters
      const documentContext = documentText.substring(0, 500).trim();
      console.log('Document context:', documentContext.substring(0, 200));

      // Generate sample data for all fields using AI
      console.log('Generating sample data with AI for', fieldNames.length, 'fields...');
      fieldsWithData = await generateSampleDataWithAI(fieldNames, {
        accountId: cloudflareAccountId,
        apiToken: cloudflareApiToken
      }, documentContext);

      console.log('Sample data generated:', fieldsWithData.length, 'fields');
    } else {
      console.log('Using real data from filled PDF');
    }

    // Generate article using Workers AI (only use fields with data)
    const article = await generateArticle(fieldsWithData, {
      accountId: cloudflareAccountId,
      apiToken: cloudflareApiToken
    });

    // Save PDF file
    const scenarioId = Date.now().toString();
    const filename = `${scenarioId}.pdf`;
    const filepath = `./uploads/${filename}`;

    await Bun.write(filepath, buffer);

    // Generate checkbox expectations based on field data
    const checkboxExpectations = generateCheckboxExpectations(fieldsWithData);

    // Store scenario (only store fields with actual data)
    const scenarioData: ScenarioData = {
      id: scenarioId,
      fields: fieldsWithData,
      checkboxes: checkboxExpectations,
      article,
      pdfUrl: `/uploads/${filename}`
    };

    scenarios.set(scenarioId, scenarioData);

    // Log the ANSWER KEY for verification
    console.log('\n========================================');
    console.log('  ANSWER KEY (for verification)');
    console.log('========================================');
    console.log('Scenario ID:', scenarioId);
    console.log('Total fields:', fieldsWithData.length);
    console.log('Total checkboxes:', checkboxExpectations.length);
    console.log('----------------------------------------');
    console.log('TEXT FIELDS:');
    fieldsWithData.forEach((field, index) => {
      console.log(`${index + 1}. ${field.name}:`);
      console.log(`   → ${field.value}`);
    });
    console.log('----------------------------------------');
    console.log('CHECKBOXES:');
    checkboxExpectations.forEach((cb, index) => {
      const status = cb.expected ? '☑' : '☐';
      console.log(`${index + 1}. ${cb.label}: ${status} (${cb.expected ? 'CHECKED' : 'UNCHECKED'})`);
    });
    console.log('========================================\n');

    // C) Auto-save scenario as JSON file to exports folder
    // Add section info to each field for better understanding
    const fieldsWithSection = fieldsWithData.map(field => {
      const fnLower = field.name.toLowerCase();
      let section = 'Page 1 - General';
      let fieldType = 'text';

      // Determine section based on field name
      if (fnLower.includes('contract') || fnLower.includes('expiration')) {
        section = 'Page 1 - Header Info';
      } else if (fnLower.includes('brokerage') || fnLower.includes('broker') || fnLower.includes('supervisory')) {
        section = 'Page 1 - Broker Info';
      } else if (fnLower.includes('designated agent') || fnLower.includes('agent')) {
        section = fnLower.includes('signature') || fnLower === 'designated agent'
          ? 'Page 4 - Signature Section'
          : 'Page 1 - Agent Info';
      } else if (fnLower.includes('buyer')) {
        section = 'Page 1 - Buyer Info';
      } else if (fnLower.includes('address') && fnLower.includes('insert')) {
        section = 'Page 1 - Property Info';
      } else if (fnLower.includes('commission') || fnLower.includes('fee') || fnLower.includes('retainer') || fnLower.includes('hourly') || fnLower.includes('flat')) {
        section = 'Page 2 - Compensation Info';
      } else if (fnLower.includes('date') && field.value) {
        section = fnLower === 'date' ? 'Page 4 - Signature Section' : 'Page 1 - Header Info';
      }

      return {
        name: field.name,
        value: field.value,
        section,
        fieldType
      };
    });

    const checkboxesWithSection = checkboxExpectations.map(cb => ({
      ...cb,
      section: cb.name.includes('18') || cb.name.includes('19') ? 'Page 1 - Property Type' :
        cb.name.includes('21') || cb.name.includes('22') || cb.name.includes('23') || cb.name.includes('24') ? 'Page 2 - Payment Type' :
          'Page 3 - Conflict of Interest',
      fieldType: 'checkbox'
    }));

    const exportData = {
      scenarioId,
      narrative: article,
      answerKey: {
        textFields: fieldsWithSection,
        checkboxes: checkboxesWithSection
      },
      generatedAt: new Date().toISOString()
    };

    const exportsDir = './exports';
    const exportFilename = `scenario-${scenarioId}.json`;
    const exportPath = `${exportsDir}/${exportFilename}`;

    try {
      // Create exports directory if not exists
      await Bun.write(`${exportsDir}/.gitkeep`, '');
      await Bun.write(exportPath, JSON.stringify(exportData, null, 2));
      console.log(`📁 Scenario exported to: ${exportPath}`);
    } catch (exportError) {
      console.error('Failed to export scenario JSON:', exportError);
    }

    return {
      success: true,
      scenarioId,
      article,
      fields: fieldsWithData,
      checkboxes: checkboxExpectations,
      pdfUrl: scenarioData.pdfUrl
    };
  } catch (error: any) {
    console.error('Upload error:', error);
    return { error: error.message || 'Failed to process PDF' };
  }
})
  .get('/api/scenario/:id', ({ params }) => {
    const scenario = scenarios.get(params.id);
    if (!scenario) {
      return { error: 'Scenario not found' };
    }
    return scenario;
  })
  // B) API endpoint for exporting scenario as JSON
  .get('/api/scenario/:id/export', ({ params, set }) => {
    const scenario = scenarios.get(params.id);
    if (!scenario) {
      set.status = 404;
      return { error: 'Scenario not found' };
    }

    // Build export data structure
    const exportData = {
      scenarioId: scenario.id,
      narrative: scenario.article,
      fields: scenario.fields,
      generatedAt: new Date().toISOString()
    };

    // Set headers for JSON download
    set.headers['Content-Type'] = 'application/json';
    set.headers['Content-Disposition'] = `attachment; filename="scenario-${scenario.id}.json"`;

    return JSON.stringify(exportData, null, 2);
  })
  .post('/api/submit/:id', async ({ params, body }) => {
    try {
      const scenario = scenarios.get(params.id);
      if (!scenario) {
        return { error: 'Scenario not found' };
      }

      const formData = body as any;
      const file = formData.pdf;

      if (!file) {
        return { error: 'No PDF file provided' };
      }

      // Get credentials from environment
      const cloudflareAccountId = process.env.CLOUDFLARE_ACCOUNT_ID;
      const cloudflareApiToken = process.env.CLOUDFLARE_API_TOKEN;

      if (!cloudflareAccountId || !cloudflareApiToken) {
        return { error: 'Cloudflare credentials not configured' };
      }

      console.log('Analyzing submitted PDF...');
      const buffer = await file.arrayBuffer();

      // Create copies for different operations
      const bufferForAcroForm = buffer.slice(0);
      const bufferForText = buffer.slice(0);

      // Try AcroForm extraction first (most reliable for fillable PDFs)
      let submittedFields = await extractAcroFormFields(bufferForAcroForm);
      console.log('Submitted AcroForm fields extracted:', submittedFields.length);

      // Filter to only fields that have actual values
      let filledFields = submittedFields.filter(f => f.value && f.value.trim().length > 0);
      console.log('AcroForm fields with values:', filledFields.length);

      // If no AcroForm fields, fallback to text extraction
      // The improved extractFieldsFromPDF now filters out template text
      if (filledFields.length === 0) {
        console.log('No AcroForm data found, trying text extraction...');

        const text = await extractTextFromPDF(bufferForText, {
          accountId: cloudflareAccountId,
          apiToken: cloudflareApiToken
        });

        console.log('Submitted PDF text extracted, length:', text.length);
        submittedFields = extractFieldsFromPDF(text);
        console.log('Text-based fields extracted (after filtering):', submittedFields.length);

        // Re-filter for filled values
        filledFields = submittedFields.filter(f => f.value && f.value.trim().length > 0);
        console.log('Text fields with values:', filledFields.length);
      }

      // If still no data, try extracting annotations (FreeText, Stamp, etc.)
      if (filledFields.length === 0) {
        console.log('No text fields found, trying annotation extraction...');
        const bufferForAnnotations = buffer.slice(0);
        let annotationTexts = await extractAllAnnotations(bufferForAnnotations);

        // FILTER: Remove checkbox noise (Off, On, single digits, etc.)
        const noisePatterns = ['Off', 'On', 'Yes', 'No'];
        annotationTexts = annotationTexts.filter(text => {
          // Remove single digit values (likely checkbox/radio states)
          if (/^\d$/.test(text)) return false;
          // Remove checkbox state values
          if (noisePatterns.includes(text)) return false;
          // Remove very short values (less than 3 chars)
          if (text.length < 3) return false;
          return true;
        });

        if (annotationTexts.length > 0) {
          console.log('Found valid annotation texts (after noise filter):', annotationTexts.length);

          // Convert annotation texts to fields for comparison
          submittedFields = annotationTexts.map((text, i) => ({
            name: `UserInput_${i + 1}`,
            value: text
          }));
          filledFields = submittedFields;
        }
      }

      // If still no filled fields detected, return 0% score
      if (filledFields.length === 0) {
        console.log('No user-filled data detected in submitted PDF');

        // Build results showing all fields as not found
        const results = scenario.fields.map(f => ({
          field: f.name,
          expected: f.value,
          answer: '(not filled)',
          correct: false
        }));

        return {
          score: 0,
          total: scenario.fields.length,
          correct: 0,
          results,
          message: 'No filled form data detected. Make sure to save the PDF after filling (use "Save As" to flatten annotations).'
        };
      }

      // Collect all user-submitted values for AI comparison
      const allUserValues = filledFields.map(f => f.value).filter(v => v.length > 0);

      // Log the USER INPUT that was extracted from the filled PDF
      console.log('\n========================================');
      console.log('  USER INPUT (from filled PDF)');
      console.log('========================================');
      console.log('Total extracted values:', allUserValues.length);
      console.log('----------------------------------------');
      allUserValues.forEach((value, index) => {
        console.log(`${index + 1}. ${value}`);
      });
      console.log('========================================\n');

      // Helper function to normalize strings for comparison
      const normalize = (s: string) => s.toLowerCase()
        .replace(/[,.\-\/\\'"()]/g, ' ')  // Replace punctuation with space
        .replace(/\s+/g, ' ')              // Collapse multiple spaces
        .trim();

      // Helper function to check if two strings are similar
      const isSimilar = (a: string, b: string): boolean => {
        const normA = normalize(a);
        const normB = normalize(b);

        // Exact match after normalization
        if (normA === normB) return true;

        // One contains the other
        if (normA.includes(normB) || normB.includes(normA)) return true;

        // Word overlap check
        const wordsA = normA.split(' ').filter(w => w.length > 2);
        const wordsB = normB.split(' ').filter(w => w.length > 2);
        const commonWords = wordsA.filter(w => wordsB.includes(w));

        // If more than 50% of words match, consider similar
        if (wordsA.length > 0 && commonWords.length >= Math.min(wordsA.length, wordsB.length) * 0.5) {
          return true;
        }

        return false;
      };

      // AI-powered comparison
      let correctCount = 0;
      const results: Array<{ field: string; expected: string; answer: string; correct: boolean }> = [];

      // For each expected field, try to find a matching user value
      for (const expectedField of scenario.fields) {
        const expectedAnswer = (expectedField.value || '').trim();
        const fieldNameLower = expectedField.name.toLowerCase();

        // First, try exact field name match
        let submittedField = submittedFields.find(f => f.name === expectedField.name);
        let userAnswer = (submittedField?.value || '').trim();

        // If no exact match, search all user values using multiple strategies
        if (userAnswer.length === 0 && allUserValues.length > 0) {
          // Strategy 1: Direct similarity check
          let matchingValue = allUserValues.find(uv => isSimilar(uv, expectedAnswer));

          // Strategy 2: Field name keyword matching
          if (!matchingValue) {
            // Match by field type patterns
            if (fieldNameLower.includes('date') || fieldNameLower.includes('expiration')) {
              // Look for date-like values
              matchingValue = allUserValues.find(uv =>
                /\d{1,2}.*\d{4}/.test(uv) || /january|february|march|april|may|june|july|august|september|october|november|december/i.test(uv)
              );
            } else if (fieldNameLower.includes('email')) {
              // Look for email-like values
              matchingValue = allUserValues.find(uv => uv.includes('@'));
            } else if (fieldNameLower.includes('phone')) {
              // Look for phone-like values
              matchingValue = allUserValues.find(uv => /\(\d{3}\)|\d{3}[\-\s]\d{3}/.test(uv));
            } else if (fieldNameLower.includes('address') || fieldNameLower.includes('home')) {
              // Look for address-like values
              matchingValue = allUserValues.find(uv =>
                /\d+\s+[A-Za-z]/.test(uv) && (uv.includes(',') || /MI|OH|IL|IN/.test(uv))
              );
            } else if (fieldNameLower.includes('agent') || fieldNameLower.includes('broker') || fieldNameLower.includes('buyer')) {
              // Look for name-like values (not containing numbers, not an email)
              matchingValue = allUserValues.find(uv =>
                /^[A-Za-z\s\.]+$/.test(uv) && !uv.includes('@') && uv.split(' ').length >= 2
              );
            }
          }

          if (matchingValue) {
            userAnswer = matchingValue;
            // Remove from allUserValues to avoid reuse
            const idx = allUserValues.indexOf(matchingValue);
            if (idx > -1) allUserValues.splice(idx, 1);
          }
        }

        let isCorrect = false;

        // SPECIAL CASE: If expected is "None", "N/A", or similar, empty answer is correct
        const noneValues = ['none', 'n/a', 'na', 'not applicable', 'null', '-', 'received', 'complied'];
        const expectedLower = expectedAnswer.toLowerCase();
        if (noneValues.includes(expectedLower) && userAnswer.length === 0) {
          isCorrect = true;
          console.log(`Field: ${expectedField.name} | Expected: "${expectedAnswer}" | User: "(empty)" | AUTO-CORRECT (None/empty match)`);
        }
        // SKIP: If this is a section header field (descriptive text), skip validation
        else if (expectedAnswer.length > 50 || expectedAnswer.includes('will') || expectedAnswer.includes('agrees')) {
          // This is likely a template description, not user input
          isCorrect = true; // Auto-mark as correct (not a fillable field)
          console.log(`Field: ${expectedField.name} | SKIPPED (section description, not fillable)`);
        }
        else if (userAnswer.length > 0) {
          // Use AI to determine if answers match semantically
          const prompt = `You are a precise answer validator. Compare if two answers represent the same information.

Field: ${expectedField.name}
Expected Answer: ${expectedAnswer}
User Answer: ${userAnswer}

CRITICAL RULES - BE TOLERANT:
1. If both answers refer to the SAME person/thing/information, respond "CORRECT"
2. If answers are completely different or contradictory, respond "INCORRECT"

TOLERANCE GUIDELINES:
- Names: "Mr. John Doe" = "John Doe" = "Mr. John" = "J. Doe" (same person)
- Titles: Ignore titles like Mr., Ms., Mrs., Dr. when comparing names
- Middle names: "John Michael Doe" = "John Doe" (same person)
- Dates: "Jan 12, 1991" = "January 12, 1991" = "12/01/1991" = "1991-01-12" (same date)
- Abbreviations: "Apt" = "Apartment", "SG" = "Singapore", "St." = "Street"
- Addresses: Ignore minor formatting (commas, periods, abbreviations)
- Phone numbers: "+62 821 1234 5678" = "0821-1234-5678" = "08211234567" (same number)
- Property types: "☒ Apartment" = "Apartment" (checkbox vs text)
- Case: Ignore uppercase/lowercase differences

EXAMPLES:
Expected: "Mr. John Doe" | User: "John Doe" → CORRECT (same person)
Expected: "January 15, 1990" | User: "15/01/1990" → CORRECT (same date)
Expected: "Apartment" | User: "House" → INCORRECT (different types)
Expected: "2.5%" | User: "2.5" → CORRECT (same percentage, with or without % symbol)
Expected: "3%" | User: "3.0%" → CORRECT (same percentage value)

Respond with ONLY one word: "CORRECT" or "INCORRECT"`;

          try {
            const response = await fetch(
              `https://api.cloudflare.com/client/v4/accounts/${cloudflareAccountId}/ai/run/@cf/meta/llama-3.1-70b-instruct`,
              {
                method: 'POST',
                headers: {
                  'Authorization': `Bearer ${cloudflareApiToken}`,
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                  messages: [
                    { role: 'system', content: 'You are a precise validator. Respond only with "CORRECT" or "INCORRECT".' },
                    { role: 'user', content: prompt }
                  ],
                  max_tokens: 10
                })
              }
            );

            const result = await response.json();
            const aiResponse = (result.result?.response || '').trim().toUpperCase();
            // FIX: "INCORRECT" contains "CORRECT", so we need to check for "INCORRECT" first
            isCorrect = !aiResponse.includes('INCORRECT') && aiResponse.includes('CORRECT');

            console.log(`Field: ${expectedField.name} | Expected: "${expectedAnswer}" | User: "${userAnswer}" | AI: ${aiResponse} | Match: ${isCorrect}`);
          } catch (aiError) {
            console.error('AI validation error:', aiError);
            // Fallback to simple matching if AI fails
            const expectedLower = expectedAnswer.toLowerCase();
            const userLower = userAnswer.toLowerCase();
            isCorrect = userLower === expectedLower ||
              expectedLower.includes(userLower) ||
              userLower.includes(expectedLower);
          }
        }

        if (isCorrect) correctCount++;

        results.push({
          field: expectedField.name,
          expected: expectedField.value,
          answer: userAnswer || '(not found)',
          correct: isCorrect
        });
      }

      // === CHECKBOX VALIDATION ===
      const checkboxResults: { name: string; label: string; expected: boolean; actual: boolean; correct: boolean }[] = [];
      let checkboxCorrectCount = 0;

      // Extract checkbox states from submitted PDF
      const bufferForCheckboxes = buffer.slice(0);
      const userCheckboxes = await extractCheckboxFields(bufferForCheckboxes);

      console.log('\n----------------------------------------');
      console.log('CHECKBOX VALIDATION:');

      // Compare user checkboxes with expected
      for (const expectedCheckbox of scenario.checkboxes) {
        const userCheckbox = userCheckboxes.find(uc => uc.name === expectedCheckbox.name);
        const userValue = userCheckbox?.value ?? false;

        const isCheckboxCorrect = userValue === expectedCheckbox.expected;
        if (isCheckboxCorrect) checkboxCorrectCount++;

        const expectedSymbol = expectedCheckbox.expected ? '☑' : '☐';
        const actualSymbol = userValue ? '☑' : '☐';
        const resultSymbol = isCheckboxCorrect ? '✓' : '✗';

        console.log(`${resultSymbol} ${expectedCheckbox.label}: Expected ${expectedSymbol}, Got ${actualSymbol}`);

        checkboxResults.push({
          name: expectedCheckbox.name,
          label: expectedCheckbox.label,
          expected: expectedCheckbox.expected,
          actual: userValue,
          correct: isCheckboxCorrect
        });
      }

      console.log(`Checkbox Score: ${checkboxCorrectCount}/${scenario.checkboxes.length}`);
      console.log('========================================\n');

      // Calculate combined score (text fields + checkboxes)
      const totalItems = scenario.fields.length + scenario.checkboxes.length;
      const totalCorrect = correctCount + checkboxCorrectCount;
      const combinedScore = Math.round((totalCorrect / totalItems) * 100);

      // Get all values user filled in (for display purposes)
      const allSubmittedValues = filledFields.map(f => f.value);

      return {
        score: combinedScore,
        total: totalItems,
        correct: totalCorrect,
        results,
        checkboxResults,
        textFieldScore: {
          correct: correctCount,
          total: scenario.fields.length
        },
        checkboxScore: {
          correct: checkboxCorrectCount,
          total: scenario.checkboxes.length
        },
        submittedValues: allSubmittedValues  // All values user entered
      };
    } catch (error: any) {
      console.error('Submit error:', error);
      return { error: error.message || 'Failed to process submitted PDF' };
    }
  })
  .get('/api', () => {
    return { message: 'PDF Matching API is running' };
  });

// Serve frontend static files manually (more reliable than staticPlugin)
if (isFrontendBuilt) {
  console.log('✅ Serving frontend from:', frontendDistPath);

  // Serve index.html for root and any non-API routes (SPA fallback)
  app = app.get('/', async () => {
    const file = Bun.file(path.join(frontendDistPath, 'index.html'));
    return new Response(file, {
      headers: { 'Content-Type': 'text/html' }
    });
  });

  // Serve static assets
  app = app.get('/assets/*', async ({ params }) => {
    const filePath = path.join(frontendDistPath, 'assets', params['*']);
    const file = Bun.file(filePath);

    if (await file.exists()) {
      const ext = path.extname(filePath);
      const contentType = ext === '.js' ? 'application/javascript' :
        ext === '.css' ? 'text/css' :
          ext === '.json' ? 'application/json' :
            'application/octet-stream';

      return new Response(file, {
        headers: { 'Content-Type': contentType }
      });
    }

    return new Response('Not Found', { status: 404 });
  });

  // Serve other static files (favicon, vite.svg, etc)
  app = app.get('/:file', async ({ params }) => {
    const filename = params.file;

    // Skip API routes
    if (filename === 'api') return;

    const filePath = path.join(frontendDistPath, filename);
    const file = Bun.file(filePath);

    if (await file.exists()) {
      const ext = path.extname(filePath);
      const contentType = ext === '.svg' ? 'image/svg+xml' :
        ext === '.png' ? 'image/png' :
          ext === '.jpg' ? 'image/jpeg' :
            ext === '.css' ? 'text/css' :
              ext === '.js' ? 'application/javascript' :
                'application/octet-stream';

      return new Response(file, {
        headers: { 'Content-Type': contentType }
      });
    }

    // If file not found, return index.html for SPA routing
    const indexFile = Bun.file(path.join(frontendDistPath, 'index.html'));
    return new Response(indexFile, {
      headers: { 'Content-Type': 'text/html' }
    });
  });

} else {
  console.log('⚠️  Frontend not built. Run in development mode or build frontend first.');
  console.log('   Build command: cd frontend && bun run build');
  // Fallback root route
  app = app.get('/', () => {
    return {
      message: 'PDF Matching API is running',
      note: 'Frontend not built. Access API at /api endpoints or run: cd frontend && bun run build'
    };
  });
}

app.listen(3737);

console.log(`🦊 Elysia server is running at http://${app.server?.hostname}:${app.server?.port}`);

