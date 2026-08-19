"use client"

import { useSyncExternalStore } from "react"

import { getSessionUser, subscribeToSession } from "@/lib/api-client"

export function useSessionUser() {
  return useSyncExternalStore(subscribeToSession, getSessionUser, () => null)
}
