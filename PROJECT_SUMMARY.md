# GaitKeeper - Project Summary

## ✅ What Was Built

A complete Next.js web application for analyzing running gait using AI, advanced computer vision, and Kalman filtering.

### Core Features Implemented

1. **Video Management**
   - Upload videos via drag-and-drop dialog
   - Store videos locally with abstracted storage layer (ready for cloud)
   - Display video library with thumbnails
   - Track analysis status per video

2. **Advanced Pose Estimation**
   - **MediaPipe BlazePose**: 33 keypoints including detailed foot tracking (heel, ankle, toe)
   - **MediaPipe Runtime**: Production-grade WebAssembly implementation for stability
   - **Automatic Fallback**: Gracefully falls back to MoveNet (17 keypoints) if needed
   - **Model-Agnostic Architecture**: Dynamic keypoint mapping adapts to loaded model
   - Client-side pose detection (runs in browser)
   - Store pose data in database for reuse

3. **Kalman Filter Foot-Strike Detection**
   - **2D State Tracking**: Tracks ankle position (x, y) and velocity (vx, vy)
   - **Velocity-Based Detection**: Distinguishes landing from toe-off using motion analysis
   - **Noise Filtering**: Smooths pose detection jitter for stable tracking
   - **Ground Calibration**: Automatically estimates ground plane from ankle positions
   - **Visual Feedback**: Animated arrows at exact foot contact points (300ms fade)

4. **Comprehensive Gait Metrics**
   - **Cadence**: Steps per minute from ankle motion patterns
   - **Stride Length**: Distance per stride with body height calibration
   - **Foot Strike Pattern**: Heel/midfoot/forefoot using heel-toe angle analysis
   - **Foot Strike Position**: Landing position relative to center of gravity
   - **Joint Angles**: Hip, knee, ankle angles throughout gait cycle
   - **Estimated Loads**: Impact forces on major joints
   - **Adaptive Processing**: Metrics adapt to available keypoints (BlazePose vs MoveNet)

4. **AI-Powered Suggestions**
   - Claude API integration for personalized recommendations
   - Categorized suggestions (posture, cadence, stride, footstrike)
   - Priority levels (high, medium, low)
   - Regenerate suggestions on demand

5. **Interactive Chat**
   - Ask questions about your gait analysis
   - Context-aware responses based on your metrics
   - Conversation history stored in database

6. **Advanced Video Player**
   - Custom video player with pose overlay
   - **60 FPS Rendering**: Smooth interpolation between detected poses
   - **Real-time Foot-Strike Visualization**: Animated arrows showing contact points
   - Toggle between video-only, pose-only, or combined view
   - Playback controls (play/pause, seek, reset, loop)
   - Real-time pose visualization synced with video

## 🏗️ Architecture

### Tech Stack
- **Frontend**: Next.js 14 (App Router), React, TypeScript
- **Styling**: TailwindCSS, shadcn/ui components
- **Pose Detection**: MediaPipe BlazePose (TensorFlow.js runtime) with MoveNet fallback
- **Motion Tracking**: Custom 2D Kalman Filter implementation
- **Database**: Prisma ORM + SQLite (local) / PostgreSQL (production-ready)
- **AI**: Anthropic Claude API
- **Storage**: Abstracted layer (local filesystem / Vercel Blob / S3)

### Project Structure

```
GaitKeeper/
├── app/
│   ├── api/
│   │   ├── chat/route.ts              # Chat endpoint
│   │   └── videos/
│   │       ├── upload/route.ts        # Video upload
│   │       └── [id]/
│   │           ├── analyze/route.ts   # Save analysis
│   │           └── suggestions/route.ts # Generate suggestions
│   ├── analysis/[id]/page.tsx         # Analysis page
│   ├── page.tsx                       # Home page
│   ├── layout.tsx                     # Root layout
│   └── globals.css                    # Global styles
│
├── components/
│   ├── ui/                            # shadcn/ui components
│   ├── analysis-view.tsx              # Main analysis container
│   ├── chat-interface.tsx             # Chat UI
│   ├── metrics-panel.tsx              # Metrics display & tabs
│   ├── upload-dialog.tsx              # Upload modal
│   ├── video-list.tsx                 # Video grid
│   └── video-player.tsx               # Video player with pose
│
├── lib/
│   ├── ai.ts                          # Claude integration
│   ├── db.ts                          # Prisma client
│   ├── kalman-filter.ts               # 2D Kalman filter for tracking
│   ├── metrics.ts                     # Gait calculations
│   ├── pose-estimation.ts             # MediaPipe BlazePose integration
│   ├── storage.ts                     # Storage abstraction
│   └── utils.ts                       # Helpers
│
└── prisma/
    └── schema.prisma                  # Database schema
```

### Database Schema

**Video** → **Analysis** → **Suggestions**
- Video: Metadata, file path
- Analysis: Pose data (JSON), metrics, timestamps
- Suggestion: AI-generated recommendations
- ChatMessage: Conversation history

## 🎯 Key Design Decisions

1. **Client-Side Pose Estimation**: Runs in browser to avoid server costs and enable real-time processing

2. **Storage Abstraction**: Easy to switch from local filesystem to Vercel Blob or S3 for production

3. **Pose Data Caching**: Store pose estimation results to avoid re-processing (expensive operation)

4. **Modular Architecture**: Separate concerns (UI, API, business logic, AI, storage)

5. **Production-Ready**: Structured for easy Vercel deployment with minimal changes

## 🚀 Next Steps to Run

1. **Create `.env` file**:
   ```bash
   DATABASE_URL="file:./dev.db"
   ANTHROPIC_API_KEY="your_key_here"
   ```

2. **Start development server**:
   ```bash
   npm run dev
   ```

3. **Open browser**: http://localhost:3000

## 📝 Usage Flow

1. User uploads a running video (10-30 seconds)
2. User clicks "Analyze Gait" on the analysis page
3. TensorFlow.js extracts pose data frame-by-frame
4. Metrics are calculated and stored
5. User views metrics in real-time while scrubbing video
6. User generates AI suggestions from Claude
7. User can chat to ask specific questions

## 🔮 Future Enhancements Ready

- User authentication (NextAuth.js structure in place)
- Cloud storage (storage adapter ready to extend)
- Video comparison (database schema supports multiple videos)
- Progress tracking (timestamps already stored)
- Export reports (all data available in structured format)

## ✨ What Makes This Special

- **No backend ML processing**: All pose estimation runs in the browser
- **Persistent analysis**: Analyze once, view forever
- **AI-powered insights**: Not just metrics, but actionable advice
- **Interactive exploration**: Chat interface for deeper understanding
- **Production-ready**: Clean architecture, ready for deployment
