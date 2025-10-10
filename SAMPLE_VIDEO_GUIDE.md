# Adding Sample Videos to GaitKeeper

This guide will help you add sample running videos for immediate testing and demonstration.

## Quick Start

### Option 1: Download a Free Sample Video

1. **Visit Pexels** (recommended for quality):
   - Go to: https://www.pexels.com/search/videos/running/
   - Search for: "running side view" or "treadmill running"
   - Download a video (MP4 format, 10-30 seconds)

2. **Good Sample Videos** (copy these URLs into your browser):
   - Treadmill side view: https://www.pexels.com/video/woman-running-on-treadmill-4753994/
   - Outdoor running: https://www.pexels.com/video/a-man-running-on-the-road-5377684/
   - Profile running: https://www.pexels.com/video/man-jogging-on-the-street-3044191/

3. **Save the video**:
   ```bash
   # Create the directory if needed
   mkdir -p public/uploads/videos
   
   # Move your downloaded video
   mv ~/Downloads/your-video.mp4 public/uploads/videos/sample-running.mp4
   ```

### Option 2: Use Your Own Video

Record a 10-30 second video of someone running:
- **Best angle**: Side view (profile)
- **Best location**: Treadmill or flat surface
- **Best lighting**: Bright, even lighting
- **Frame**: Full body visible

Save it as: `public/uploads/videos/sample-running.mp4`

## Add Sample to Database

Once you have a video file in place, run:

```bash
npm run add-sample
```

This will create a database entry for the sample video.

## Alternative: Upload Through Web Interface

1. Start the app: `npm run dev`
2. Open: http://localhost:3000
3. Click "Upload Video"
4. Select your video file
5. Name it "Sample Running Video"
6. Click Upload

## What Makes a Good Sample Video?

### ✅ Good Characteristics
- Side view of runner (90° angle)
- Full body visible (head to feet)
- Steady camera (not shaky)
- Good lighting
- 10-30 seconds duration
- Consistent running pace
- Minimal background clutter
- HD quality (1080p+)

### ❌ Avoid
- Front or back view only
- Partial body (cropped)
- Very shaky footage
- Poor lighting
- Too short (<5 seconds)
- Sprinting or walking
- Heavy background clutter
- Low resolution (<720p)

## Recommended Free Video Sources

1. **Pexels** - https://www.pexels.com/search/videos/running/
   - Best quality
   - No attribution required
   - Easy download

2. **Pixabay** - https://pixabay.com/videos/search/running/
   - Good variety
   - Free for commercial use
   - No attribution required

3. **Videvo** - https://www.videvo.net/free-video/running/
   - Large selection
   - Some require attribution

## Example: Quick Setup with Sample Video

```bash
# 1. Download a sample video from Pexels
# (Use your browser to download from the links above)

# 2. Move it to the right location
mkdir -p public/uploads/videos
mv ~/Downloads/pexels-video.mp4 public/uploads/videos/sample-running.mp4

# 3. Install dependencies (if not done)
npm install

# 4. Add to database
npm run add-sample

# 5. Start the app
npm run dev

# 6. Open http://localhost:3000
# You should see the sample video ready to analyze!
```

## Troubleshooting

### Video doesn't play
- Make sure the file is in MP4 format
- Check the file path: `public/uploads/videos/sample-running.mp4`
- Try a different browser (Chrome/Firefox recommended)

### Can't find good videos
- Use search terms: "running side view", "treadmill running", "jogging profile"
- Filter by duration: 10-30 seconds
- Filter by orientation: Landscape

### Analysis doesn't work well
- Make sure the runner is clearly visible
- Side view works best for gait analysis
- Ensure good lighting and contrast
- Try a different video with better quality

## Next Steps

After adding a sample video:
1. Click on the video thumbnail
2. Click "Analyze Gait"
3. Wait for pose estimation to complete
4. View metrics in real-time
5. Generate AI suggestions
6. Try the chat feature

Enjoy analyzing running gait! 🏃‍♂️
