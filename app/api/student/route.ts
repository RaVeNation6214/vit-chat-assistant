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

    const student = await prisma.student.findUnique({
      where: { id: payload.studentId },
      include: {
        enrollments: {
          include: {
            subject: {
              select: {
                code: true,
                title: true,
                credits: true,
              },
            },
          },
        },
        timetable: {
          include: {
            subject: {
              select: {
                code: true,
                title: true,
              },
            },
          },
          orderBy: [{ day: 'asc' }, { start_time: 'asc' }],
        },
        exams: {
          include: {
            subject: {
              select: {
                code: true,
                title: true,
              },
            },
          },
          orderBy: { exam_date: 'asc' },
        },
      },
    })

    if (!student) {
      return NextResponse.json({ error: 'Student not found' }, { status: 404 })
    }

    // Remove password from response
    const { password: _password, ...studentData } = student

    return NextResponse.json({ student: studentData })
  } catch (error) {
    console.error('Student data error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
