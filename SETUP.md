# Quick Setup Guide

## Step 1: Create Environment File

Create a `.env` file in the root directory with the following content:

```bash
DATABASE_URL="file:./dev.db"
ANTHROPIC_API_KEY="your_anthropic_api_key_here"
```

**Get your Anthropic API key**: https://console.anthropic.com/

## Step 2: Verify Installation

Dependencies are already installed. Database is initialized.

## Step 3: Start Development Server

```bash
npm run dev
```

Then open http://localhost:3000 in your browser.

## Troubleshooting

### If you see database errors:
```bash
npx prisma generate
npx prisma db push
```

### If you see module errors:
```bash
rm -rf node_modules package-lock.json
npm install
```

### If videos don't upload:
Make sure the `public/uploads/videos` directory exists (it will be created automatically on first upload).

## Next Steps

1. Upload a running video (10-30 seconds)
2. Click "Analyze Gait" to extract pose data
3. View metrics in real-time
4. Generate AI suggestions
5. Chat about your gait analysis
