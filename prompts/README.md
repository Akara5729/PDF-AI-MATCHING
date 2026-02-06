# 📝 Reusable Prompt Templates

Folder ini berisi **prompt templates yang dapat digunakan kembali** untuk berbagai AI provider (OpenAI, Anthropic, Cloudflare, Google AI, dll).

## 📁 Struktur File

```
prompts/
├── article-generation-prompt.md      # Prompt untuk generate artikel/story dari PDF
├── sample-data-generation-prompt.md  # Prompt untuk generate sample data
├── prompt-loader.ts                  # Helper utility untuk load dan proses prompt
└── README.md                         # Dokumentasi ini
```

---

## 🚀 Cara Menggunakan

### Option 1: Menggunakan Helper TypeScript (Recommended)

```typescript
import { loadArticleGenerationPrompt, loadSampleDataPrompt } from './prompts/prompt-loader';

// 1. Load Article Generation Prompt
const fields = [
  { name: "Buyer Name", value: "John Smith" },
  { name: "Contract Date", value: "February 4, 2026" }
];

const articlePrompt = loadArticleGenerationPrompt(fields);

// Kirim ke AI provider apapun
const response = await yourAIProvider.chat({
  messages: [
    { role: 'system', content: articlePrompt.systemMessage },
    { role: 'user', content: articlePrompt.userPromptTemplate }
  ]
});

// 2. Load Sample Data Prompt
const fieldNames = ["Buyer Name", "Contract Date", "Expiration Date"];
const dataPrompt = loadSampleDataPrompt(fieldNames, "Real Estate Contract");

const sampleData = await yourAIProvider.chat({
  messages: [
    { role: 'system', content: dataPrompt.systemMessage },
    { role: 'user', content: dataPrompt.userPromptTemplate }
  ]
});
```

### Option 2: Copy-Paste Manual dari File .md

1. Buka file `.md` yang sesuai (misal: `article-generation-prompt.md`)
2. Copy **System Message** dan **User Prompt Template**
3. Replace semua `{{VARIABLES}}` dengan nilai sebenarnya
4. Paste ke AI provider yang Anda gunakan

**Contoh:**
```typescript
// Baca manual dari file
const systemMessage = "You are a professional scenario writer...";
const userPrompt = `TODAY'S DATE: February 4, 2026 (Tuesday)
...
Contract Date: February 4, 2026
Buyer Name: John Smith
...`;

// Kirim ke AI
await openai.chat.completions.create({
  model: "gpt-4",
  messages: [
    { role: "system", content: systemMessage },
    { role: "user", content: userPrompt }
  ]
});
```

---

## 🔧 Integrasi dengan AI Provider

### OpenAI / ChatGPT
```typescript
import OpenAI from 'openai';
import { loadArticleGenerationPrompt } from './prompts/prompt-loader';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const prompt = loadArticleGenerationPrompt(fields);
const completion = await openai.chat.completions.create({
  model: "gpt-4",
  max_tokens: 2048,
  messages: [
    { role: "system", content: prompt.systemMessage },
    { role: "user", content: prompt.userPromptTemplate }
  ]
});

const article = completion.choices[0].message.content;
```

### Anthropic Claude
```typescript
import Anthropic from '@anthropic-ai/sdk';
import { loadArticleGenerationPrompt } from './prompts/prompt-loader';

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const prompt = loadArticleGenerationPrompt(fields);
const message = await anthropic.messages.create({
  model: "claude-3-5-sonnet-20241022",
  max_tokens: 2048,
  system: prompt.systemMessage,
  messages: [
    { role: "user", content: prompt.userPromptTemplate }
  ]
});

const article = message.content[0].text;
```

### Cloudflare Workers AI
```typescript
import { loadArticleGenerationPrompt } from './prompts/prompt-loader';

const prompt = loadArticleGenerationPrompt(fields);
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
const article = result.result?.response;
```

### Google Gemini
```typescript
import { GoogleGenerativeAI } from '@google/generative-ai';
import { loadArticleGenerationPrompt } from './prompts/prompt-loader';

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-pro" });

const prompt = loadArticleGenerationPrompt(fields);
const fullPrompt = `${prompt.systemMessage}\n\n${prompt.userPromptTemplate}`;

const result = await model.generateContent(fullPrompt);
const article = result.response.text();
```

---

## ✨ Keuntungan Menggunakan Template Ini

1. **✅ Konsisten** - Output sama di berbagai AI provider
2. **✅ Reusable** - Bisa dipakai di project lain tanpa copy-paste code
3. **✅ Mudah di-update** - Edit satu file `.md`, semua project terpengaruh
4. **✅ Version Control** - Mudah tracking perubahan prompt
5. **✅ Provider Agnostic** - Tidak terikat dengan satu AI provider saja

---

## 📝 Cara Menambahkan Prompt Baru

1. Buat file `.md` baru di folder `prompts/`
2. Ikuti format yang sama:
   ```markdown
   ## System Message
   Your system message here
   
   ## User Prompt Template
   ```
   Your prompt with {{VARIABLES}}
   ```
   ```

3. Tambahkan fungsi loader di `prompt-loader.ts`:
   ```typescript
   export function loadYourNewPrompt(params) {
     return loadPromptTemplate('your-new-prompt', {
       VARIABLE1: value1,
       VARIABLE2: value2
     });
   }
   ```

---

## 🔍 Variables yang Tersedia

### Semua Prompt:
- `{{TODAY_DATE}}` - Tanggal hari ini (e.g., "February 4, 2026")
- `{{DAY_OF_WEEK}}` - Hari dalam minggu (e.g., "Tuesday")

### Article Generation:
- `{{FIELDS_LIST}}` - List field dari PDF (format: "name: value")

### Sample Data Generation:
- `{{DOCUMENT_CONTEXT}}` - Deskripsi tipe dokumen
- `{{FIELDS_LIST}}` - List nama field (comma-separated)

---

## 🆘 Troubleshooting

**Q: AI tidak mengikuti format yang diminta?**
- Pastikan Anda menggunakan model yang cukup besar (GPT-4, Claude 3, Llama 70B+)
- Tambahkan `temperature: 0.7` untuk output yang lebih konsisten

**Q: Output berbeda antar AI provider?**
- Sesuaikan `max_tokens` dan `temperature` di setiap provider
- Beberapa model perlu instruksi lebih eksplisit

**Q: Bagaimana cara menambahkan variable baru?**
- Edit file `.md` dan tambahkan `{{VARIABLE_NAME}}`
- Update fungsi loader di `prompt-loader.ts` untuk inject nilai variable

---

## 📄 License
Template ini bebas digunakan untuk project apapun.
