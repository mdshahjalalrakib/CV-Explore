# CV-Explore — ATS CV Analyzer, CV Builder & Job Portal

A responsive, dynamic website: users upload a CV to check whether it is ATS friendly, fix the mistakes, build a CV from templates, search jobs, get their CV customized by experts, sign up / sign in and contact the team.

**Frontend:** HTML, CSS, Tailwind CSS (Play CDN), JavaScript (vanilla)
**Backend:** Node.js, Express, MongoDB (Mongoose), JWT auth

---

## 1. Folder structure

```
cv-explore/
├── frontend/
│   ├── index.html          Home + ATS CV checker (upload, score, fix, re-check)
│   ├── templates.html      CV Template gallery (filters: category, color, photo, columns)
│   ├── builder.html        CV Builder (live preview, autosave, save to account, PDF)
│   ├── jobs.html           Find Job (search, filters, pagination, save, apply)
│   ├── pricing.html        Pricing (monthly / quarterly / yearly, checkout)
│   ├── contact.html        Contact form
│   ├── expert.html         Expert pool + expert CV customization request
│   ├── signin.html         Sign In (+ forgot password)
│   ├── signup.html         Sign Up (validation, password strength)
│   ├── dashboard.html      User dashboard (CVs, ATS history, jobs, requests, settings)
│   └── assets/
│       ├── css/style.css           All custom CSS (brand colors, components, CV layouts)
│       ├── img/logo.png, favicon.png
│       └── js/
│           ├── tailwind.config.js  Tailwind theme (navy #0b2e6b + orange #ff6a00)
│           ├── config.js           API URL setting
│           ├── data.js             Sample data (offline fallback)
│           ├── main.js             Navbar, footer, auth, API helper, toast, FAQ, modals
│           ├── ats-engine.js       ATS analyzer (25+ checks, scoring, auto-fix)
│           ├── cv-render.js        Renders a CV in 5 layouts
│           └── home.js, templates.js, builder.js, jobs.js, pricing.js,
│               contact.js, expert.js, auth.js, dashboard.js   (one per page)
└── backend/
    ├── server.js           Express app (also serves the frontend)
    ├── .env.example        Environment variables
    ├── config/db.js
    ├── models/             User, Job, Application, Resume, Analysis, Template,
    │                       Expert, ExpertRequest, Contact, Subscription
    ├── routes/             auth, users, ats, jobs, resumes, experts, misc
    ├── middleware/         auth (JWT), upload (multer), error handling
    ├── utils/              atsEngine.js (copy of frontend engine), parseCv.js (PDF/DOCX → text)
    ├── seed/               sample data + seed script
    └── uploads/            CVs uploaded for expert requests
```

## 2. How CSS / JS are linked

Every page links its files in `<head>`, in this order:

```html
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">
<script src="https://cdn.tailwindcss.com"></script>
<script src="assets/js/tailwind.config.js"></script>
<link rel="stylesheet" href="assets/css/style.css">
<script src="assets/js/config.js" defer></script>
<script src="assets/js/data.js" defer></script>
<script src="assets/js/main.js" defer></script>
<script src="assets/js/<page>.js" defer></script>
```

`defer` makes scripts run after the HTML is parsed, so they can stay in `<head>`.
The navbar and footer are injected by `main.js` into `<div id="site-header">` and `<div id="site-footer">`, so you edit them in one place.

## 3. Run it

**Requirements:** Node.js 18+ and MongoDB (local install or a free MongoDB Atlas cluster).

```bash
cd backend
npm install
cp .env.example .env        # Windows: copy .env.example .env
# edit .env → set MONGO_URI and a long random JWT_SECRET
npm start                   # or: npm run dev  (auto-restart with nodemon)
```

Open **http://localhost:5000**. The backend serves the frontend too.
On first start it adds sample jobs, templates and experts automatically (`AUTO_SEED=true`).

Other commands:

```bash
npm run seed -- --fresh                               # reset sample jobs/templates/experts
npm run seed -- --admin admin@example.com 'Pass12345' # create an admin (can add/edit jobs via API)
```

**Frontend only (without backend):** open `frontend/index.html` with VS Code Live Server.
The ATS checker still works in the browser (it reads PDF/DOCX with pdf.js / mammoth), and jobs, templates and experts use the sample data. Sign in/up, saving CVs, applying and contact need the backend.
When the page is opened from Live Server (port 5500), API calls go to `http://localhost:5000/api` automatically (see `config.js`).

## 4. Main API endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/register`, `/api/auth/login` | Sign up / sign in (returns JWT) |
| GET | `/api/auth/me` | Current user |
| POST | `/api/ats/analyze` | Upload CV (`cv` file + `jobDescription`) → score & report |
| POST | `/api/ats/analyze-text` | Analyze pasted text |
| GET/DELETE | `/api/ats/analyses[/:id]` | ATS history (signed in) |
| GET | `/api/jobs?q=&location=&category=&type=&workMode=&experience=&verified=&sort=&page=` | Job search |
| POST | `/api/jobs/:id/save`, `/api/jobs/:id/apply` | Save / apply (signed in) |
| CRUD | `/api/resumes` | Saved CVs from the builder |
| GET | `/api/templates`, `/api/experts`, `/api/plans` | Dynamic content |
| POST | `/api/expert-requests` | Expert customization request (multipart, CV file) |
| POST | `/api/subscriptions` | Choose a plan (demo checkout) |
| POST | `/api/contact` | Contact form |
| GET | `/api/users/me/dashboard` | Everything for the dashboard |

## 5. Notes for production

- **Tailwind:** the Play CDN is great for development. For production, build a CSS file with the Tailwind CLI (`npx tailwindcss -i input.css -o assets/css/tailwind.css --minify`, content: `./**/*.html, ./assets/js/**/*.js`) and link it instead of the CDN script.
- **Payments:** `/api/subscriptions` activates the plan without charging. Connect SSLCommerz / bKash PGW / Stripe in `backend/routes/misc.js`.
- **Social login & reCAPTCHA:** the Google/Facebook/LinkedIn buttons and the "I'm not a robot" box are placeholders. Add OAuth (e.g. Passport.js) and Google reCAPTCHA keys to enable them.
- **Forgot password:** returns a message only. Add an email service (e.g. Nodemailer) to send reset links.
- **ATS engine:** `frontend/assets/js/ats-engine.js` and `backend/utils/atsEngine.js` are the same file. If you change one, copy it to the other. Same for `data.js` ↔ `backend/seed/data.js`.
- Sample jobs, companies and experts are fictional demo data. Replace them with real data before launch.
- Set `NODE_ENV=production` and `CLIENT_ORIGINS` to your domain when deploying.
