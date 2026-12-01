import {
  AppstoreOutlined,
  LoginOutlined,    
  LogoutOutlined,
  CalendarOutlined,
  CreditCardOutlined,
  UsergroupAddOutlined,
  SettingOutlined,
  TagOutlined,
} from "@ant-design/icons";

export type SidebarNavItemConfig = {
  key: string;
  label: string;
  href?: string;
  icon?: React.ReactNode;
  matchPrefixes?: string[];
  requiredPermission?: string;
  children?: SidebarNavItemConfig[];
};

type SidebarNavMatch = {
  key: string;
  score: number;
  openKeys: string[];
};

function getMatchScore(pathname: string, matchPrefixes: string[] = []): number {
  return matchPrefixes.reduce((bestScore, prefix) => {
    if (prefix === "/") {
      return pathname === "/" ? Math.max(bestScore, 1) : bestScore;
    }

    if (!pathname.startsWith(prefix)) {
      return bestScore;
    }

    return Math.max(bestScore, prefix.length);
  }, -1);
}

function findBestSidebarNavMatch(
  pathname: string,
  items: SidebarNavItemConfig[],
  parentKeys: string[] = [],
): SidebarNavMatch | undefined {
  let bestMatch: SidebarNavMatch | undefined;

  for (const item of items) {
    const ownMatchScore = getMatchScore(pathname, item.matchPrefixes);

    if (
      ownMatchScore >= 0 &&
      (!bestMatch ||
        ownMatchScore > bestMatch.score ||
        (ownMatchScore === bestMatch.score &&
          parentKeys.length > bestMatch.openKeys.length))
    ) {
      bestMatch = {
        key: item.key,
        score: ownMatchScore,
        openKeys: parentKeys,
      };
    }

    if (!item.children?.length) {
      continue;
    }

    const childMatch = findBestSidebarNavMatch(pathname, item.children, [
      ...parentKeys,
      item.key,
    ]);

    if (
      childMatch &&
      (!bestMatch ||
        childMatch.score > bestMatch.score ||
        (childMatch.score === bestMatch.score &&
          childMatch.openKeys.length > bestMatch.openKeys.length))
    ) {
      bestMatch = childMatch;
    }
  }

  return bestMatch;
}

export function getSidebarNavState(
  pathname: string,
  items: SidebarNavItemConfig[],
) {
  const matchedItem = findBestSidebarNavMatch(pathname, items);

  return {
    selectedKey: matchedItem?.key ?? "dashboard",
    openKeys: matchedItem?.openKeys ?? [],
  };
}

export const SIDEBAR_NAV_ITEMS: SidebarNavItemConfig[] = [
  {
    key: "dashboard",
    href: "/",
    label: "Dashboard",
    icon: <AppstoreOutlined />,
    matchPrefixes: ["/"],
  },
  {
key: "check-in",
    href: "/check-in",
    icon: <LoginOutlined />,
    label: "Check-In",
    matchPrefixes: ["/check-in"],
  },
  {
    key: "check-out",
    href: "/check-out",
    icon: <LogoutOutlined />,
    label: "Check-Out",
    matchPrefixes: ["/check-out"],
  },
  {
    key: "reservations",
    label: "Reservaciones",
    href: "/reservations",
    icon: <CalendarOutlined />,
    matchPrefixes: ["/reservations"],
  },
  {
    key: "subscriptions", // nuevo lo puse para clientes fijos
    label: "Clientes Fijos",
    href: "/subscriptions",
    icon: <UsergroupAddOutlined />,
    matchPrefixes: ["/subscriptions"],
  },
  {
    key: "payments",
    label: "Pagos",
    href: "/payments",
    icon: <CreditCardOutlined />,
    matchPrefixes: ["/payments"],
  },
  {
    key: "tickets",
    label: "Tickets",
    href: "/tickets",
    icon: <TagOutlined />,
    matchPrefixes: ["/tickets"],
  },
  {
    key: "settings",
    icon: <SettingOutlined />,
    label: "Configuraciones",
    matchPrefixes: ["/settings"],
    children: [
      {
        key: "users",
        label: "Usuarios",
        href: "/settings/users",
        matchPrefixes: ["/settings/users"],
      },
      {
        key: "audit-logs",
        label: "Registros de auditoría",
        href: "/settings/audit-logs",
        matchPrefixes: ["/settings/audit-logs"],
      },
      {
        key: "rates",
        label: "Tarifas",
        href: "/settings/rates",
        matchPrefixes: ["/settings/rates"],
      },
      {
        key: "profile",
        href: "/settings/lots",
        label: "Localidades de estacionamiento",
        matchPrefixes: ["/settings/lots"],
      },
      {
        key: "floors",
        href: "/settings/floors",
        label: "Pisos de estacionamiento",
        matchPrefixes: ["/settings/floors"],
      },
      {
        key: "spaces",
        href: "/settings/spaces",
        label: "Espacios de estacionamiento",
        matchPrefixes: ["/settings/spaces"],
      },
    ],
  },
];
