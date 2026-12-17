# 📄 AI-Powered Resume Analyzer

AI-Powered Resume Analyzer is a full-stack serverless web application that helps users analyze PDF resumes against job descriptions, check ATS compatibility scores, rewrite weak bullet points, generate tailored cover letters, and prepare for interviews in one place.

---

## 🚀 Features

- 🔐 Serverless User Authentication (`Puter.js`)
- 📤 Drag-and-Drop PDF Resume Upload & Cloud Storage (`puter.fs`)
- 🖼️ Automatic Page-1 Resume Thumbnail Preview (`PDF.js`)
- 🎯 AI ATS Scoring & Missing Keyword Gap Analysis
- ✨ AI Bullet-Point Rewriter ("Fix My Resume") with One-Click Copy
- ✉️ Tailored Cover Letter Generator (Professional, Enthusiastic & Concise Tones)
- 🎤 AI Mock Interview Prep Questions with STAR Talking Points
- 📊 Application & Resume History Dashboard (`puter.kv`)
- 📥 Exportable Feedback Reports (Markdown `.md` & Print-Ready PDF)
- ⚡ Fast Frontend with React 19 + React Router v7 + Vite

---

## 🛠️ Tech Stack

### Frontend

- React.js (React 19 + TypeScript)
- React Router v7
- Tailwind CSS v4
- Lucide React
- PDF.js (`pdfjs-dist`)

### Serverless Backend & AI (`Puter.js`)

- `puter.auth` (Authentication & User Session Management)
- `puter.fs` (Cloud Storage for Resumes & PNG Thumbnails)
- `puter.ai.chat` (LLM-Powered ATS Analysis, Bullet Rewriting, Cover Letters & Interview Prep)
- `puter.kv` (Persistent Key-Value Store for Application History)

---

## 📂 Project Structure

```text
ai-resume-analyzer/
│
├── app/
│   ├── components/
│   │   ├── AnalysisResults.tsx     # Score gauge, accordions, bullet rewriter, cover letter & interview prep
│   │   ├── AuthGuard.tsx           # Protects workspace routes behind Puter sign-in
│   │   ├── Navbar.tsx              # Sticky navigation bar with live saved history badge
│   │   └── ResumeUploader.tsx      # Drag-and-drop PDF uploader with page-1 preview
│   ├── context/
│   │   └── PuterAuthContext.tsx    # Global auth state & session persistence
│   ├── lib/
│   │   ├── pdf.ts                  # Client-side PDF text extraction & canvas preview renderer
│   │   └── puter.ts                # SSR-safe Puter.js wrapper (Auth, FS, KV, AI Chat)
│   ├── routes/
│   │   ├── home.tsx                # Main two-column Resume Analysis Workspace
│   │   └── history.tsx             # Persistent Application & Resume History Dashboard
│   ├── app.css                     # Tailwind CSS v4 & print-export media rules
│   ├── root.tsx                    # Root layout wrapped in PuterAuthProvider
│   └── routes.ts                   # React Router v7 route definitions
│
├── screenshots/                    # Application UI screenshots
├── package.json
├── vite.config.ts
└── README.md
```

---

## ⚙️ Installation & Setup

### 🔹 Clone the repository

```bash
git clone [https://github.com/vinayphanse888/ai-resume-analyzer.git](https://github.com/vinayphanse888/ai-resume-analyzer.git)
cd ai-resume-analyzer
```

---

### 🔹 Frontend & App Setup

```bash
npm install
npm run dev
```

---

## 🔐 Environment Variables (.env)

No `.env` file or external API keys are required! Authentication, cloud storage, key-value history persistence, and AI inference run serverlessly through **Puter.js** once the user signs in with a free Puter account.

---

## 📸 Screenshots

### 🔐 Sign-In & Auth Guard

![Sign-In](./screenshots/auth-guard.png)

### 📤 Resume Upload & Target Job Workspace

![Workspace Upload](./screenshots/workspace-upload.png)

### 🎯 ATS Score & Keyword Gap Analysis

![ATS Analysis](./screenshots/ats-analysis.png)

### ✨ AI Bullet-Point Rewriter ("Fix My Resume")

![Bullet Rewriter](./screenshots/bullet-rewriter.png)

### ✉️ Tailored Cover Letter & AI Mock Interview Prep

![Cover Letter and Interview Prep](./screenshots/cover-letter-interview.png)

### 📊 Application & Resume History Dashboard

![History Dashboard](./screenshots/history-dashboard.png)

---

## 📌 How It Works

1. User signs in with their Puter account via `puter.auth`
2. User uploads a PDF resume; `pdfjs-dist` extracts the text and renders a page-1 PNG thumbnail
3. Both the PDF and preview image are stored in the user's Puter cloud drive (`/resumes`) via `puter.fs`
4. User enters the target Job Title, Company Name, and Job Description
5. `puter.ai.chat` evaluates the resume and returns structured ATS scores, missing keywords, and improvement tips
6. Evaluation history is saved in `puter.kv` so users can track applications, rewrite bullets, generate cover letters, prep for interviews, or export reports anytime

---

## 🔥 Future Improvements

- ⭐ Side-by-Side Resume Version Comparison
- ⭐ Direct LinkedIn Job URL Auto-Import
- ⭐ Interactive Voice Mock Interview Mode
- ⭐ Custom Resume Template Builder & PDF Export
- ⭐ Multi-Language Resume & Cover Letter Support

---

## 👨‍💻 Author

**Vinay Phanse**