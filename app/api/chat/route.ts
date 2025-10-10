import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { chatAboutGait } from '@/lib/ai';
import { GaitMetrics } from '@/lib/metrics';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const videoId = searchParams.get('videoId');

    if (!videoId) {
      return NextResponse.json(
        { error: 'Missing videoId' },
        { status: 400 }
      );
    }

    // Get chat history
    const messages = await prisma.chatMessage.findMany({
      where: { videoId },
      orderBy: { createdAt: 'asc' },
    });

    return NextResponse.json({ messages });
  } catch (error) {
    console.error('Error fetching chat history:', error);
    return NextResponse.json(
      { error: 'Failed to fetch chat history' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const { videoId, message } = await request.json();

    if (!videoId || !message) {
      return NextResponse.json(
        { error: 'Missing videoId or message' },
        { status: 400 }
      );
    }

    // Get analysis and metrics
    const analysis = await prisma.analysis.findUnique({
      where: { videoId },
    });

    if (!analysis || !analysis.metricsData) {
      return NextResponse.json(
        { error: 'Analysis not found or incomplete' },
        { status: 404 }
      );
    }

    const metrics = JSON.parse(analysis.metricsData) as GaitMetrics;

    // Get conversation history
    const history = await prisma.chatMessage.findMany({
      where: { videoId },
      orderBy: { createdAt: 'asc' },
      take: 10, // Limit to last 10 messages
    });

    // Generate response
    const response = await chatAboutGait(
      metrics,
      history.map((msg) => ({
        role: msg.role as 'user' | 'assistant',
        content: msg.content,
      })),
      message
    );

    // Save messages
    await prisma.chatMessage.createMany({
      data: [
        {
          videoId,
          role: 'user',
          content: message,
        },
        {
          videoId,
          role: 'assistant',
          content: response,
        },
      ],
    });

    return NextResponse.json({ response });
  } catch (error) {
    console.error('Chat error:', error);
    return NextResponse.json(
      { error: 'Failed to process chat message' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const videoId = searchParams.get('videoId');

    if (!videoId) {
      return NextResponse.json(
        { error: 'Missing videoId' },
        { status: 400 }
      );
    }

    // Delete all chat messages for this video
    await prisma.chatMessage.deleteMany({
      where: { videoId },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting chat history:', error);
    return NextResponse.json(
      { error: 'Failed to delete chat history' },
      { status: 500 }
    );
  }
}
