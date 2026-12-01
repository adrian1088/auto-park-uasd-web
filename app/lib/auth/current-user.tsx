"use client";

import { createContext, useContext } from "react";

export type UserRole = "admin" | "operator" | "user";

export type CurrentUser = {
  id: number;
  email: string;
  name: string;
  role: UserRole;
  status: string;
};

export function isUserRole(role: unknown): role is UserRole {
  console.log("🚀 ~ isUserRole ~ role:", role)
  return role === "admin" || role === "operator" || role === "user";
}

export function isStaff(role: UserRole): boolean {
  return role === "admin" || role === "operator";
}

export const CurrentUserContext = createContext<CurrentUser | null>(null);

export function useCurrentUser(): CurrentUser {
  const user = useContext(CurrentUserContext);
  if (!user) throw new Error("No hay un usuario autenticado disponible.");
  return user;
}
