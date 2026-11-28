"use client";

import React from "react";
import { Button, Descriptions, Divider, Flex, Tag, Typography } from "antd";
import { LogoutOutlined } from "@ant-design/icons";
import type { CheckoutQuote, Ticket } from "@/app/lib/api/tickets";
import type { PaymentMethod } from "@/app/lib/api/payments";

const { Title, Text } = Typography;

type CheckoutStage = "scan" | "pay" | "receipt" | "open";

interface KioskReceiptStageProps {
  completedTicket: Ticket;
  isSubFlow: boolean;
  currentLocationName: string;
  ticketPlate: (t: Ticket) => string;
  ticketSpace: (t: Ticket) => string;
  formatDateTime: (d: string | null | undefined) => string;
  exitDateValue: string;
  quote: CheckoutQuote | null;
  paymentMethod: PaymentMethod;
  paymentOptions: Array<{ value: PaymentMethod; label: string }>;
  formatMoney: (n: number) => string;
  paidAmount: number;
  receiptQrRef: React.RefObject<HTMLCanvasElement | null>;
  clearGateTimers: () => void;
  setCountdown: (n: number) => void;
  setStage: (s: CheckoutStage) => void;
  monoFont: string;
}

export function KioskReceiptStage({
  completedTicket,
  isSubFlow,
  currentLocationName,
  ticketPlate,
  ticketSpace,
  formatDateTime,
  exitDateValue,
  quote,
  paymentMethod,
  paymentOptions,
  formatMoney,
  paidAmount,
  receiptQrRef,
  clearGateTimers,
  setCountdown,
  setStage,
  monoFont,
}: KioskReceiptStageProps) {
  return (
    <Flex vertical gap={12}>
      <Flex justify="space-between" align="center" wrap="wrap" gap={8}>
        <Flex vertical gap={1}>
          <Title level={4} style={{ margin: 0, color: "#0f172a", fontWeight: 700, fontSize: 17 }}>
            {isSubFlow
              ? "Comprobante · Suscripción"
              : "Comprobante de Salida"}
          </Title>
          <Text type="secondary" style={{ fontSize: 12 }}>
            Transacción exitosa. La barrera se abrirá de inmediato.
          </Text>
        </Flex>
        <Tag
          color={isSubFlow ? "purple" : "success"}
          style={{
            margin: 0,
            padding: "3px 10px",
            borderRadius: 999,
            fontWeight: 700,
            fontSize: 11,
          }}
        >
          {isSubFlow ? "SUSCRIPCIÓN ACTIVA" : "PAGO CONFIRMADO"}
        </Tag>
      </Flex>

      <div
        style={{
          background: "#ffffff",
          border: "1px solid #cbd5e1",
          borderTop: "4px solid #1e3a8a",
          borderRadius: 12,
          padding: "14px 18px",
          boxShadow: "0 6px 18px -6px rgba(15, 23, 42, 0.08)",
        }}
      >
        <Flex justify="space-between" align="center" gap={16} wrap="wrap">
          <Flex vertical gap={6} style={{ flex: 1, minWidth: 240 }}>
            <Flex vertical gap={1}>
              <Text strong style={{ fontSize: 14, color: "#0f172a", letterSpacing: "0.02em" }}>
                AUTOPARK · {currentLocationName}
              </Text>
              <Text type="secondary" style={{ fontSize: 10.5 }}>
                RECIBO ELECTRÓNICO DE CONTROL DE ACCESO
              </Text>
            </Flex>

            <Divider dashed style={{ margin: "2px 0", borderColor: "#cbd5e1" }} />

            <Descriptions
              column={2}
              size="small"
              styles={{
                label: { color: "#64748b", fontSize: 11.5, padding: "3px 6px 3px 0" },
                content: {
                  fontWeight: 600,
                  fontSize: 12,
                  color: "#0f172a",
                  padding: "3px 10px 3px 0",
                },
              }}
              items={[
                {
                  key: "code",
                  label: isSubFlow ? "Pase:" : "Ticket:",
                  children: (
                    <span style={{ fontFamily: monoFont }}>
                      {completedTicket.code || `#${completedTicket.id}`}
                    </span>
                  ),
                },
                {
                  key: "plate",
                  label: "Matrícula:",
                  children: (
                    <span style={{ fontFamily: monoFont }}>
                      {ticketPlate(completedTicket)}
                    </span>
                  ),
                },
                {
                  key: "space",
                  label: "Espacio:",
                  children: ticketSpace(completedTicket),
                },
                {
                  key: "entry",
                  label: "Entrada:",
                  children: formatDateTime(completedTicket.entranceAt),
                },
                {
                  key: "exit",
                  label: "Salida:",
                  children: formatDateTime(exitDateValue),
                },
                ...(!isSubFlow && quote
                  ? [
                      {
                        key: "stay",
                        label: "Estadía:",
                        children: `${quote.elapsedMinutes} min (${quote.chargedHours} h)`,
                      },
                      {
                        key: "rate",
                        label: "Tarifa/h:",
                        children: formatMoney(Number(quote.hourlyRate)),
                      },
                      {
                        key: "method",
                        label: "Método:",
                        children:
                          paymentOptions.find((o) => o.value === paymentMethod)?.label ||
                          paymentMethod,
                      },
                    ]
                  : []),
              ]}
            />

            {!isSubFlow && quote && (
              <Flex
                justify="space-between"
                align="center"
                style={{
                  background: "#f0fdf4",
                  border: "1px solid #bbf7d0",
                  borderRadius: 8,
                  padding: "6px 12px",
                  marginTop: 2,
                }}
              >
                <Text strong style={{ fontSize: 12.5, color: "#166534" }}>
                  TOTAL PAGADO
                </Text>
                <Title
                  level={4}
                  style={{
                    margin: 0,
                    color: "#15803d",
                    fontVariantNumeric: "tabular-nums",
                    fontWeight: 800,
                    fontSize: 18,
                  }}
                >
                  {formatMoney(paidAmount)}
                </Title>
              </Flex>
            )}
          </Flex>

          <Flex
            vertical
            align="center"
            justify="center"
            gap={4}
            style={{
              background: "#f8fafc",
              border: "1px solid #e2e8f0",
              borderRadius: 10,
              padding: "10px 14px",
              flexShrink: 0,
            }}
          >
            <div
              style={{
                background: "#ffffff",
                padding: 5,
                borderRadius: 6,
                border: "1px solid #e2e8f0",
              }}
            >
              <canvas ref={receiptQrRef} />
            </div>
            <Text strong style={{ fontSize: 10.5, color: "#334155" }}>
              QR DE SALIDA
            </Text>
            <Text
              type="secondary"
              style={{ fontSize: 9.5, textAlign: "center", maxWidth: 110 }}
            >
              Válido para cruce único
            </Text>
          </Flex>
        </Flex>
      </div>

      <Flex justify="end">
        <Button
          type="primary"
          icon={<LogoutOutlined />}
          onClick={() => {
            clearGateTimers();
            setCountdown(6);
            setStage("open");
          }}
          style={{
            background: "#1e3a8a",
            borderColor: "#1e3a8a",
            borderRadius: 8,
            fontWeight: 700,
            paddingInline: 20,
            height: 38,
            fontSize: 13,
          }}
        >
          Abrir Barrera Ahora
        </Button>
      </Flex>
    </Flex>
  );
}