"use client"

import type { ReactNode } from "react"

import { useSessionUser } from "@/hooks/use-session-user"
import { hasPermission, type Permission } from "@/lib/rbac"

type PermissionGateProps = {
  permission: Permission
  children: ReactNode
  fallback?: ReactNode
}

export function PermissionGate({ permission, children, fallback = null }: PermissionGateProps) {
  return hasPermission(useSessionUser(), permission) ? children : fallback
}
