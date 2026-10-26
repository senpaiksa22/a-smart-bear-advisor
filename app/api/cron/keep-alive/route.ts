import { NextRequest, NextResponse } from 'next/server';
import { pingDatabase } from '@/lib/db';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization');
    const cronSecret = process.env.CRON_SECRET;

    // Optional secret verification if CRON_SECRET is configured
    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      const url = new URL(request.url);
      const tokenQuery = url.searchParams.get('token');
      if (tokenQuery !== cronSecret) {
        return NextResponse.json(
          { success: false, error: 'Unauthorized keep-alive request' },
          { status: 401 }
        );
      }
    }

    const result = await pingDatabase();

    return NextResponse.json(
      {
        success: true,
        message: 'Supabase database pinged successfully to prevent inactivity auto-pause',
        data: result,
      },
      {
        status: 200,
        headers: {
          'Cache-Control': 'no-store, max-age=0',
        },
      }
    );
  } catch (error: any) {
    console.error('Keep-alive cron ping error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error?.message || 'Database ping failed',
      },
      { status: 500 }
    );
  }
}
