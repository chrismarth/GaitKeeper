'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { JointLoad } from '@/lib/metrics';
import { calculateGaitMetrics } from '@/lib/metrics';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, TrendingUp, Activity, Footprints, AlertCircle, MessageSquare } from 'lucide-react';
import ChatInterface from '@/components/chat-interface';

interface ChatMessage {
  id: string;
  role: string;
  content: string;
  createdAt: Date;
}

interface MetricsPanelProps {
  videoId: string;
  analysis: any;
  currentTime: number;
  analysisComplete: boolean;
  chatMessages: ChatMessage[];
  onRegenerateAnalysis?: () => void;
}

export default function MetricsPanel({
  videoId,
  analysis,
  currentTime,
  analysisComplete,
  chatMessages,
  onRegenerateAnalysis
}: MetricsPanelProps) {
  const [activeTab, setActiveTab] = useState('metrics');
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [height, setHeight] = useState<number>(1.75); // Default to 1.75m (average height)
  const [recalculatedMetrics, setRecalculatedMetrics] = useState<any>(null);

  const baseMetrics = analysis?.metricsData ? JSON.parse(analysis.metricsData) : null;
  const metrics = recalculatedMetrics || baseMetrics;

  // Update suggestions when analysis prop changes (only on initial load)
  useEffect(() => {
    if (analysis?.suggestions && suggestions.length === 0) {
      // Sort suggestions by priority: high, medium, low
      const priorityOrder = { high: 1, medium: 2, low: 3 };
      const sorted = [...analysis.suggestions].sort((a, b) => {
        const aPriority = priorityOrder[a.priority as keyof typeof priorityOrder] || 999;
        const bPriority = priorityOrder[b.priority as keyof typeof priorityOrder] || 999;
        return aPriority - bPriority;
      });
      setSuggestions(sorted);
    }
  }, [analysis, suggestions.length]);

  // Recalculate metrics when height changes
  useEffect(() => {
    if (!analysis?.poseData || !analysis?.metricsData) return;

    try {
      const poseFrames = JSON.parse(analysis.poseData);
      
      // Use 30 fps to match the analysis frame rate
      const fps = 30;
      
      // Recalculate with the new height
      const newMetrics = calculateGaitMetrics(poseFrames, fps, height);
      setRecalculatedMetrics(newMetrics);
    } catch (error) {
      console.error('Error recalculating metrics:', error);
    }
  }, [height, analysis?.poseData, analysis?.metricsData]);

  const handleGenerateSuggestions = async () => {
    setLoadingSuggestions(true);
    try {
      const response = await fetch(`/api/videos/${videoId}/suggestions`, {
        method: 'POST',
      });

      if (!response.ok) throw new Error('Failed to generate suggestions');

      const data = await response.json();
      
      // Sort suggestions by priority: high, medium, low
      const priorityOrder = { high: 1, medium: 2, low: 3 };
      const sorted = [...data.suggestions].sort((a, b) => {
        const aPriority = priorityOrder[a.priority as keyof typeof priorityOrder] || 999;
        const bPriority = priorityOrder[b.priority as keyof typeof priorityOrder] || 999;
        return aPriority - bPriority;
      });
      setSuggestions(sorted);
    } catch (error) {
      console.error('Error generating suggestions:', error);
      alert('Failed to generate suggestions. Please try again.');
    } finally {
      setLoadingSuggestions(false);
    }
  };

  if (!analysisComplete) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center py-12">
            <Activity className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">No Analysis Yet</h3>
            <p className="text-sm text-gray-600 mb-4">
              Click &quot;Analyze Gait&quot; to extract pose data and calculate metrics
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Gait Analysis</CardTitle>
        <CardDescription>Metrics and recommendations</CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="metrics" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="metrics">Metrics</TabsTrigger>
            <TabsTrigger value="suggestions">Suggestions</TabsTrigger>
            <TabsTrigger value="chat">Chat</TabsTrigger>
          </TabsList>

          <TabsContent value="metrics" className="space-y-4">
            {metrics ? (
              <>
                {/* Height Input */}
                <div className="space-y-2">
                  <label htmlFor="height-input" className="text-sm font-medium">Runner Height (m)</label>
                  <input
                    id="height-input"
                    type="number"
                    step="0.01"
                    min="1.0"
                    max="2.5"
                    value={height}
                    onChange={(e) => setHeight(parseFloat(e.target.value) || 1.75)}
                    className="w-full p-2 border rounded-md"
                  />
                  <p className="text-xs text-muted-foreground">Enter runner height for more accurate measurements</p>
                </div>

                {/* Stride and Cadence */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <MetricCard
                    icon={<TrendingUp className="h-5 w-5" />}
                    title="Stride Length"
                    value={metrics.avgStrideLength ? `${metrics.avgStrideLength.toFixed(2)} m` : 'N/A'}
                    description="Average stride length in meters"
                  />
                  <MetricCard
                    icon={<Activity className="h-5 w-5" />}
                    title="Cadence"
                    value={metrics.cadence ? `${metrics.cadence.toFixed(1)} spm` : 'N/A'}
                    description="Steps per minute"
                  />
                </div>

                {/* Foot Strike Pattern and Position */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">
                        Foot Strike Pattern
                      </CardTitle>
                      <div className="px-2 py-1 text-xs rounded-full" 
                          style={{
                            backgroundColor: getFootStrikeColor(metrics.footStrikeAnalysis?.type, 0.1),
                            color: getFootStrikeColor(metrics.footStrikeAnalysis?.type, 1),
                            border: `1px solid ${getFootStrikeColor(metrics.footStrikeAnalysis?.type, 0.3)}`
                          }}>
                        {metrics.footStrikeAnalysis?.type || 'Unknown'}
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">
                        {metrics.footStrikeAnalysis?.type || 'Unknown'}
                      </div>
                      {metrics.footStrikeAnalysis?.confidence && (
                        <div className="mt-2">
                          <div className="flex justify-between text-xs text-muted-foreground mb-1">
                            <span>Confidence</span>
                            <span>{(metrics.footStrikeAnalysis.confidence * 100).toFixed(0)}%</span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div 
                              className="h-2 rounded-full transition-all duration-300"
                              style={{
                                width: `${metrics.footStrikeAnalysis.confidence * 100}%`,
                                backgroundColor: getFootStrikeColor(metrics.footStrikeAnalysis.type, 0.8)
                              }}
                            />
                          </div>
                        </div>
                      )}
                      <p className="text-xs text-muted-foreground mt-2">
                        {getFootStrikeDescription(metrics.footStrikeAnalysis?.type)}
                      </p>
                    </CardContent>
                  </Card>
                  
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">
                        Foot Strike Position
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">
                        {metrics.avgFootStrikePosition !== null && metrics.avgFootStrikePosition !== undefined ? 
                          `${metrics.avgFootStrikePosition.toFixed(1)} FL` : 'N/A'}
                      </div>
                      {metrics.footStrikePositionConfidence !== null && (
                        <div className="mt-2">
                          <div className="flex justify-between text-xs text-muted-foreground mb-1">
                            <span>Confidence</span>
                            <span>{(metrics.footStrikePositionConfidence * 100).toFixed(0)}%</span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div 
                              className="h-2 rounded-full transition-all duration-300 bg-blue-500"
                              style={{
                                width: `${metrics.footStrikePositionConfidence * 100}%`,
                              }}
                            />
                          </div>
                        </div>
                      )}
                      <p className="text-xs text-muted-foreground mt-2">
                        Foot lengths (FL) in front of center of gravity
                      </p>
                    </CardContent>
                  </Card>
                </div>

                {/* Joint Loads */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Knee Load</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">
                        {metrics.estimatedLoads?.find((load: JointLoad) => load.joint === 'Left Knee')?.avgLoad?.toFixed(1) || 'N/A'} BW
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Average left knee load (body weight multiples)
                      </p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Ankle Load</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">
                        {metrics.estimatedLoads?.find((load: JointLoad) => load.joint === 'Left Ankle')?.avgLoad?.toFixed(1) || 'N/A'} BW
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Average left ankle load (body weight multiples)
                      </p>
                    </CardContent>
                  </Card>
                </div>

                {onRegenerateAnalysis && (
                  <Button
                    variant="outline"
                    className="w-full mt-4"
                    onClick={onRegenerateAnalysis}
                  >
                    Regenerate Analysis
                  </Button>
                )}
              </>
            ) : (
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  Metrics data not available. Try re-analyzing the video.
                </AlertDescription>
              </Alert>
            )}
          </TabsContent>

          <TabsContent value="suggestions" className="space-y-4">
            {suggestions.length === 0 ? (
              <div className="text-center py-8">
                <MessageSquare className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-sm text-gray-600 mb-4">
                  No suggestions yet. Generate AI-powered recommendations based on your gait analysis.
                </p>
                <Button
                  onClick={handleGenerateSuggestions}
                  disabled={loadingSuggestions || !metrics}
                >
                  {loadingSuggestions ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    'Generate Suggestions'
                  )}
                </Button>
              </div>
            ) : (
              <>
                <div className="space-y-3">
                  {suggestions.map((suggestion: any, index: number) => (
                    <SuggestionCard key={suggestion.id || `${suggestion.category}-${index}`} suggestion={suggestion} />
                  ))}
                </div>
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={handleGenerateSuggestions}
                  disabled={loadingSuggestions}
                >
                  {loadingSuggestions ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Regenerating...
                    </>
                  ) : (
                    'Regenerate Suggestions'
                  )}
                </Button>
              </>
            )}
          </TabsContent>

          <TabsContent value="chat">
            <ChatInterface videoId={videoId} hasMetrics={!!metrics} initialMessages={chatMessages} />
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}



function MetricCard({
  icon,
  title,
  value,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  value: string;
  description: string;
}) {
  return (
    <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
      <div className="text-blue-600 mt-1">{icon}</div>
      <div className="flex-1">
        <div className="flex items-baseline justify-between">
          <h4 className="text-sm font-semibold">{title}</h4>
          <span className="text-lg font-bold">{value}</span>
        </div>
        <p className="text-xs text-gray-600">{description}</p>
      </div>
    </div>
  );
}



function SuggestionCard({ suggestion }: { suggestion: any }) {
  const priorityColors = {
    high: 'border-red-200 bg-red-50',
    medium: 'border-yellow-200 bg-yellow-50',
    low: 'border-blue-200 bg-blue-50',
  };

  const priorityBadgeColors = {
    high: 'bg-red-100 text-red-800',
    medium: 'bg-yellow-100 text-yellow-800',
    low: 'bg-blue-100 text-blue-800',
  };

  return (
    <div
      className={`p-3 border rounded-lg ${
        priorityColors[suggestion.priority as keyof typeof priorityColors] ||
        priorityColors.medium
      }`}
    >
      <div className="flex items-start justify-between mb-2">
        <h4 className="text-sm font-semibold">{suggestion.title}</h4>
        <span
          className={`text-xs px-2 py-1 rounded ${
            priorityBadgeColors[
              suggestion.priority as keyof typeof priorityBadgeColors
            ] || priorityBadgeColors.medium
          }`}
        >
          {suggestion.priority}
        </span>
      </div>
      <p className="text-xs text-gray-700">{suggestion.description}</p>
    </div>
  );
}

// Helper function to get color based on foot strike type
function getFootStrikeColor(
  type: 'forefoot' | 'midfoot' | 'heel' | 'unknown' | undefined, 
  opacity: number = 1
): string {
  const colors = {
    forefoot: `rgba(59, 130, 246, ${opacity})`,    // blue-500
    midfoot: `rgba(16, 185, 129, ${opacity})`,     // emerald-500
    heel: `rgba(239, 68, 68, ${opacity})`,         // red-500
    unknown: `rgba(156, 163, 175, ${opacity})`     // gray-400
  };
  
  return type ? colors[type] : colors.unknown;
}

// Helper function to get description for foot strike type
function getFootStrikeDescription(type: 'forefoot' | 'midfoot' | 'heel' | 'unknown' | undefined): string {
  const descriptions = {
    forefoot: 'Striking with the front of the foot. Common in sprinters and barefoot runners.',
    midfoot: 'Striking with the middle of the foot. Balanced distribution of impact.',
    heel: 'Striking with the heel first. May increase impact forces.',
    unknown: 'Could not determine foot strike pattern.'
  };
  
  return type ? descriptions[type] : descriptions.unknown;
}

