import { NextRequest, NextResponse } from 'next/server'
import { jwtVerify } from 'jose'

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'vitc-portal-jwt-secret-2024'
)

const protectedRoutes = ['/dashboard', '/timetable', '/subjects', '/exams', '/circulars', '/chat']

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  const isProtected = protectedRoutes.some(
    (route) => pathname === route || pathname.startsWith(route + '/')
  )
  if (!isProtected) return NextResponse.next()

  const token = request.cookies.get('vitc-token')?.value
  if (!token) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  try {
    await jwtVerify(token, JWT_SECRET)
    return NextResponse.next()
  } catch {
    const response = NextResponse.redirect(new URL('/login', request.url))
    response.cookies.delete('vitc-token')
    return response
  }
}

export const config = {
  matcher: ['/dashboard/:path*', '/timetable/:path*', '/subjects/:path*', '/exams/:path*', '/circulars/:path*', '/chat/:path*'],
}
