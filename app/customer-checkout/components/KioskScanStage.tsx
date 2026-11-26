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

            <Flex gap={10} wrap="wrap">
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
                style={{
                  flex: 1,
                  minWidth: 240,
                  borderRadius: 10,
                  fontSize: 15,
                  fontWeight: 500,
                  background: "#ffffff",
                }}
              />
              <Button
                type="primary"
                size="large"
                icon={<SearchOutlined />}
                loading={searchingTicket}
                onClick={() => void handleScanOrSearch()}
                style={{
                  background: "#1e3a8a",
                  borderColor: "#1e3a8a",
                  borderRadius: 10,
                  fontWeight: 600,
                  paddingInline: 24,
                  boxShadow: "0 4px 12px rgba(30, 58, 138, 0.22)",
                }}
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

      {activeTickets.length > 0 && (
        <Flex vertical gap={10}>
          <Flex justify="flex-start">
            <Button
              type="dashed"
              size="small"
              icon={showQuickTickets ? <UpOutlined /> : <DownOutlined />}
              onClick={() => setShowQuickTickets((prev) => !prev)}
              style={{
                borderRadius: 8,
                color: "#1e3a8a",
                borderColor: "#cbd5e1",
                fontWeight: 600,
                fontSize: 12,
              }}
            >
              {showQuickTickets
                ? "Ocultar tickets activos rápido"
                : "Ver tickets activos rápido para probar"}
            </Button>
          </Flex>

          {showQuickTickets && (
            <Flex
              vertical
              gap={10}
              style={{
                background: "#ffffff",
                border: "1px dashed #cbd5e1",
                borderRadius: 14,
                padding: "16px 20px",
              }}
            >
              <Flex justify="space-between" align="center">
                <Text
                  strong
                  style={{
                    fontSize: 12,
                    textTransform: "uppercase",
                    letterSpacing: "0.04em",
                    color: "#64748b",
                  }}
                >
                  Tickets activos recientes (Acceso rápido)
                </Text>
                <Button
                  type="text"
                  size="small"
                  icon={<ReloadOutlined />}
                  onClick={() => void loadActiveTickets()}
                  loading={loadingActiveList}
                  style={{ color: "#1e3a8a", fontSize: 12 }}
                >
                  Actualizar vista
                </Button>
              </Flex>

              <Flex gap={8} wrap="wrap">
                {activeTickets.slice(0, 6).map((t) => (
                  <Button
                    key={t.id}
                    className="kiosk-quick-chip"
                    onClick={() => {
                      const codeVal = t.code || ticketPlate(t);
                      setQrInput(codeVal);
                      void openTicketForCheckout(t);
                    }}
                    style={{
                      height: "auto",
                      padding: "6px 12px",
                      borderRadius: 10,
                      border: "1px solid #cbd5e1",
                      background: "#f8fafc",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 8,
                    }}
                  >
                    <CarOutlined style={{ color: "#1e3a8a" }} />
                    <span style={{ fontFamily: monoFont, fontWeight: 700, color: "#0f172a", fontSize: 12.5 }}>
                      {t.code || `#${t.id}`}
                    </span>
                    <span style={{ color: "#94a3b8" }}>|</span>
                    <span style={{ fontWeight: 600, color: "#334155", fontSize: 12.5 }}>
                      {ticketPlate(t)}
                    </span>
                  </Button>
                ))}
              </Flex>
            </Flex>
          )}
        </Flex>
      )}
    </Flex>
  );
}