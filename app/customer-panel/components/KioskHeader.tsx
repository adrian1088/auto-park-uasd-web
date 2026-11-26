"use client";

import React from "react";
import { Dropdown, Typography } from "antd";
import type { ParkingLot } from "@/app/lib/api/lots";

const { Title } = Typography;

interface KioskHeaderProps {
  lots: ParkingLot[];
  selectedLotId: number;
  currentLocationName: string;
  liveDate: string;
  liveTime: string;
  formatLotDisplayName: (rawName?: string | null) => string;
  onSelectLot: (lotId: number) => void;
  onCycleLot: () => void;
}

export function KioskHeader({
  lots,
  selectedLotId,
  currentLocationName,
  liveDate,
  liveTime,
  formatLotDisplayName,
  onSelectLot,
  onCycleLot,
}: KioskHeaderProps) {
  return (
    <header className="kiosk-header" style={{ marginBottom: 0, padding: "6px 16px" }}>
      <div
        className="kiosk-header-left"
        style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}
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
              onSelectLot(Number(key));
            },
          }}
        >
          <span
            onDoubleClick={onCycleLot}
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

      <div className="kiosk-clock-container">
        <div className="kiosk-clock-wrapper">
          <span className="kiosk-date-text">{liveDate}</span>
          <span className="kiosk-time-text">{liveTime}</span>
        </div>
      </div>
    </header>
  );
}