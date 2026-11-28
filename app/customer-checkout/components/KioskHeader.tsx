"use client";

import React, { useEffect, useState } from "react";
import { Dropdown, Typography } from "antd";
import { getParkingLots, type ParkingLot } from "@/app/lib/api/lots";

const { Title } = Typography;

const DEFAULT_LOT_ID = 3;

const formatLotDisplayName = (rawName?: string | null): string => {
  if (!rawName) return "Recinto UASD Baní";
  const cleaned = rawName.replace(/[-_]+/g, " ").trim();
  if (!cleaned) return "Recinto UASD Baní";

  const specialUpper = new Map<string, string>([
    ["uasd", "UASD"],
    ["rd", "RD"],
    ["dn", "DN"],
  ]);

  return cleaned
    .split(/\s+/)
    .map((word) => {
      const lower = word.toLowerCase();
      if (specialUpper.has(lower)) return specialUpper.get(lower)!;
      if (lower === "bani" || lower === "baní") return "Baní";
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(" ");
};

interface KioskHeaderProps {
  selectedLotId: number;
  setSelectedLotId: (id: number) => void;
}

export function KioskHeader({ selectedLotId, setSelectedLotId }: KioskHeaderProps) {
  const [lots, setLots] = useState<ParkingLot[]>([]);
  const [lotsLoading, setLotsLoading] = useState<boolean>(true);

  const [liveTime, setLiveTime] = useState("12:00:00");
  const [liveDate, setLiveDate] = useState("miércoles, 25 de noviembre de 2026");

  const existsId = (data: ParkingLot[], id: number) =>
    data.some((l) => Number(l.id) === Number(id));

  useEffect(() => {
    let active = true;
    getParkingLots()
      .then((data) => {
        if (!active || !Array.isArray(data) || data.length === 0) return;
        setLots(data);
        const defaultLot = data.find((l) => Number(l.id) === DEFAULT_LOT_ID);
        setSelectedLotId(
          existsId(data, selectedLotId)
            ? selectedLotId
            : defaultLot
              ? Number(defaultLot.id)
              : Number(data[0].id)
        );
      })
      .catch((err) => {
        console.error("[Header lots]", err);
      })
      .finally(() => {
        if (active) setLotsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [setSelectedLotId, selectedLotId]);

  useEffect(() => {
    const tick = () => {
      const now = new Date();
      setLiveTime(
        now.toLocaleTimeString("es-DO", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false,
        }),
      );
      setLiveDate(
        now.toLocaleDateString("es-DO", {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
        }),
      );
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  const selectedLot = lots.find((l) => Number(l.id) === Number(selectedLotId));
  const currentLocationName = lotsLoading
    ? "Cargando localidad..."
    : formatLotDisplayName(selectedLot?.name);

  const handleCycleLot = () => {
    if (lots.length <= 1) return;
    const currentIndex = lots.findIndex((l) => Number(l.id) === Number(selectedLotId));
    const nextLot = lots[(currentIndex + 1) % lots.length];
    if (!nextLot) return;
    setSelectedLotId(Number(nextLot.id));
  };

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        zIndex: 1000,
        width: "100%",
        padding: "8px 12px 0 12px",
        boxSizing: "border-box",
      }}
    >
      <header
        style={{
          width: "100%",
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          padding: "10px 24px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          boxSizing: "border-box",
          boxShadow: "0 4px 16px -4px rgba(15, 23, 42, 0.08)",
          flexShrink: 0,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            flexWrap: "wrap",
          }}
        >
          <Title level={4} className="kiosk-title" style={{ margin: 0 }}>
            AUTOPARK
          </Title>

          <span
            style={{
              width: 1,
              height: 16,
              backgroundColor: "#cbd5e1",
              display: "inline-block",
            }}
          />

          <Dropdown
            trigger={["contextMenu"]}
            menu={{
              selectedKeys: [String(selectedLotId)],
              items: lots.map((lot) => ({
                key: String(lot.id),
                label: formatLotDisplayName(lot.name),
              })),
              onClick: ({ key }) => {
                setSelectedLotId(Number(key));
              },
            }}
          >
            <span
              onDoubleClick={handleCycleLot}
              style={{
                display: "inline-flex",
                alignItems: "center",
                padding: "3px 10px",
                borderRadius: 999,
                backgroundColor: "#eff6ff",
                border: "1px solid #bfdbfe",
                color: "#1e3a8a",
                fontSize: 12.5,
                fontWeight: 600,
                letterSpacing: "0.015em",
                userSelect: "none",
                cursor: "default",
              }}
            >
              {currentLocationName}
            </span>
          </Dropdown>
        </div>

        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start" }}>
          <span
            style={{
              fontSize: 13,
              color: "#64748b",
              textTransform: "capitalize",
              lineHeight: 1.25,
              fontWeight: 400,
            }}
          >
            {liveDate}
          </span>
          <span
            style={{
              fontSize: 14,
              fontWeight: 400,
              fontVariantNumeric: "tabular-nums",
              color: "#0f172a",
              fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
              lineHeight: 1.35,
            }}
          >
            {liveTime}
          </span>
        </div>
      </header>
    </div>
  );
}