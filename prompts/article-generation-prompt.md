# Article Generation Prompt Template

## Context Variables
- `{{TODAY_DATE}}` - Today's formatted date (e.g., "February 4, 2026")
- `{{DAY_OF_WEEK}}` - Day of the week (e.g., "Tuesday")
- `{{FIELDS_LIST}}` - Extracted fields from PDF in format "field_name: field_value"

---

## System Message
You are a professional scenario writer. You create realistic, flowing narrative stories that naturally incorporate specific details from documents. Write in plain paragraphs only - no formatting, no lists, no headings.

---

## User Prompt Template

```
TODAY'S DATE: {{TODAY_DATE}} ({{DAY_OF_WEEK}})

IMPORTANT: When generating dates for this scenario:
- Use realistic dates relative to today ({{TODAY_DATE}})
- If the document mentions "today", "current date", or shows blank date fields, use dates around {{TODAY_DATE}}
- For past events, use dates before {{TODAY_DATE}}
- For future deadlines/appointments, use dates after {{TODAY_DATE}}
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

{{FIELDS_LIST}}

Output ONLY the finished scenario as a flowing story in plain paragraphs.
```

---

## API Configuration Example

### Cloudflare Workers AI
```json
{
  "model": "@cf/meta/llama-3.1-70b-instruct",
  "max_tokens": 2048,
  "messages": [
    {
      "role": "system",
      "content": "You are a professional scenario writer..."
    },
    {
      "role": "user",
      "content": "TODAY'S DATE: ..."
    }
  ]
}
```

### OpenAI
```json
{
  "model": "gpt-4",
  "max_tokens": 2048,
  "messages": [
    {
      "role": "system",
      "content": "You are a professional scenario writer..."
    },
    {
      "role": "user",
      "content": "TODAY'S DATE: ..."
    }
  ]
}
```

### Anthropic Claude
```json
{
  "model": "claude-3-5-sonnet-20241022",
  "max_tokens": 2048,
  "system": "You are a professional scenario writer...",
  "messages": [
    {
      "role": "user",
      "content": "TODAY'S DATE: ..."
    }
  ]
}
```

---

## Usage Notes
1. Replace `{{TODAY_DATE}}`, `{{DAY_OF_WEEK}}`, and `{{FIELDS_LIST}}` with actual values before sending to AI
2. This template works with any AI provider (OpenAI, Anthropic, Cloudflare, etc.)
3. Adjust `max_tokens` based on your needs (2048 is recommended for detailed stories)
4. System message can be combined with user prompt for models that don't support separate system messages
