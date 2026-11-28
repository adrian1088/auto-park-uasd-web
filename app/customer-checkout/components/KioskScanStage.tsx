"use client";

import React, { useState } from "react";
import { Alert, Badge, Button, Flex, Input, Typography } from "antd";
import {
  CarOutlined,
  DownOutlined,
  QrcodeOutlined,
  ReloadOutlined,
  ScanOutlined,
  SearchOutlined,
  UpOutlined,
} from "@ant-design/icons";
import type { Ticket } from "@/app/lib/api/tickets";

const { Title, Text } = Typography;

interface KioskScanStageProps {
  qrInput: string;
  setQrInput: (val: string) => void;
  lookupError: string | null;
  setLookupError: (val: string | null) => void;
  searchingTicket: boolean;
  handleScanOrSearch: (overrideValue?: string) => void;
  activeTickets: Ticket[];
  loadActiveTickets: () => void;
  loadingActiveList: boolean;
  openTicketForCheckout: (ticket: Ticket) => void;
  ticketPlate: (ticket: Ticket) => string;
  monoFont: string;
}

export function KioskScanStage({
  qrInput,
  setQrInput,
  lookupError,
  setLookupError,
  searchingTicket,
  handleScanOrSearch,
  activeTickets,
  loadActiveTickets,
  loadingActiveList,
  openTicketForCheckout,
  ticketPlate,
  monoFont,
}: KioskScanStageProps) {
  const [showQuickTickets, setShowQuickTickets] = useState(false);

  return (
    <Flex vertical gap={24}>
      <Flex justify="space-between" align="center" wrap="wrap" gap={12}>
        <Flex vertical gap={4}>
          <Title level={3} style={{ margin: 0, color: "#0f172a", fontWeight: 700 }}>
            Control de Salida Vehicular
          </Title>
          <Text type="secondary" style={{ fontSize: 14 }}>
            Escanea el código QR de tu ticket o ingresa tu matrícula
          </Text>
        </Flex>
        <Badge
          status="processing"
          color="#16a34a"
          text={<Text style={{ fontSize: 12, fontWeight: 600, color: "#15803d" }}>Sistema activo</Text>}
        />
      </Flex>

      <div
        style={{
          background: "linear-gradient(180deg, #f8fafc 0%, #f1f5f9 100%)",
          border: "1px solid #cbd5e1",
          borderRadius: 16,
          padding: "24px 28px",
        }}
      >
        <Flex align="center" gap={24} wrap="wrap">
          <div
            style={{
              position: "relative",
              width: 84,
              height: 84,
              borderRadius: 14,
              background: "#0f172a",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
              boxShadow: "inset 0 2px 8px rgba(0,0,0,0.5)",
              overflow: "hidden",
            }}
          >
            {[
              { top: 8, left: 8, borderTop: "2.5px solid #38bdf8", borderLeft: "2.5px solid #38bdf8", borderTopLeftRadius: 3 },
              { top: 8, right: 8, borderTop: "2.5px solid #38bdf8", borderRight: "2.5px solid #38bdf8", borderTopRightRadius: 3 },
              { bottom: 8, left: 8, borderBottom: "2.5px solid #38bdf8", borderLeft: "2.5px solid #38bdf8", borderBottomLeftRadius: 3 },
              { bottom: 8, right: 8, borderBottom: "2.5px solid #38bdf8", borderRight: "2.5px solid #38bdf8", borderBottomRightRadius: 3 },
            ].map((cornerStyle, i) => (
              <span
                key={i}
                style={{ position: "absolute", width: 12, height: 12, ...cornerStyle }}
              />
            ))}
            <QrcodeOutlined style={{ fontSize: 38, color: "#e2e8f0" }} />
            <div
              className="kiosk-scan-beam"
              style={{
                position: "absolute",
                top: 0,
                left: 6,
                right: 6,
                height: 2,
                background: "#38bdf8",
                boxShadow: "0 0 8px 2px rgba(56, 189, 248, 0.75)",
              }}
            />
          </div>

          <Flex vertical gap={10} style={{ flex: 1, minWidth: 280 }}>
            <Flex align="center" gap={6}>
              <ScanOutlined style={{ color: "#1e3a8a" }} />
              <Text strong style={{ fontSize: 13.5, color: "#1e293b" }}>
                Lector Óptico o Ingreso Manual
              </Text>
            </Flex>

            <Flex gap={10}>
              <Input
                size="large"
                prefix={<QrcodeOutlined style={{ color: "#1e3a8a", fontSize: 18 }} />}
                placeholder="Ej.: TCK-2026-001 o placa del vehículo"
                value={qrInput}
                onChange={(e) => {
                  setQrInput(e.target.value);
                  if (lookupError) setLookupError(null);
                }}
                onPressEnter={() => void handleScanOrSearch()}
              />
              <Button
                type="primary"
                size="large"
                icon={<SearchOutlined />}
                loading={searchingTicket}
                onClick={() => void handleScanOrSearch()}
              >
                Consultar
              </Button>
            </Flex>
          </Flex>
        </Flex>
      </div>

      {lookupError && (
        <Alert
          type="warning"
          showIcon
          title="Ticket no localizado"
          description={lookupError}
          style={{ borderRadius: 12 }}
        />
      )}
    </Flex>
  );
}