"use client";

import { createContext, type ReactNode } from "react";

export const WorkspaceGuestContext = createContext(true);

export function WorkspaceGuestProvider({ isGuest, children }: { isGuest: boolean; children: ReactNode }) {
  return <WorkspaceGuestContext value={isGuest}>{children}</WorkspaceGuestContext>;
}
