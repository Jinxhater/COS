import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET - Fetch all dreams
export async function GET() {
  try {
    const dreams = await db.dream.findMany({
      orderBy: {
        createdAt: 'desc',
      },
    });

    return NextResponse.json({ success: true, dreams });
  } catch (error) {
    console.error('Error fetching dreams:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch dreams' },
      { status: 500 }
    );
  }
}

// POST - Create a new dream
export async function POST(req: NextRequest) {
  try {
    const { title, description, mood } = await req.json();

    if (!title || !description) {
      return NextResponse.json(
        { success: false, error: 'Title and description are required' },
        { status: 400 }
      );
    }

    const dream = await db.dream.create({
      data: {
        title,
        description,
        mood: mood || 'mysterious',
      },
    });

    return NextResponse.json({ success: true, dream });
  } catch (error) {
    console.error('Error creating dream:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create dream' },
      { status: 500 }
    );
  }
}

// DELETE - Delete a dream
export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'Dream ID is required' },
        { status: 400 }
      );
    }

    await db.dream.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting dream:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to delete dream' },
      { status: 500 }
    );
  }
}

// PATCH - Update a dream (for favoriting, interpretation, image)
export async function PATCH(req: NextRequest) {
  try {
    const data = await req.json();
    const { id } = data;

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'Dream ID is required' },
        { status: 400 }
      );
    }

    // Extract updatable fields
    const updateData: Record<string, unknown> = {};
    if (data.isFavorite !== undefined) {
      updateData.isFavorite = data.isFavorite;
      updateData.starredAt = data.isFavorite ? new Date() : null;
    }
    if (data.interpretation !== undefined) updateData.interpretation = data.interpretation;
    if (data.imageUrl !== undefined) updateData.imageUrl = data.imageUrl;
    if (data.imagePrompt !== undefined) updateData.imagePrompt = data.imagePrompt;
    if (data.audioUrl !== undefined) updateData.audioUrl = data.audioUrl;

    const dream = await db.dream.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json({ success: true, dream });
  } catch (error) {
    console.error('Error updating dream:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update dream' },
      { status: 500 }
    );
  }
}
