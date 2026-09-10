import { NextResponse, type NextRequest } from "next/server"

const TOKEN_COOKIE_NAME = "seadoo_jwt_token"

// Rute publik yang dapat diakses tanpa autentikasi
const PUBLIC_PREFIXES = ["/login", "/manifest.json", "/favicon.ico", "/images", "/icons"]

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  const token = request.cookies.get(TOKEN_COOKIE_NAME)?.value

  const isPublic = PUBLIC_PREFIXES.some((prefix) => pathname.startsWith(prefix))

  // Root path routing
  if (pathname === "/") {
    if (token) {
      return NextResponse.redirect(new URL("/dashboard", request.url))
    }
    return NextResponse.redirect(new URL("/login", request.url))
  }

  // Jika sudah login dan membuka /login, alihkan langsung ke dashboard
  if (pathname.startsWith("/login") && token) {
    return NextResponse.redirect(new URL("/dashboard", request.url))
  }

  // Jika belum login dan mengakses halaman yang diproteksi (backoffice)
  if (!isPublic && !token) {
    const loginUrl = new URL("/login", request.url)
    return NextResponse.redirect(loginUrl)
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for:
     * - api routes (/api/*)
     * - Next.js internal static files (_next/static, _next/image)
     * - Static asset directories (/images, /icons)
     * - Static files (*.png, *.jpg, *.ico, *.svg, *.json)
     */
    "/((?!api|_next/static|_next/image|images|icons|favicon.ico|manifest.json).*)",
  ],
}

