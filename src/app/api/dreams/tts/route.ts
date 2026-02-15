import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function POST(req: NextRequest) {
  try {
    const { dreamId, text } = await req.json();

    if (!dreamId || !text) {
      return NextResponse.json(
        { success: false, error: 'Dream ID and text are required' },
        { status: 400 }
      );
    }

    // Truncate text to 1024 characters (TTS API limit)
    const truncatedText = text.length > 1024 ? text.slice(0, 1021) + '...' : text;

    let audioUrl: string;

    try {
      const ZAI = await import('z-ai-web-dev-sdk');
      const zai = await ZAI.default.create();

      // Set timeout
      const timeoutId = setTimeout(() => {
        throw new Error('TTS timeout');
      }, 25000);

      try {
        const response = await zai.audio.tts.create({
          input: truncatedText,
          voice: 'tongtong',
          speed: 0.9,
          response_format: 'wav',
          stream: false,
        });

        clearTimeout(timeoutId);

        const arrayBuffer = await response.arrayBuffer();
        const buffer = Buffer.from(new Uint8Array(arrayBuffer));
        audioUrl = `data:audio/wav;base64,${buffer.toString('base64')}`;

        // Try to save to filesystem if available (local development)
        if (process.env.VERCEL !== '1') {
          try {
            const fs = await import('fs');
            const path = await import('path');
            
            const publicDir = path.join(process.cwd(), 'public', 'dream-audio');
            if (!fs.existsSync(publicDir)) {
              fs.mkdirSync(publicDir, { recursive: true });
            }

            const filename = `dream-${dreamId}-${Date.now()}.wav`;
            const filepath = path.join(publicDir, filename);
            fs.writeFileSync(filepath, buffer);

            audioUrl = `/dream-audio/${filename}`;
          } catch (fsError) {
            // File system not available, use base64
          }
        }
      } catch (ttsError) {
        clearTimeout(timeoutId);
        console.log('TTS generation failed:', ttsError);
        return NextResponse.json({ 
          success: false, 
          error: 'Audio generation temporarily unavailable' 
        });
      }
    } catch (importError) {
      console.log('AI SDK not available for TTS');
      return NextResponse.json({ 
        success: false, 
        error: 'Audio generation not available' 
      });
    }

    // Update dream in database
    try {
      await db.dream.update({
        where: { id: dreamId },
        data: { audioUrl },
      });
    } catch (dbError) {
      console.log('Database update failed, but returning audio anyway');
    }

    return NextResponse.json({ 
      success: true, 
      audioUrl 
    });
  } catch (error) {
    console.error('Error generating TTS:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to generate audio' },
      { status: 500 }
    );
  }
}
