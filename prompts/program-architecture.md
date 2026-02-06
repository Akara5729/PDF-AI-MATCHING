# 🏗️ Arsitektur Program: PDF Matching AI

## ✅ Program ini menggunakan: **Opsi B+ (Enhanced Local Web App)**

Lebih tepatnya, program ini menggunakan **Opsi B dengan fitur tambahan** yang lebih canggih dari standar Flask/FastAPI.

---

## 🎯 Arsitektur yang Digunakan

### **Backend: Elysia.js (TypeScript)**
```typescript
// Backend Stack:
- Framework: Elysia.js (modern, fast web framework untuk Bun)
- Runtime: Bun (bukan Node.js - lebih cepat)
- Port: 3737
- File: backend/server.ts
```

**Kenapa Elysia, bukan Flask/FastAPI?**
- ✅ TypeScript native (type-safe)
- ✅ Performa ultra cepat (built untuk Bun runtime)
- ✅ Auto-generated types
- ✅ Built-in CORS, static file serving
- ✅ Lebih modern dari Express.js

### **Frontend: Svelte + Vite**
```typescript
// Frontend Stack:
- Framework: Svelte (reactive UI framework)
- Build Tool: Vite (super fast HMR)
- Styling: TailwindCSS
- Port Dev: 5757
- Folder: frontend/
```

**Kenapa Svelte, bukan React/Vue?**
- ✅ Lebih ringan (compiled, no virtual DOM)
- ✅ Syntax lebih sederhana
- ✅ Performa lebih cepat
- ✅ Bundle size lebih kecil

---

## 🚀 Mode Operasi

Program ini punya **2 mode running**:

### **Mode 1: Development (Recommended untuk Development)**
```bash
# Via script
npm run dev
# atau
bun run dev
# atau
start.bat (pilih opsi 1)
```

**Karakteristik:**
- Frontend dev server: `http://localhost:5757` (hot reload ✨)
- Backend API server: `http://localhost:3737`
- **2 server terpisah berjalan bersamaan**
- Auto-reload saat edit code
- Perfect untuk development

**Proses:**
```
[Terminal 1] Backend (Elysia)  → localhost:3737
[Terminal 2] Frontend (Vite)   → localhost:5757
                                  ↓
                    Browser Auto-Refresh on Save
```

### **Mode 2: Production**
```bash
# Build frontend dulu
cd frontend && bun run build

# Start production server
bun run backend/server.ts
# atau
start.bat (pilih opsi 2)
```

**Karakteristik:**
- **Single server** di port `3737`
- Backend serve static files (frontend build)
- Optimized bundle, minified
- No hot reload (production build)
- Perfect untuk deploy/testing

**Proses:**
```
Backend (Elysia) → localhost:3737
    ├─ /api/*           → API endpoints
    └─ /*               → Static files (dari frontend/dist)
```

---

## 📊 Perbandingan dengan Opsi A & B Standar

| Aspek | Opsi A (Static HTML) | Opsi B (Flask/FastAPI) | **Opsi B+ (Program Ini)** |
|-------|---------------------|------------------------|---------------------------|
| **Backend** | ❌ Tidak ada | Flask/FastAPI (Python) | ✅ **Elysia.js (TypeScript)** |
| **Frontend** | Static HTML | Jinja2 templates | ✅ **Svelte + Vite** |
| **Runtime** | Browser only | Python | ✅ **Bun (ultra fast)** |
| **Upload PDF** | ❌ Manual | ✅ Via web UI | ✅ **Via web UI** |
| **Hot Reload** | ❌ | ❌ | ✅ **Yes (dev mode)** |
| **Type Safety** | ❌ | ⚠️ (optional) | ✅ **Full TypeScript** |
| **Performance** | ⭐⭐⭐ (static) | ⭐⭐ (Python) | ✅ **⭐⭐⭐⭐⭐ (Bun + Elysia)** |
| **Bundle Size** | Small | Medium | ✅ **Small (Svelte compiled)** |
| **Complexity** | Low | Medium | ⚠️ **Medium-High** |

---

## 🔧 Komponen Utama

### **1. Backend API (backend/server.ts)**

```typescript
// Endpoints yang tersedia:
POST /api/upload          // Upload PDF file
GET  /api/scenario/:id    // Get generated scenario
POST /api/validate        // Validate user answers
GET  /uploads/:filename   // Serve uploaded PDF files

// Static file serving (production mode)
GET  /*                   // Serve frontend/dist (jika build ada)
```

### **2. Frontend (frontend/src/)**

```
frontend/src/
├── App.svelte           // Main app component
├── components/
│   ├── Upload.svelte    // PDF upload UI
│   ├── Results.svelte   // Show AI-generated article
│   └── Match.svelte     // User answer form + validation
└── lib/
    └── api.ts           // API client (fetch wrapper)
```

### **3. Deployment Scripts**

```
start.bat       // Start server (Windows)
stop.bat        // Stop all servers
tunnel.bat      // Cloudflare tunnel (public access)
setup-env.bat   // Setup .env files
```

---

## 🌐 Flow Aplikasi

### **User Journey:**

```mermaid
sequenceDiagram
    participant User
    participant Frontend
    participant Backend
    participant CloudflareAI

    User->>Frontend: 1. Upload PDF file
    Frontend->>Backend: 2. POST /api/upload
    Backend->>Backend: 3. Extract PDF fields
    Backend->>CloudflareAI: 4. Generate article + sample data
    CloudflareAI-->>Backend: 5. AI response
    Backend-->>Frontend: 6. Return scenario + fields
    Frontend-->>User: 7. Show article
    User->>Frontend: 8. Fill form answers
    Frontend->>Backend: 9. POST /api/validate
    Backend->>Backend: 10. Compare answers
    Backend-->>Frontend: 11. Validation result
    Frontend-->>User: 12. Show match score
```

---

## 💡 Kenapa Pilih Arsitektur Ini?

### **Kelebihan:**

1. **✅ Full TypeScript**
   - Type safety di backend & frontend
   - Auto-completion di IDE
   - Catch error sebelum runtime

2. **✅ Performance Tinggi**
   - Bun runtime super cepat
   - Svelte compiled (no virtual DOM overhead)
   - Elysia optimized untuk speed

3. **✅ Modern Developer Experience**
   - Hot reload di development
   - Fast build time (Vite)
   - Clean code structure

4. **✅ Production Ready**
   - Single executable deployment
   - Optimized build
   - Static file serving built-in

### **Kekurangan:**

1. **⚠️ Kompleksitas Lebih Tinggi**
   - Perlu pahami TypeScript, Svelte, Elysia
   - Setup lebih rumit dari static HTML

2. **⚠️ Dependency Banyak**
   - Perlu install Bun runtime
   - Node modules cukup besar

3. **⚠️ Deployment Lebih Complex**
   - Butuh build step
   - Perlu configure server

---

## 📦 Deployment Options

### **Option 1: Local (Port 3737)**
```bash
bun run backend/server.ts
# Open: http://localhost:3737
```

### **Option 2: Docker**
```dockerfile
FROM oven/bun:latest
WORKDIR /app
COPY . .
RUN bun install
RUN cd frontend && bun run build
EXPOSE 3737
CMD ["bun", "run", "backend/server.ts"]
```

### **Option 3: Cloudflare Tunnel** (sudah built-in)
```bash
tunnel.bat
# Public URL: https://docu.platka.io
```

---

## 🎓 Kesimpulan

**Program ini = Opsi B++ (Enhanced Web App)**

```
❌ Bukan Opsi A (Static HTML report)
✅ Lebih dari Opsi B standar (Flask/FastAPI web app)
✅ Modern full-stack TypeScript app
✅ Development + Production mode
✅ Hot reload + optimized build
✅ Type-safe dari ujung ke ujung
```

**Perfect untuk:**
- ✅ Professional web application
- ✅ Scalable architecture
- ✅ Team collaboration (TypeScript)
- ✅ Future maintenance

**Terlalu complex untuk:**
- ❌ Simple one-time script
- ❌ Beginner programmer
- ❌ Quick prototype (gunakan Opsi A)

---

## 📚 Stack Summary

```yaml
Runtime:        Bun (not Node.js)
Backend:        Elysia.js + TypeScript
Frontend:       Svelte + Vite + TailwindCSS
PDF Processing: pdfjs-dist
AI Provider:    Cloudflare Workers AI (Llama 3.1 70B)
Deployment:     Local / Docker / Cloudflare Tunnel
```

---

Inilah mengapa program ini lebih sophisticated dari Flask/FastAPI biasa - menggunakan modern TypeScript stack dengan performa tinggi! 🚀
