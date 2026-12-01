"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Alert, Button, Result, Spin } from "antd";
import AppShellLayout from "../components/layout/AppShellLayout";
import { getCurrentUser, logout } from "../lib/api/auth";
import {
  CurrentUserContext,
  isStaff,
  type CurrentUser,
} from "../lib/auth/current-user";
import { SIDEBAR_NAV_ITEMS } from "../components/layout/SideNav";
import Link from "next/link";

const LayoutShell = ({ children }: { children: React.ReactNode }) => {
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const pathname = usePathname();
  const router = useRouter();

  // ATAJO DE TECLADO: Ctrl + Shift + E para abrir la pantalla de entrada (/entrance) en nueva pestaña
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        currentUser &&
        isStaff(currentUser.role) &&
        event.ctrlKey &&
        event.shiftKey &&
        event.key.toLowerCase() === "e"
      ) {
        event.preventDefault();
        window.open("/customer-panel", "_blank");
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [currentUser]);

  // Carga el usuario autenticado (/me) al entrar a las rutas privadas, p. ej. tras el sign-in.
  useEffect(() => {
    let active = true;
    getCurrentUser()
      .then((response) => {
        if (active) {
          setCurrentUser(response);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setLoadError(
            error instanceof Error ? error.message : "Error desconocido.",
          );
        }
      });
    return () => {
      active = false;
    };
  }, [attempt]);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
    } catch {
      // la sesión local se limpia
    } finally {
      router.replace("/sign-in");
      setIsLoggingOut(false);
    }
  };

  if (loadError) {
    return (
      <Alert
        type="error"
        showIcon
        title="No se pudo verificar la sesión."
        description={loadError}
        action={
          <Button
            onClick={() => {
              setLoadError(null);
              setAttempt((value) => value + 1);
            }}
          >
            Reintentar
          </Button>
        }
      />
    );
  }

  if (!currentUser) {
    return <Spin fullscreen description="Verificando sesión..." />;
  }

  const staff = isStaff(currentUser.role);
  const canAccess =
    staff || pathname === "/reservations" || pathname.startsWith("/reservations/");

  return (
    <CurrentUserContext.Provider value={currentUser}>
      <AppShellLayout
        pathname={pathname}
        visibleItems={
          staff
            ? SIDEBAR_NAV_ITEMS
            : SIDEBAR_NAV_ITEMS.filter((item) => item.key === "reservations")
        }
        currentUser={currentUser}
        handleSignOut={handleLogout}
        isSigningOut={isLoggingOut}
      >
        {canAccess ? (
          children
        ) : (
          <Result
            status="403"
            title="Acceso denegado"
            subTitle="No tienes permiso para acceder a esta pantalla."
            extra={<Link href="/reservations">Ir a reservaciones</Link>}
          />
        )}
      </AppShellLayout>
    </CurrentUserContext.Provider>
  );
};

export default LayoutShell;
