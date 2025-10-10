'use client';

import { useEffect, useRef, useState, useImperativeHandle, forwardRef } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Play, Pause, RotateCcw, Repeat, Loader2, Eye, EyeOff, SkipBack } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { initializePoseDetector, detectPoseInFrame, drawPose, getKeypointIndices, filterOutliers, type PoseFrame } from '@/lib/pose-estimation';
import { calculateGaitMetrics, type GaitMetrics } from '@/lib/metrics';
import { KalmanFilter2D } from '@/lib/kalman-filter';

interface VideoPlayerProps {
  videoId: string;
  videoPath: string;
  existingAnalysis: any;
  onAnalysisComplete: () => void;
  onTimeUpdate: (time: number) => void;
}

export interface VideoPlayerRef {
  triggerAnalysis: () => void;
}

const VideoPlayer = forwardRef<VideoPlayerRef, VideoPlayerProps>(({
  videoId,
  videoPath,
  existingAnalysis,
  onTimeUpdate,
  onAnalysisComplete,
}, ref) => {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [analyzing, setAnalyzing] = useState(false);
  const [showPose, setShowPose] = useState(true);
  const [poseFrames, setPoseFrames] = useState<PoseFrame[]>([]);
  const [isLooping, setIsLooping] = useState(false);
  const animationFrameRef = useRef<number>();
  const lastFrameIndexRef = useRef<number>(0); // Cache last used frame index
  const strikeTimestampsRef = useRef<{ left: number | null; right: number | null }>({ left: null, right: null });
  
  // Kalman filters for ankle tracking
  const leftAnkleFilter = useRef<KalmanFilter2D | null>(null);
  const rightAnkleFilter = useRef<KalmanFilter2D | null>(null);
  const groundLevelRef = useRef<number | null>(null);

  useEffect(() => {
    if (existingAnalysis?.poseData) {
      try {
        const frames = JSON.parse(existingAnalysis.poseData);
        setPoseFrames(frames);
      } catch (error) {
        console.error('Error parsing pose data:', error);
      }
    }
  }, [existingAnalysis]);

  // Use requestAnimationFrame for smooth 60 FPS rendering
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    let animationId: number;
    let lastTime = video.currentTime;

    const renderLoop = () => {
      if (video.currentTime !== lastTime) {
        lastTime = video.currentTime;
        setCurrentTime(video.currentTime);
        onTimeUpdate(video.currentTime);
      }
      drawCurrentFrame();
      animationId = requestAnimationFrame(renderLoop);
    };

    const handleLoadedMetadata = () => {
      setDuration(video.duration);
    };

    const handleEnded = () => {
      if (!isLooping) {
        setIsPlaying(false);
      }
    };

    // Start the render loop
    animationId = requestAnimationFrame(renderLoop);

    video.addEventListener('loadedmetadata', handleLoadedMetadata);
    video.addEventListener('ended', handleEnded);

    return () => {
      cancelAnimationFrame(animationId);
      video.removeEventListener('loadedmetadata', handleLoadedMetadata);
      video.removeEventListener('ended', handleEnded);
    };
  }, [onTimeUpdate, poseFrames, showPose, isLooping]);

  // Expose triggerAnalysis method to parent via ref
  useImperativeHandle(ref, () => ({
    triggerAnalysis: handleAnalyze,
  }));

  // Interpolate between two poses for smooth playback
  const interpolatePose = (pose1: any, pose2: any, t: number) => {
    if (!pose1 || !pose2) return pose1 || pose2;
    
    return {
      ...pose1,
      keypoints: pose1.keypoints.map((kp1: any, idx: number) => {
        const kp2 = pose2.keypoints[idx];
        if (!kp1 || !kp2) return kp1 || kp2;
        
        return {
          x: kp1.x + (kp2.x - kp1.x) * t,
          y: kp1.y + (kp2.y - kp1.y) * t,
          score: Math.max(kp1.score || 0, kp2.score || 0),
          name: kp1.name,
        };
      }),
    };
  };

  const drawCurrentFrame = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw video frame
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    // Draw pose if available and enabled
    if (showPose && poseFrames.length > 0) {
      const currentTime = video.currentTime;
      
      // Start search from last known position (video always plays forward)
      let startIdx = lastFrameIndexRef.current;
      let beforeIdx = -1;
      let afterIdx = -1;
      
      // Search forward from last position to find surrounding frames
      for (let i = startIdx; i < poseFrames.length; i++) {
        const frameTime = poseFrames[i].timestamp;
        
        if (frameTime <= currentTime) {
          beforeIdx = i;
        } else {
          afterIdx = i;
          break;
        }
      }
      
      // Handle edge cases
      if (beforeIdx === -1) {
        // Current time is before all remaining frames - use first frame
        beforeIdx = 0;
        afterIdx = Math.min(1, poseFrames.length - 1);
      } else if (afterIdx === -1) {
        // Reached the end - use last two frames
        afterIdx = Math.min(beforeIdx + 1, poseFrames.length - 1);
      }
      
      // Cache the frame index for next iteration
      lastFrameIndexRef.current = beforeIdx;
      
      // Debug: Log timing info occasionally
      if (Math.random() < 0.01) { // Log ~1% of frames
        console.log(`Time: ${currentTime.toFixed(3)}s, Before: ${poseFrames[beforeIdx]?.timestamp.toFixed(3)}s, After: ${poseFrames[afterIdx]?.timestamp.toFixed(3)}s, Total frames: ${poseFrames.length}`);
      }
      
      // Interpolate between frames
      let interpolatedPose = null;
      let currentIdx = beforeIdx;
      
      if (beforeIdx !== afterIdx && beforeIdx >= 0 && afterIdx >= 0 && afterIdx < poseFrames.length) {
        const beforeFrame = poseFrames[beforeIdx];
        const afterFrame = poseFrames[afterIdx];
        const timeDiff = afterFrame.timestamp - beforeFrame.timestamp;
        
        if (timeDiff > 0) {
          const t = (currentTime - beforeFrame.timestamp) / timeDiff;
          const clampedT = Math.max(0, Math.min(1, t));
          interpolatedPose = interpolatePose(beforeFrame.pose, afterFrame.pose, clampedT);
        } else {
          interpolatedPose = beforeFrame.pose;
        }
      } else if (beforeIdx >= 0 && beforeIdx < poseFrames.length) {
        interpolatedPose = poseFrames[beforeIdx].pose;
        currentIdx = beforeIdx;
      }

      if (interpolatedPose) {
        let strikes: { left?: { x: number; y: number; age: number }; right?: { x: number; y: number; age: number } } | undefined;
        
        const now = Date.now();
        const idx = getKeypointIndices();
        
        // Initialize Kalman filters on first frame
        const leftAnkle = interpolatedPose.keypoints[idx.leftAnkle];
        const rightAnkle = interpolatedPose.keypoints[idx.rightAnkle];
        
        if (leftAnkle && leftAnkle.score && leftAnkle.score > 0.3) {
          if (!leftAnkleFilter.current) {
            leftAnkleFilter.current = new KalmanFilter2D(leftAnkle.x, leftAnkle.y);
          } else {
            leftAnkleFilter.current.update(leftAnkle.x, leftAnkle.y, now);
          }
        }
        
        if (rightAnkle && rightAnkle.score && rightAnkle.score > 0.3) {
          if (!rightAnkleFilter.current) {
            rightAnkleFilter.current = new KalmanFilter2D(rightAnkle.x, rightAnkle.y);
          } else {
            rightAnkleFilter.current.update(rightAnkle.x, rightAnkle.y, now);
          }
        }
        
        // Estimate ground level from ankle positions (use max Y value seen)
        if (groundLevelRef.current === null) {
          groundLevelRef.current = Math.max(leftAnkle?.y || 0, rightAnkle?.y || 0);
        } else {
          const currentMax = Math.max(leftAnkle?.y || 0, rightAnkle?.y || 0);
          groundLevelRef.current = Math.max(groundLevelRef.current, currentMax);
        }
        
        // Kalman filter-based foot strike detection
        if (leftAnkleFilter.current && groundLevelRef.current !== null) {
          const isLanding = leftAnkleFilter.current.detectLanding(groundLevelRef.current);
          const isToeOff = leftAnkleFilter.current.detectToeOff(groundLevelRef.current);
          
          if (isLanding && strikeTimestampsRef.current.left === null) {
            strikeTimestampsRef.current.left = now;
          } else if (isToeOff) {
            strikeTimestampsRef.current.left = null;
          }
        }
        
        if (rightAnkleFilter.current && groundLevelRef.current !== null) {
          const isLanding = rightAnkleFilter.current.detectLanding(groundLevelRef.current);
          const isToeOff = rightAnkleFilter.current.detectToeOff(groundLevelRef.current);
          
          if (isLanding && strikeTimestampsRef.current.right === null) {
            strikeTimestampsRef.current.right = now;
          } else if (isToeOff) {
            strikeTimestampsRef.current.right = null;
          }
        }
        
        // Build strikes object with age for active strikes
        // Use actual heel and toe keypoints if available
        if (strikeTimestampsRef.current.left !== null) {
          const age = now - strikeTimestampsRef.current.left;
          if (age < 300) { // Only show for 300ms
            if (!strikes) strikes = {};
            const idx = getKeypointIndices();
            const leftHeel = idx.leftHeel >= 0 ? interpolatedPose.keypoints[idx.leftHeel] : null;
            const leftToe = idx.leftToe >= 0 ? interpolatedPose.keypoints[idx.leftToe] : null;
            
            // Use midfoot position (between heel and toe)
            if (leftHeel && leftToe && leftHeel.score && leftHeel.score > 0.2 && leftToe.score && leftToe.score > 0.2) {
              const midfootX = (leftHeel.x + leftToe.x) / 2;
              const midfootY = Math.max(leftHeel.y, leftToe.y); // Use lower point (closer to ground)
              strikes.left = { x: midfootX, y: midfootY, age };
            } else if (leftHeel && leftHeel.score && leftHeel.score > 0.2) {
              // Fallback to heel if toe not detected
              strikes.left = { x: leftHeel.x, y: leftHeel.y, age };
            } else if (leftToe && leftToe.score && leftToe.score > 0.2) {
              // Fallback to toe if heel not detected
              strikes.left = { x: leftToe.x, y: leftToe.y, age };
            }
          } else {
            strikeTimestampsRef.current.left = null;
          }
        }
        
        if (strikeTimestampsRef.current.right !== null) {
          const age = now - strikeTimestampsRef.current.right;
          if (age < 300) { // Only show for 300ms
            if (!strikes) strikes = {};
            const idx = getKeypointIndices();
            const rightHeel = idx.rightHeel >= 0 ? interpolatedPose.keypoints[idx.rightHeel] : null;
            const rightToe = idx.rightToe >= 0 ? interpolatedPose.keypoints[idx.rightToe] : null;
            
            // Use midfoot position (between heel and toe)
            if (rightHeel && rightToe && rightHeel.score && rightHeel.score > 0.2 && rightToe.score && rightToe.score > 0.2) {
              const midfootX = (rightHeel.x + rightToe.x) / 2;
              const midfootY = Math.max(rightHeel.y, rightToe.y);
              strikes.right = { x: midfootX, y: midfootY, age };
            } else if (rightHeel && rightHeel.score && rightHeel.score > 0.2) {
              strikes.right = { x: rightHeel.x, y: rightHeel.y, age };
            } else if (rightToe && rightToe.score && rightToe.score > 0.2) {
              strikes.right = { x: rightToe.x, y: rightToe.y, age };
            }
          } else {
            strikeTimestampsRef.current.right = null;
          }
        }
        
        drawPose(ctx, interpolatedPose, canvas.width, canvas.height, strikes ? { strikes } : undefined);
      }
    }
  };

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;

    if (isPlaying) {
      video.pause();
    } else {
      video.play();
    }
    setIsPlaying(!isPlaying);
  };

  const handleSeek = (value: number[]) => {
    const video = videoRef.current;
    if (!video) return;

    video.currentTime = value[0];
    setCurrentTime(value[0]);
    lastFrameIndexRef.current = 0; // Reset cache on seek
  };

  const handleReset = () => {
    const video = videoRef.current;
    if (!video) return;

    video.currentTime = 0;
    setCurrentTime(0);
    setIsPlaying(false);
    video.pause();
  };

  const handleSkipToStart = () => {
    const video = videoRef.current;
    if (!video) return;

    video.currentTime = 0;
    setCurrentTime(0);
  };

  const toggleLoop = () => {
    const video = videoRef.current;
    if (!video) return;

    const newLoopState = !isLooping;
    setIsLooping(newLoopState);
    video.loop = newLoopState;
  };

  const handleAnalyze = async () => {
    const video = videoRef.current;
    if (!video || analyzing) return;

    setAnalyzing(true);
    
    // Reset Kalman filters for new analysis
    leftAnkleFilter.current = null;
    rightAnkleFilter.current = null;
    groundLevelRef.current = null;

    try {
      // Initialize pose detector
      const detector = await initializePoseDetector();

      // Reset video to start
      video.currentTime = 0;
      await new Promise((resolve) => {
        video.addEventListener('seeked', resolve, { once: true });
      });

      const fps = 60; // Match video frame rate for smoother playback
      const frameInterval = 1 / fps;
      const frames: PoseFrame[] = [];

      // Process video frame by frame
      let targetTime = 0;
      while (targetTime < video.duration) {
        // Seek to target time
        video.currentTime = targetTime;
        
        // Wait for seek to complete and get actual timestamp
        await new Promise((resolve) => {
          video.addEventListener('seeked', resolve, { once: true });
        });
        
        // Use the video's actual current time (may differ slightly from target)
        const actualTime = video.currentTime;
        const pose = await detectPoseInFrame(video, detector);
        frames.push({
          timestamp: actualTime,
          pose,
        });

        // Move to next target frame
        targetTime += frameInterval;
      }

      setPoseFrames(frames);

      // Calculate metrics
      const metrics = calculateGaitMetrics(frames, fps);

      // Save analysis to database
      await fetch(`/api/videos/${videoId}/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          poseData: frames,
          metricsData: metrics,
        }),
      });

      // Reset video
      video.currentTime = 0;
      onAnalysisComplete();
      
      // Refresh server data without full page reload
      router.refresh();
    } catch (error) {
      console.error('Analysis error:', error);
      alert('Failed to analyze video. Please try again.');
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <Card>
      <CardContent className="p-6">
        <div className="space-y-4">
          {/* Video Canvas Container */}
          <div className="relative rounded-lg overflow-hidden">
            <video
              ref={videoRef}
              src={`/${videoPath}`}
              style={{ display: 'none' }}
              onLoadedMetadata={() => {
                const canvas = canvasRef.current;
                const video = videoRef.current;
                if (canvas && video) {
                  // Set canvas internal resolution to match video
                  canvas.width = video.videoWidth;
                  canvas.height = video.videoHeight;
                  drawCurrentFrame();
                }
              }}
            />
            <canvas
              ref={canvasRef}
              className="w-full h-auto block"
            />
            {analyzing && (
              <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                <div className="text-center text-white">
                  <Loader2 className="h-12 w-12 animate-spin mx-auto mb-4" />
                  <p className="text-lg font-semibold">Analyzing gait...</p>
                  <p className="text-sm">This may take a minute</p>
                </div>
              </div>
            )}
          </div>

          {/* Controls */}
          <div className="space-y-3">
            {/* Timeline Slider */}
            <Slider
              value={[currentTime]}
              max={duration || 100}
              step={0.1}
              onValueChange={handleSeek}
              disabled={analyzing}
            />

            {/* Time Display */}
            <div className="flex justify-between text-sm text-gray-600">
              <span>{formatTime(currentTime)}</span>
              <span>{formatTime(duration)}</span>
            </div>

            {/* Control Buttons */}
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="icon"
                onClick={handleSkipToStart}
                disabled={analyzing}
                title="Skip to start"
              >
                <SkipBack className="h-4 w-4" />
              </Button>

              <Button
                variant="outline"
                size="icon"
                onClick={togglePlay}
                disabled={analyzing}
              >
                {isPlaying ? (
                  <Pause className="h-4 w-4" />
                ) : (
                  <Play className="h-4 w-4" />
                )}
              </Button>

              <Button
                variant="outline"
                size="icon"
                onClick={handleReset}
                disabled={analyzing}
                title="Reset and pause"
              >
                <RotateCcw className="h-4 w-4" />
              </Button>

              <Button
                variant={isLooping ? "default" : "outline"}
                size="icon"
                onClick={toggleLoop}
                disabled={analyzing}
                title="Toggle loop"
              >
                <Repeat className="h-4 w-4" />
              </Button>

              <Button
                variant="outline"
                size="icon"
                onClick={() => setShowPose(!showPose)}
                disabled={poseFrames.length === 0}
                title="Toggle pose overlay"
              >
                {showPose ? (
                  <Eye className="h-4 w-4" />
                ) : (
                  <EyeOff className="h-4 w-4" />
                )}
              </Button>

              <div className="flex-1" />

              {!existingAnalysis && (
                <Button onClick={handleAnalyze} disabled={analyzing}>
                  {analyzing ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Analyzing...
                    </>
                  ) : (
                    'Analyze Gait'
                  )}
                </Button>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
});

VideoPlayer.displayName = 'VideoPlayer';

export default VideoPlayer;

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}
