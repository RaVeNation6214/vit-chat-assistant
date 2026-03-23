import jwt from 'jsonwebtoken'
import bcrypt from 'bcryptjs'
import { NextRequest } from 'next/server'
import { prisma } from './prisma'

const JWT_SECRET = process.env.JWT_SECRET || 'vitc-portal-jwt-secret-2024'

export interface JWTPayload {
  studentId: string
  reg_no: string
  name: string
}

export function signToken(payload: JWTPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' })
}

export function verifyToken(token: string): JWTPayload | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as JWTPayload
    return decoded
  } catch {
    return null
  }
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10)
}

export async function comparePassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash)
}

export async function getSession(request: NextRequest) {
  const token =
    request.cookies.get('vitc-token')?.value ||
    request.headers.get('authorization')?.replace('Bearer ', '')

  if (!token) return null

  const payload = verifyToken(token)
  if (!payload) return null

  const student = await prisma.student.findUnique({
    where: { id: payload.studentId },
  })

  return student
}
