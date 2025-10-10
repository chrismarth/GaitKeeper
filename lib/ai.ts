/**
 * AI integration using Anthropic Claude for gait analysis suggestions
 */

import Anthropic from '@anthropic-ai/sdk';
import { GaitMetrics } from './metrics';

// Validate API key is present
if (!process.env.ANTHROPIC_API_KEY) {
  console.error('ANTHROPIC_API_KEY is not set in environment variables');
} else {
  const key = process.env.ANTHROPIC_API_KEY;
  console.log('API Key loaded - starts with:', key.substring(0, 10));
  console.log('API Key length:', key.length);
  console.log('API Key format valid:', key.startsWith('sk-ant-'));
}

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

export interface GaitSuggestion {
  category: 'posture' | 'cadence' | 'stride' | 'footstrike' | 'general';
  title: string;
  description: string;
  priority: 'high' | 'medium' | 'low';
}

export async function generateGaitSuggestions(
  metrics: GaitMetrics
): Promise<GaitSuggestion[]> {
  const prompt = buildAnalysisPrompt(metrics);

  console.log('Attempting to call Anthropic API...');
  console.log('Using model: claude-sonnet-4-20250514');
  
  const message = await anthropic.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 2000,
    messages: [
      {
        role: 'user',
        content: prompt,
      },
    ],
  });

  const content = message.content[0];
  if (content.type !== 'text') {
    throw new Error('Unexpected response type from Claude');
  }

  return parseSuggestions(content.text);
}

export async function chatAboutGait(
  metrics: GaitMetrics,
  conversationHistory: { role: 'user' | 'assistant'; content: string }[],
  userMessage: string
): Promise<string> {
  const systemPrompt = buildChatSystemPrompt(metrics);

  const messages = [
    ...conversationHistory.map(msg => ({
      role: msg.role as 'user' | 'assistant',
      content: msg.content,
    })),
    {
      role: 'user' as const,
      content: userMessage,
    },
  ];

  const message = await anthropic.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 1500,
    system: systemPrompt,
    messages,
  });

  const content = message.content[0];
  if (content.type !== 'text') {
    throw new Error('Unexpected response type from Claude');
  }

  return content.text;
}

function buildAnalysisPrompt(metrics: GaitMetrics): string {
  return `You are an expert running coach and biomechanics specialist. Analyze the following gait metrics from a runner's video analysis and provide specific, actionable suggestions for improvement.

Gait Metrics:
- Cadence: ${metrics.cadence ? `${metrics.cadence.toFixed(1)} steps/min` : 'Not available'}
- Average Stride Length: ${metrics.avgStrideLength ? `${metrics.avgStrideLength.toFixed(1)} pixels (relative)` : 'Not available'}
- Foot Strike Type: ${metrics.footStrikeType}
- Foot Strike Position (relative to COG): ${metrics.avgFootStrikePosition ? `${metrics.avgFootStrikePosition.toFixed(1)} pixels` : 'Not available'}
- Joint Loads: ${metrics.estimatedLoads.map(load => `${load.joint}: ${load.avgLoad.toFixed(1)} ${load.unit} (peak: ${load.peakLoad.toFixed(1)} ${load.unit})`).join(', ')}

Based on these metrics, provide 3-5 specific suggestions for improving running form. For each suggestion, provide:
1. Category (posture, cadence, stride, footstrike, or general)
2. A brief title (max 10 words)
3. A detailed description explaining the issue and how to fix it (2-3 sentences)
4. Priority level (high, medium, or low)

Format your response as a JSON array of objects with these fields: category, title, description, priority.

Example format:
[
  {
    "category": "cadence",
    "title": "Increase cadence to reduce impact",
    "description": "Your current cadence of 160 spm is below the optimal range of 170-180 spm. Increasing your step rate will reduce ground contact time and impact forces on your joints. Try using a metronome app to gradually increase your cadence by 5% over several weeks.",
    "priority": "high"
  }
]

Provide only the JSON array, no additional text.`;
}

function buildChatSystemPrompt(metrics: GaitMetrics): string {
  return `You are an expert running coach and biomechanics specialist helping a runner understand their gait analysis. 

The runner's current metrics are:
- Cadence: ${metrics.cadence ? `${metrics.cadence.toFixed(1)} steps/min` : 'Not available'}
- Average Stride Length: ${metrics.avgStrideLength ? `${metrics.avgStrideLength.toFixed(1)} pixels (relative)` : 'Not available'}
- Foot Strike Type: ${metrics.footStrikeType}
- Foot Strike Position: ${metrics.avgFootStrikePosition ? `${metrics.avgFootStrikePosition.toFixed(1)} pixels relative to center of gravity` : 'Not available'}
- Joint Loads: ${metrics.estimatedLoads.map(load => `${load.joint}: ${load.avgLoad.toFixed(1)} ${load.unit} (peak: ${load.peakLoad.toFixed(1)} ${load.unit})`).join(', ')}

Answer questions about their running form, provide explanations, and offer specific advice. Be encouraging but honest about areas that need improvement. Keep responses concise and actionable.`;
}

function parseSuggestions(text: string): GaitSuggestion[] {
  try {
    // Extract JSON from the response (in case there's extra text)
    const jsonMatch = text.match(/\[[\s\S]*\]/);
    if (!jsonMatch) {
      throw new Error('No JSON array found in response');
    }

    const suggestions = JSON.parse(jsonMatch[0]);
    
    // Validate the structure
    if (!Array.isArray(suggestions)) {
      throw new Error('Response is not an array');
    }

    return suggestions.map((s: any) => ({
      category: s.category || 'general',
      title: s.title || 'Suggestion',
      description: s.description || '',
      priority: s.priority || 'medium',
    }));
  } catch (error) {
    console.error('Error parsing suggestions:', error);
    // Return a fallback suggestion
    return [
      {
        category: 'general',
        title: 'Review your form',
        description: 'Based on your gait analysis, consider working with a running coach to improve your technique.',
        priority: 'medium',
      },
    ];
  }
}
