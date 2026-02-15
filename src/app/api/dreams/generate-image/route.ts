import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// Placeholder image URLs for when AI generation fails
const placeholderImages = [
  'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024"><defs><linearGradient id="g1" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" style="stop-color:#1a0a2e"/><stop offset="50%" style="stop-color:#2d1b4e"/><stop offset="100%" style="stop-color:#0f0f23"/></linearGradient></defs><rect fill="url(#g1)" width="1024" height="1024"/><circle cx="512" cy="400" r="150" fill="#8b5cf6" opacity="0.3"/><circle cx="300" cy="300" r="100" fill="#a855f7" opacity="0.2"/><circle cx="700" cy="500" r="120" fill="#c084fc" opacity="0.2"/><circle cx="200" cy="700" r="80" fill="#7c3aed" opacity="0.3"/><circle cx="800" cy="200" r="60" fill="#9333ea" opacity="0.4"/><text x="512" y="700" text-anchor="middle" fill="#c4b5fd" font-family="serif" font-size="48" opacity="0.6">✨ Dream ✨</text></svg>`),
];

export async function POST(req: NextRequest) {
  try {
    const { dreamId, title, description, mood } = await req.json();

    if (!dreamId || !title || !description) {
      return NextResponse.json(
        { success: false, error: 'Dream ID, title, and description are required' },
        { status: 400 }
      );
    }

    const moodStyles: Record<string, string> = {
      happy: 'bright, warm colors, golden light, joyful atmosphere',
      mysterious: 'deep purples and blues, ethereal mist, enigmatic shadows',
      scary: 'dark, dramatic lighting, ominous atmosphere, unsettling',
      peaceful: 'soft pastels, serene, calming, tranquil waters',
      exciting: 'vibrant colors, dynamic composition, energetic',
      strange: 'surreal, impossible geometry, dreamlike distortion, Salvador Dali inspired',
    };

    const styleHint = moodStyles[mood as keyof typeof moodStyles] || moodStyles.mysterious;
    const imagePrompt = `Surreal dream landscape: ${description.slice(0, 200)}. ${styleHint}. Fantasy art style, highly detailed, magical, otherworldly, professional digital painting, 4k quality`;

    let imageUrl: string;

    try {
      const ZAI = await import('z-ai-web-dev-sdk');
      const zai = await ZAI.default.create();

      // Set timeout
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 30000);

      try {
        const response = await zai.images.generations.create({
          prompt: imagePrompt,
          size: '1024x1024',
        });
        
        clearTimeout(timeoutId);
        
        const imageBase64 = response.data[0].base64;
        imageUrl = `data:image/png;base64,${imageBase64}`;

        // Try to save to filesystem if available (local development)
        if (process.env.VERCEL !== '1') {
          try {
            const fs = await import('fs');
            const path = await import('path');
            
            const publicDir = path.join(process.cwd(), 'public', 'dream-images');
            if (!fs.existsSync(publicDir)) {
              fs.mkdirSync(publicDir, { recursive: true });
            }

            const filename = `dream-${dreamId}-${Date.now()}.png`;
            const filepath = path.join(publicDir, filename);
            const buffer = Buffer.from(imageBase64, 'base64');
            fs.writeFileSync(filepath, buffer);

            imageUrl = `/dream-images/${filename}`;
          } catch (fsError) {
            // File system not available, use base64
          }
        }
      } catch (aiError) {
        clearTimeout(timeoutId);
        console.log('AI image generation failed, using placeholder:', aiError);
        imageUrl = placeholderImages[0];
      }
    } catch (importError) {
      console.log('AI SDK not available, using placeholder image');
      imageUrl = placeholderImages[0];
    }

    // Update dream in database
    try {
      await db.dream.update({
        where: { id: dreamId },
        data: { 
          imageUrl,
          imagePrompt 
        },
      });
    } catch (dbError) {
      console.log('Database update failed, but returning image anyway');
    }

    return NextResponse.json({ 
      success: true, 
      imageUrl,
      imagePrompt
    });
  } catch (error) {
    console.error('Error generating dream image:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to generate dream image' },
      { status: 500 }
    );
  }
}
