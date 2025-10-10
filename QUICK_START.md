# GaitKeeper - Quick Start Guide

Get up and running with GaitKeeper's advanced gait analysis in 5 minutes!

## Prerequisites

- ✅ Node.js 18+ installed
- ✅ npm installed
- ✅ Anthropic API key (get free at https://console.anthropic.com/)

## Setup Steps

### 1. Create Environment File

```bash
cat > .env << 'EOF'
DATABASE_URL="file:./dev.db"
ANTHROPIC_API_KEY="your_key_here"
EOF
```

**Replace `your_key_here` with your actual Anthropic API key!**

### 2. Start the Application

```bash
npm run dev
```

Open http://localhost:3000 in your browser.

## Add a Sample Video (Recommended)

### Quick Method

1. **Download a sample video**:
   - Go to: https://www.pexels.com/video/woman-running-on-treadmill-4753994/
   - Click "Free Download" → Select "Full HD"
   - Save to your Downloads folder

2. **Add it to the project**:
   ```bash
   mkdir -p public/uploads/videos
   mv ~/Downloads/*.mp4 public/uploads/videos/sample-running.mp4
   npm run add-sample
   ```

3. **Refresh your browser** - the sample video will appear!

## First Analysis

1. Click on the sample video thumbnail
2. Click "Analyze Gait" button
3. Wait 1-2 minutes for pose estimation (MediaPipe BlazePose loading + processing)
4. Watch the video with pose overlay and foot-strike arrows
5. View comprehensive metrics in real-time
6. Click "Generate Suggestions" for AI recommendations
7. Try the Chat tab to ask questions

## What to Expect

### Analysis Time
- ~1-2 minutes for a 10-second video

### "Cannot find module 'autoprefixer'"
Already fixed! The package was installed.

### Video won't play
- Make sure file is MP4 format
- Check path: `public/uploads/videos/sample-running.mp4`

### Analysis is slow
- Normal for first run (loading MediaPipe BlazePose model)
- Subsequent analyses are faster (model cached)
- Longer videos take more time
- BlazePose provides 33 keypoints vs MoveNet's 17 for better accuracy

### No suggestions generated
- Make sure you added your Anthropic API key to `.env`
- Check the API key is valid
- Restart the dev server after adding the key

## Next Steps

- Upload your own running videos
- Compare different runs
- Track improvements over time
- Share insights with your coach

## Need Help?

- Check [README.md](README.md) for full documentation
- See [SAMPLE_VIDEO_GUIDE.md](SAMPLE_VIDEO_GUIDE.md) for video tips
- Review [PROJECT_SUMMARY.md](PROJECT_SUMMARY.md) for architecture details

Happy running! 🏃‍♂️💨
