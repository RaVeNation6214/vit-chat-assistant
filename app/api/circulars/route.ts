import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { verifyToken } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(_request: NextRequest) {
  try {
    const cookieStore = cookies()
    const token = cookieStore.get('vitc-token')?.value

    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const payload = verifyToken(token)

    if (!payload) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 })
    }

    const circulars = await prisma.circular.findMany({
      orderBy: { date_posted: 'desc' },
      select: {
        id: true,
        title: true,
        content: true,
        date_posted: true,
      },
    })

    return NextResponse.json({ circulars })
  } catch (error) {
    console.error('Circulars error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
