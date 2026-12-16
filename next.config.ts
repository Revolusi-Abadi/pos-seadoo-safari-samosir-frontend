import type { NextConfig } from "next"

const backendApiUrl = (process.env.API_URL ?? "http://localhost:8080/api").replace(/\/+$/, "")
const backendOrigin = backendApiUrl.replace(/\/api$/, "")

const nextConfig: NextConfig = {
	async rewrites() {
		return [
			{
				source: "/api/:path*",
				destination: `${backendApiUrl}/:path*`,
			},
			{
				source: "/uploads/:path*",
				destination: `${backendOrigin}/uploads/:path*`,
			},
		]
	},
}

export default nextConfig
