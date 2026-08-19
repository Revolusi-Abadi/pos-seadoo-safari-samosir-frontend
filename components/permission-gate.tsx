"use client"

import type { ReactNode } from "react"

import { useSessionUser } from "@/hooks/use-session-user"
import { hasPermission, type Permission } from "@/lib/rbac"

type PermissionGateProps = {
  permission: Permission
  children: ReactNode
}

export function PermissionGate({ permission, children }: PermissionGateProps) {
  return hasPermission(useSessionUser(), permission) ? children : null
}
