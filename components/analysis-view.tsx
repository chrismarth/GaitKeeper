'use client';

import { useState, useRef } from 'react';
import VideoPlayer from '@/components/video-player';
import MetricsPanel from '@/components/metrics-panel';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface Video {
  id: string;
  name: string;
  filePath: string;
  analysis: {
    id: string;
    poseData: string;
    metricsData: string | null;
    cadence: number | null;
    avgStrideLength: number | null;
    footStrikeType: string | null;
    suggestions: Array<{
      id: string;
      category: string;
      title: string;
      description: string;
      priority: string;
    }>;
  } | null;
}

interface ChatMessage {
  id: string;
  role: string;
  content: string;
  createdAt: Date;
}

interface AnalysisViewProps {
  video: Video;
  chatMessages: ChatMessage[];
}

export interface VideoPlayerRef {
  triggerAnalysis: () => void;
}

export default function AnalysisView({ video, chatMessages }: AnalysisViewProps) {
  const [currentTime, setCurrentTime] = useState(0);
  const [analysisComplete, setAnalysisComplete] = useState(!!video.analysis);
  const videoPlayerRef = useRef<VideoPlayerRef>(null);

  const handleRegenerateAnalysis = () => {
    if (videoPlayerRef.current) {
      videoPlayerRef.current.triggerAnalysis();
    }
  };

  return (
    <div className="space-y-6">
      {/* Video Player - Full width on top */}
      <div>
        <VideoPlayer
          ref={videoPlayerRef}
          videoId={video.id}
          videoPath={video.filePath}
          existingAnalysis={video.analysis}
          onTimeUpdate={setCurrentTime}
          onAnalysisComplete={() => setAnalysisComplete(true)}
        />
      </div>

      {/* Metrics Panel - Full width below */}
      <div>
        <MetricsPanel
          videoId={video.id}
          analysis={video.analysis}
          currentTime={currentTime}
          analysisComplete={analysisComplete}
          chatMessages={chatMessages}
          onRegenerateAnalysis={handleRegenerateAnalysis}
        />
      </div>
    </div>
  );
}
