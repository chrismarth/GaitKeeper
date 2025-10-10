'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDate } from '@/lib/utils';
import { Video, Play, CheckCircle2, Clock, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

interface VideoWithAnalysis {
  id: string;
  name: string;
  fileName: string;
  filePath: string;
  thumbnail: string | null;
  duration: number | null;
  uploadedAt: Date;
  analysis: {
    id: string;
    analyzedAt: Date;
  } | null;
}

interface VideoListProps {
  videos: VideoWithAnalysis[];
}

export default function VideoList({ videos }: VideoListProps) {
  const router = useRouter();
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleDelete = async (e: React.MouseEvent, videoId: string, videoName: string) => {
    e.preventDefault(); // Prevent navigation to analysis page
    e.stopPropagation();
    
    if (!confirm(`Are you sure you want to delete "${videoName}"? This cannot be undone.`)) {
      return;
    }

    setDeletingId(videoId);
    try {
      const response = await fetch(`/api/videos/${videoId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error('Failed to delete video');
      }

      router.refresh();
    } catch (error) {
      console.error('Delete error:', error);
      alert('Failed to delete video. Please try again.');
    } finally {
      setDeletingId(null);
    }
  };

  if (videos.length === 0) {
    return (
      <Card className="border-dashed">
        <CardContent className="flex flex-col items-center justify-center py-16">
          <Video className="h-16 w-16 text-gray-400 mb-4" />
          <h3 className="text-xl font-semibold text-gray-900 mb-2">No videos yet</h3>
          <p className="text-gray-600 text-center max-w-md">
            Upload your first running video to get started with gait analysis
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {videos.map((video) => (
        <Link key={video.id} href={`/analysis/${video.id}`}>
          <Card className="hover:shadow-lg transition-shadow cursor-pointer h-full">
            <CardHeader className="p-0">
              <div className="relative aspect-video bg-gray-200 rounded-t-lg overflow-hidden">
                {video.thumbnail ? (
                  <img
                    src={video.thumbnail}
                    alt={video.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Video className="h-12 w-12 text-gray-400" />
                  </div>
                )}
                <div className="absolute inset-0 bg-black/0 hover:bg-black/10 transition-colors flex items-center justify-center">
                  <Play className="h-12 w-12 text-white opacity-0 hover:opacity-100 transition-opacity" />
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-4">
              <div className="flex items-start justify-between gap-2 mb-2">
                <CardTitle className="text-lg truncate flex-1">{video.name}</CardTitle>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-gray-400 hover:text-red-600 hover:bg-red-50 flex-shrink-0"
                  onClick={(e) => handleDelete(e, video.id, video.name)}
                  disabled={deletingId === video.id}
                  title="Delete video"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
              <CardDescription className="space-y-1">
                <div className="flex items-center gap-2 text-sm">
                  {video.analysis ? (
                    <>
                      <CheckCircle2 className="h-4 w-4 text-green-600" />
                      <span className="text-green-600">Analyzed</span>
                    </>
                  ) : (
                    <>
                      <Clock className="h-4 w-4 text-amber-600" />
                      <span className="text-amber-600">Not analyzed</span>
                    </>
                  )}
                </div>
                <div className="text-xs text-gray-500">
                  Uploaded {formatDate(video.uploadedAt)}
                </div>
              </CardDescription>
            </CardContent>
          </Card>
        </Link>
      ))}
    </div>
  );
}
