import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// Fallback interpretations when AI is unavailable
const fallbackInterpretations = [
  "Your dream suggests a journey of self-discovery. The symbols you've encountered point to hidden aspects of your psyche seeking recognition. This dream invites you to explore the depths of your subconscious mind.",
  "This dream reflects your inner emotional landscape. The imagery suggests you are processing complex feelings and experiences. Pay attention to what your intuition is telling you.",
  "Your subconscious is working through important life themes. This dream may represent a transformation or transition you're experiencing. Trust the wisdom of your sleeping mind.",
  "The dream realm has shown you something significant. Your mind is integrating recent experiences and preparing you for new beginnings. Consider what changes you might need to embrace.",
  "This nocturnal vision speaks to your deepest hopes and fears. The dream symbols are personal messages from your unconscious, guiding you toward greater self-awareness.",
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

    let interpretation: string;

    try {
      // Try to use AI interpretation
      const ZAI = await import('z-ai-web-dev-sdk');
      const zai = await ZAI.default.create();

      const systemPrompt = `You are a mystical dream interpreter with deep knowledge of Jungian psychology, symbolism, and the collective unconscious. You interpret dreams in a poetic, insightful way that helps people understand their subconscious mind. Keep interpretations concise but meaningful (2-3 paragraphs max).`;

      const userPrompt = `Please interpret this dream:

Title: ${title}
Mood: ${mood || 'mysterious'}
Dream Description: ${description}

Provide a thoughtful interpretation of the symbols, emotions, and possible meanings. Be mystical but grounded.`;

      // Set a timeout for the AI request
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000);

      try {
        const completion = await zai.chat.completions.create({
          messages: [
            { role: 'assistant', content: systemPrompt },
            { role: 'user', content: userPrompt }
          ],
          thinking: { type: 'disabled' }
        });
        
        clearTimeout(timeoutId);
        
        interpretation = completion.choices[0]?.message?.content || getFallbackInterpretation(title);
      } catch (aiError) {
        clearTimeout(timeoutId);
        console.log('AI interpretation failed, using fallback:', aiError);
        interpretation = getFallbackInterpretation(title);
      }
    } catch (importError) {
      console.log('AI SDK not available, using fallback interpretation');
      interpretation = getFallbackInterpretation(title);
    }

    // Save interpretation to database
    try {
      await db.dream.update({
        where: { id: dreamId },
        data: { interpretation },
      });
    } catch (dbError) {
      console.log('Database update failed, but returning interpretation anyway');
    }

    return NextResponse.json({ 
      success: true, 
      interpretation 
    });
  } catch (error) {
    console.error('Error interpreting dream:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to interpret dream' },
      { status: 500 }
    );
  }
}

function getFallbackInterpretation(title: string): string {
  const hash = title.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const index = hash % fallbackInterpretations.length;
  return fallbackInterpretations[index] + `\n\nThe title "${title}" holds special significance in your dream journey. Consider how it relates to your waking life.`;
}
