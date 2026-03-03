#  PDF Form Validation with AI Semantic Matching

![PDF Form Validation](https://img.shields.io/badge/Status-Active-brightgreen)
![Tech Stack](https://img.shields.io/badge/Tech-Bun_|_Elysia_|_Svelte_|_Cloudflare_AI-blue)

A web-based application designed to simulate and validate the process of filling out legal PDF forms (such as Real Estate Contracts). The system uses Artificial Intelligence to generate unlimited training scenarios and provides instant, objective, and semantic-based feedback on the user's input.

## 🌟 Features

*   **AI Scenario Generation**: Dynamically creates unique, realistic narratives and extracts expected answers using Cloudflare Workers AI (Llama-3).
*   **Semantic Validation**: Validates user input contextually rather than using exact string matching. For example: `3.0` = `3.0%`, or `Mr. John Doe` = `John Doe`.
*   **Checkbox Detection**: Accurately extracts and validates complex checkbox arrays in PDF forms (e.g., assessing which fee structure or property type is selected).
*   **Real-time Scoring & Feedback**: Provides an interactive UI showing which fields are correct/incorrect, along with sub-scores for text fields and checkboxes.
*   **Export JSON Scenarios**: Allows exporting generated scenarios and answer keys into JSON format for documentation and future use.

## 🛠️ Tech Stack

### Frontend
- **Framework**: [Svelte](https://svelte.dev/)
- **Build Tool**: [Vite](https://vitejs.dev/)
- **Styling**: Tailwind CSS
- **PDF Rendering**: PDF.js

### Backend
- **Runtime**: [Bun](https://bun.sh/)
- **Framework**: [Elysia](https://elysiajs.com/)
- **PDF Processing**: `pdfjs-dist`
- **AI Integration**: Cloudflare Workers AI `@cloudflare/ai`

## 🚀 Quick Start

### Prerequisites
- Install [Bun](https://bun.sh/) v1.0 or higher
- Obtain Cloudflare Account ID and API Token (for Workers AI access)

### 1. Clone & Setup
Clone the repository to your local machine:
```bash
git clone https://github.com/Akara5729/PDF-AI-MATCHING.git
cd PDF-AI-MATCHING
```

### 2. Environment Variables
Copy the example environment file and fill in your credentials from Cloudflare:
```bash
cp .env.example .env
```
In your `.env` file, configure:
```env
CLOUDFLARE_ACCOUNT_ID=your_account_id_here
CLOUDFLARE_API_TOKEN=your_api_token_here
```

### 3. Install Dependencies
```bash
# Install root dependencies
bun install

# Install backend dependencies
cd backend
bun install

# Install frontend dependencies
cd ../frontend
bun install
```

### 4. Running the Application

You can start both the frontend and backend concurrently.

**Start Backend (Port 3737):**
```bash
cd backend
bun run server.ts
```

**Start Frontend (Port 5757):**
```bash
cd frontend
bun run dev
```

Open your browser and navigate to `http://localhost:5757`.

## 📖 How to Use

1. **Upload a blank PDF form** (e.g., standard Real Estate Buyer Agency Contract) via the web interface.
2. **Read the generated scenario** which provides a cohesive narrative of a client's situation.
3. **Fill out the PDF** directly in your browser, interpreting the narrative correctly.
4. **Submit for validation**. The AI will parse your input and calculate a score based on how accurately you identified names, dates, percentages, and selected the correct checkboxes.
5. Review the **Results Dashboard** to see exact comparisons of your input versus the expected correctly formatted answer.

## 📝 License

This project is open-source and available under the [MIT License](LICENSE).
