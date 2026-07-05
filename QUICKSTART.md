# Quick Start Guide

## Prerequisites Check

- [ ] Node.js 18+ installed (`node --version`)
- [ ] MongoDB running locally or connection string ready
- [ ] OpenAI API key

## Step-by-Step Setup

### 1. Backend Setup (Terminal 1)

```bash
cd backend
npm install
```

Create `.env` file:
```env
MONGODB_URI=mongodb://localhost:27017/job-bidding
JWT_SECRET=change-this-secret-key-in-production
JWT_EXPIRES_IN=7d
OPENAI_API_KEY=sk-your-openai-key-here
UPLOAD_DIR=./uploads
GENERATED_DIR=./generated
PORT=3001
NODE_ENV=development
FRONTEND_URL=http://localhost:3000
```

Start backend:
```bash
npm run start:dev
```

### 2. Frontend Setup (Terminal 2)

```bash
cd frontend
npm install
```

Create `.env.local` file:
```env
NEXT_PUBLIC_API_URL=http://localhost:3001
```

Start frontend:
```bash
npm run dev
```

### 3. Create Your First User

In the backend terminal:
```bash
npm run create-user your-email@example.com your-password
```

### 4. Access the Application

1. Open browser: `http://localhost:3000`
2. You'll be redirected to `/login`
3. Login with the credentials you just created

### 5. Upload Your Resumes

1. Go to **Settings**
2. Upload your **Original Resume** (.docx)
3. Upload your **Template Resume** (.docx) with placeholders like:
   - `[[summary]]`
   - `[[role_1]]`, `[[role_2]]`, etc.
   - `[[experience_1]]`, `[[experience_2]]`, etc.
   - `[[project_title_1]]`, `[[project_description_1]]`, etc.
   - `[[language_framework_skills]]`
   - `[[database_or_library_skills]]`
   - `[[cloud_infrastructure_skills]]`
   - `[[api_skills]]`
   - `[[devops_skills]]`

### 6. Create Your First Bid

1. Go to **New Bid**
2. Paste a job description (required)
3. Optionally add job URL and company URL
4. Click **Create Bid**
5. Wait for processing (this may take 30-60 seconds)
6. View your tailored resume and cover letter!

## Troubleshooting

### Backend won't start
- Check MongoDB is running: `mongosh` or check your connection string
- Verify `.env` file exists and has all required variables
- Check port 3001 is not in use

### Frontend won't start
- Check Node.js version: `node --version` (should be 18+)
- Verify `.env.local` exists
- Check port 3000 is not in use

### Login fails
- Verify user was created: check MongoDB or create again
- Check JWT_SECRET is set in backend `.env`

### File upload fails
- Check `uploads` and `generated` directories exist in backend folder
- Verify file is .docx format
- Check file size (should be reasonable)

### OpenAI errors
- Verify API key is correct in backend `.env`
- Check you have credits in your OpenAI account
- Note: GPT-5.1 and GPT-5-mini models require access - use gpt-4 or gpt-3.5-turbo if needed

### Resume generation fails
- Ensure both original and template resumes are uploaded
- Check template has valid placeholders ([[...]])
- Verify template is a valid .docx file

## Next Steps

- Customize the resume template placeholders
- Adjust OpenAI prompts in `backend/src/openai/openai.service.ts`
- Add more features to the dashboard
- Deploy to production (update environment variables, use production MongoDB, etc.)

