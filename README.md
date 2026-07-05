# Job Auto-Bidding SaaS

A full-stack application for automated job application bidding with AI-powered resume tailoring and cover letter generation.

## Tech Stack

- **Frontend**: Next.js 14 (TypeScript, App Router, React Server Components)
- **Backend**: Nest.js (TypeScript, REST API)
- **Database**: MongoDB (Mongoose)
- **Authentication**: JWT-based (email + password)
- **AI**: OpenAI GPT-5.1 and GPT-5-mini
- **File Processing**: mammoth (docx parsing), docxtemplater (docx generation)

## Features

- User authentication (login-only, no self-registration)
- Resume upload (original + template with placeholders)
- Job description parsing using AI
- Automated resume tailoring based on job requirements
- Cover letter generation
- ATS (Applicant Tracking System) scoring
- Company information extraction and duplicate detection
- Bid management with filtering and response tracking
- Dashboard with statistics

## Project Structure

```
next-nest/
├── backend/          # Nest.js backend
│   ├── src/
│   │   ├── auth/     # Authentication module
│   │   ├── users/    # User management
│   │   ├── files/    # File upload and processing
│   │   ├── openai/   # OpenAI integration
│   │   ├── bids/     # Bid management
│   │   ├── companies/# Company management
│   │   └── scripts/  # Admin scripts
│   └── package.json
├── frontend/         # Next.js frontend
│   ├── app/          # App Router pages
│   │   ├── login/
│   │   ├── dashboard/
│   │   ├── settings/
│   │   ├── bids/
│   │   └── ...
│   └── package.json
└── README.md
```

## Setup Instructions

### Prerequisites

- Node.js 18+ and npm
- MongoDB (local or cloud instance)
- OpenAI API key

### Backend Setup

1. Navigate to the backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file in the backend directory:
```env
MONGODB_URI=mongodb://localhost:27017/job-bidding
JWT_SECRET=your-secret-key-change-in-production
JWT_EXPIRES_IN=7d
OPENAI_API_KEY=your-openai-api-key
UPLOAD_DIR=./uploads
GENERATED_DIR=./generated
PORT=3001
NODE_ENV=development
FRONTEND_URL=http://localhost:3000
```

4. Start the backend server:
```bash
npm run start:dev
```

The backend will run on `http://localhost:3001`

### Frontend Setup

1. Navigate to the frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env.local` file in the frontend directory:
```env
NEXT_PUBLIC_API_URL=http://localhost:3001
```

4. Start the development server:
```bash
npm run dev
```

The frontend will run on `http://localhost:3000`

### Creating a User

Users must be created via the admin script (no self-registration):

```bash
cd backend
npm run create-user <email> <password>
```

Example:
```bash
npm run create-user user@example.com mypassword123
```

## Usage

### 1. Login

Navigate to `http://localhost:3000/login` and enter your credentials.

### 2. Upload Resumes

Go to **Settings** and upload:
- **Original Resume**: Your actual resume (.docx format)
- **Template Resume**: A template with placeholders like:
  - `[[summary]]`
  - `[[role_1]]`, `[[role_2]]`, etc.
  - `[[experience_1]]`, `[[experience_2]]`, etc.
  - `[[project_title_1]]`, `[[project_description_1]]`, etc.
  - `[[language_framework_skills]]`
  - `[[database_or_library_skills]]`
  - `[[cloud_infrastructure_skills]]`
  - `[[api_skills]]`
  - `[[devops_skills]]`

### 3. Create a Bid

1. Go to **New Bid**
2. Enter:
   - Job URL (optional)
   - Company URL (optional)
   - Job description text (required)
3. Click **Create Bid**

The system will:
- Parse the job description
- Extract company information (if URL provided)
- Check for duplicate applications
- Tailor your resume to match the job
- Generate a personalized cover letter
- Calculate an ATS score

### 4. View and Manage Bids

- View all bids on the **Bids** page
- Filter by response status
- Toggle "Got Response" checkbox
- Download tailored resumes
- Copy cover letters

### 5. Dashboard

View statistics including:
- Total bids
- Number of responses
- Unique companies applied to
- Average ATS score

## API Endpoints

### Authentication
- `POST /auth/login` - Login with email and password

### Users
- `GET /users/settings` - Get user settings
- `POST /users/settings/resume` - Upload resume (original or template)

### Bids
- `POST /bids` - Create a new bid
- `GET /bids` - Get all bids (with optional `responded` filter)
- `GET /bids/:id` - Get a specific bid
- `GET /bids/dashboard` - Get dashboard statistics
- `GET /bids/check-duplicate` - Check for duplicate company applications
- `PATCH /bids/:id/toggle-responded` - Toggle response status

### Files
- `POST /files/upload` - Upload a file
- `GET /files/download/*` - Download a file

## Resume Generation Rules

The AI follows these rules when tailoring resumes:

- **Natural Language**: All output looks human-written, no robotic repetition
- **Experience Bullets**: Arrays of bullet strings per role (variable counts)
- **No Fake Metrics**: Avoids made-up percentages like "increased performance by 30%"
- **Neutral Verbs**: Prefers "worked on", "implemented", "collaborated" over "led", "took ownership"
- **Skills Format**: Comma-separated, capitalized/CamelCase (e.g., React, Next.js, ASP.NET Core)
- **Projects**: Short title + 2-3 sentence description
- **Summary**: 3-4 sentences max, uses job title wording
- **Job-Aware Categories**: Only populates relevant skill categories for the role
- **ATS Friendly**: Includes important keywords from job posting when they match skills

## OpenAI Models

- **GPT-5.1** (with reasoning):
  - Job parsing
  - Resume tailoring
  - Cover letter generation
  - Company info extraction
  - Reasoning effort: `low` to `medium`
  - Prompt caching: `24h` for stable system prompts

- **GPT-5-mini** (no reasoning):
  - ATS scoring
  - Lightweight classification
  - Reasoning effort: `none` for speed

## Development

### Backend
```bash
cd backend
npm run start:dev    # Development mode with hot reload
npm run build        # Build for production
npm run start:prod   # Run production build
```

### Frontend
```bash
cd frontend
npm run dev          # Development mode
npm run build        # Build for production
npm run start        # Run production build
```

## Notes

- File uploads are stored locally in `backend/uploads` and `backend/generated`
- Company URLs are normalized to base domains for duplicate detection
- The system scrapes company websites using Cheerio (basic HTML parsing)
- For dynamic sites, consider integrating Playwright for JavaScript rendering

## License

MIT

