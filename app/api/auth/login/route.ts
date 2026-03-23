import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { comparePassword, signToken } from '@/lib/auth'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { reg_no, password } = body
    const trimmedRegNo = reg_no?.trim().toUpperCase()
    const trimmedPassword = password?.trim()

    if (!trimmedRegNo || !trimmedPassword) {
      return NextResponse.json(
        { error: 'Registration number and password are required' },
        { status: 400 }
      )
    }

    const student = await prisma.student.findUnique({
      where: { reg_no: trimmedRegNo },
    })

    if (!student) {
      return NextResponse.json(
        { error: 'Invalid registration number or password' },
        { status: 401 }
      )
    }

    const passwordMatch = await comparePassword(trimmedPassword, student.password)

    if (!passwordMatch) {
      return NextResponse.json(
        { error: 'Invalid registration number or password' },
        { status: 401 }
      )
    }

    const token = signToken({
      studentId: student.id,
      reg_no: student.reg_no,
      name: student.name,
    })

    const response = NextResponse.json({
      success: true,
      student: {
        id: student.id,
        reg_no: student.reg_no,
        name: student.name,
        cgpa: student.cgpa,
      },
    })

    response.cookies.set('vitc-token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60, // 7 days
      path: '/',
    })

    return response
  } catch (error) {
    console.error('Login error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
