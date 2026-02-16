import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';
import { createScheduledDraw, commitToDraw, executeDraw, getNextDrawTime, generateDrawId } from '@/lib/draw-scheduler';
import { DrawStatus } from '@prisma/client';

const runDrawSchema = z.object({
  drawId: z.string().optional(),
  force: z.boolean().optional(),
});

/**
 * POST /api/draw/run
 * Admin endpoint to manually trigger a draw
 */
export async function POST(request: NextRequest) {
  try {
    // Verify admin
    const session = await getServerSession(authOptions);
    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Unauthorized. Admin access required.' },
        { status: 403 }
      );
    }
    
    // Parse request
    const body = await request.json();
    const { drawId: requestedDrawId, force } = runDrawSchema.parse(body);
    
    let targetDrawId = requestedDrawId;
    
    // If no drawId provided, use current/next draw
    if (!targetDrawId) {
      const nextDrawTime = getNextDrawTime();
      const hour = nextDrawTime.getHours();
      targetDrawId = generateDrawId(nextDrawTime, hour);
    }
    
    // Check if draw exists
    let draw = await prisma.draw.findUnique({
      where: { drawId: targetDrawId },
    });
    
    // Create if doesn't exist
    if (!draw) {
      const drawDate = new Date(targetDrawId.split('-').slice(0, 3).join('-'));
      const hour = parseInt(targetDrawId.split('-')[3]);
      draw = await createScheduledDraw(drawDate, hour);
    }
    
    // Check if already completed
    if (draw.status === DrawStatus.COMPLETED && !force) {
      return NextResponse.json(
        { error: 'Draw already completed', draw },
        { status: 409 }
      );
    }
    
    // Commit if not committed
    if (draw.status === DrawStatus.SCHEDULED) {
      await commitToDraw(targetDrawId);
    }
    
    // Execute draw
    const completedDraw = await executeDraw(targetDrawId);
    
    // Log admin action
    await prisma.auditLog.create({
      data: {
        action: 'DRAW_MANUALLY_TRIGGERED',
        entityType: 'Draw',
        entityId: completedDraw.id,
        userId: session.user.id,
        newValue: { 
          drawId: targetDrawId, 
          winningNumber: completedDraw.winningNumber,
          adminEmail: session.user.email,
        },
      },
    });
    
    return NextResponse.json({
      success: true,
      draw: completedDraw,
    });
    
  } catch (error) {
    console.error('Draw run error:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request', details: error.errors },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { error: 'Failed to run draw', message: (error as Error).message },
      { status: 500 }
    );
  }
}
