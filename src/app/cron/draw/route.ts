import { NextRequest, NextResponse } from 'next/server';
import { createScheduledDraw, commitToDraw, executeDraw, getCurrentDrawSlot, backfillMissedDraws } from '@/lib/draw-scheduler';
import { prisma } from '@/lib/prisma';

/**
 * GET /cron/draw
 * Cron endpoint for scheduled draws
 * Should be called by a cron job every minute
 * 
 * Expected cron pattern: * * * * * (every minute)
 * Or specific times: 0 16,20 * * * (at 4PM and 8PM)
 * 
 * Security: This should be protected by a secret key in production
 */
export async function GET(request: NextRequest) {
  try {
    // Verify cron secret (basic security)
    const authHeader = request.headers.get('authorization');
    const cronSecret = process.env.CRON_SECRET;
    
    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    const results = {
      backfill: null as any,
      currentDraw: null as any,
    };
    
    // 1. Backfill any missed draws
    results.backfill = await backfillMissedDraws();
    
    // 2. Check for current draw slot
    const currentSlot = getCurrentDrawSlot();
    
    if (currentSlot) {
      const { date, hour } = currentSlot;
      
      // Create/get draw
      let draw = await prisma.draw.findUnique({
        where: { 
          drawId: `${date.toISOString().split('T')[0]}-${hour}` 
        },
      });
      
      if (!draw) {
        draw = await createScheduledDraw(date, hour);
      }
      
      // Commit if scheduled
      if (draw.status === 'SCHEDULED') {
        await commitToDraw(draw.drawId);
      }
      
      // Execute if committed (give 5 minutes grace period after draw time)
      const drawTime = new Date(draw.drawDate);
      drawTime.setHours(hour, 0, 0, 0);
      const fiveMinutesAfter = new Date(drawTime.getTime() + 5 * 60000);
      const now = new Date();
      
      if (draw.status === 'COMMITTED' && now >= fiveMinutesAfter) {
        const completed = await executeDraw(draw.drawId);
        results.currentDraw = {
          drawId: completed.drawId,
          winningNumber: completed.winningNumber,
          status: completed.status,
        };
      }
    }
    
    return NextResponse.json({
      success: true,
      timestamp: new Date().toISOString(),
      results,
    });
    
  } catch (error) {
    console.error('Cron draw error:', error);
    return NextResponse.json(
      { error: 'Cron execution failed', message: (error as Error).message },
      { status: 500 }
    );
  }
}
