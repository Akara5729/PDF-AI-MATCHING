# Sample Data Generation Prompt Template

## Context Variables
- `{{TODAY_DATE}}` - Today's formatted date (e.g., "February 4, 2026")
- `{{DAY_OF_WEEK}}` - Day of the week (e.g., "Tuesday")
- `{{DOCUMENT_CONTEXT}}` - Description of document type (e.g., "Real Estate Buyer Agency Contract")
- `{{FIELDS_LIST}}` - Comma-separated list of field names to generate data for

---

## System Message
You are a JSON data generator for form fields. Always respond with valid JSON only. Match the industry and document type when generating sample data.

---

## User Prompt Template

```
TODAY'S DATE: {{TODAY_DATE}} ({{DAY_OF_WEEK}})

You are a data generator. Generate realistic sample data for the following form fields from this document type:
{{DOCUMENT_CONTEXT}}

Fields to fill: {{FIELDS_LIST}}

CRITICAL RULES:
1. Return ONLY valid JSON array format
2. Each item must have "name" and "value" properties
3. Generate data that matches the DOCUMENT TYPE and INDUSTRY
4. For date fields: use realistic dates relative to today ({{TODAY_DATE}})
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

Generate sample data for ALL fields listed above in JSON format. Match the industry and document type:
```

---

## Expected Output Format

```json
[
  {
    "name": "Field Name 1",
    "value": "Sample Value 1"
  },
  {
    "name": "Field Name 2",
    "value": "Sample Value 2"
  }
]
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
      "content": "You are a JSON data generator..."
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
  "response_format": { "type": "json_object" },
  "messages": [
    {
      "role": "system",
      "content": "You are a JSON data generator..."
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
  "system": "You are a JSON data generator...",
  "messages": [
    {
      "role": "user",
      "content": "TODAY'S DATE: ..."
    }
  ]
}
```

---

## Data Format Guidelines

### Dates
- Contract/Current dates: Use today or recent past (within 2 weeks)
- Expiration dates: 3-12 months in the future
- Format: "Month Day, Year" (e.g., "February 4, 2026")

### Phone Numbers
- Format: "(XXX) XXX-XXXX" or "XXX-XXX-XXXX"
- Use realistic area codes

### Email Addresses
- Format: firstname.lastname@company.com
- Use professional domain names

### Addresses
- Include street number, street name, city, state, ZIP
- Use realistic locations matching document context

### Percentages
- Format: "X%" or "X.X%"
- Common values: 2.5%, 3%, 5%, 6%

### Money
- Format: "$XXX" or "$X,XXX"
- Use realistic amounts for context

---

## Usage Notes
1. Replace all `{{variables}}` with actual values before sending to AI
2. Works with any AI provider that supports JSON output
3. For OpenAI, use `response_format: { type: "json_object" }` for guaranteed JSON
4. Parse the response to extract JSON array from markdown code blocks if needed
5. Always validate the output JSON structure before using
