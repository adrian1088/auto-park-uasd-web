"use client";

import React from "react";
import {
  Alert,
  Button,
  Descriptions,
  Divider,
  Flex,
  Statistic,
  Typography,
} from "antd";
import {
  CheckCircleFilled,
  CreditCardOutlined,
  DollarOutlined,
  SafetyCertificateOutlined,
} from "@ant-design/icons";
import type { CheckoutQuote, Ticket } from "@/app/lib/api/tickets";
import type { PaymentMethod } from "@/app/lib/api/payments";

const { Title, Text } = Typography;

interface KioskPayStageProps {
  selectedTicket: Ticket;
  isSubFlow: boolean;
  quote: CheckoutQuote | null;
  loadingQuote: boolean;
  quoteError: string | null;
  paymentMethod: PaymentMethod;
  setPaymentMethod: (m: PaymentMethod) => void;
  simulatingPayment: boolean;
  paymentSimStatus: string | null;
  handleSimulatePaymentAndCheckout: () => void;
  resetToScan: () => void;
  ticketPlate: (t: Ticket) => string;
  ticketSpace: (t: Ticket) => string;
  formatDateTime: (d: string | null | undefined) => string;
  formatMoney: (n: number) => string;
  currentLocationName: string;
  paymentOptions: Array<{
    value: PaymentMethod;
    label: string;
    simHint: string;
  }>;
  paymentIconMap: Record<string, React.ReactNode>;
  monoFont: string;
}

export function KioskPayStage({
  selectedTicket,
  isSubFlow,
  quote,
  loadingQuote,
  quoteError,
  paymentMethod,
  setPaymentMethod,
  simulatingPayment,
  paymentSimStatus,
  handleSimulatePaymentAndCheckout,
  resetToScan,
  ticketPlate,
  ticketSpace,
  formatDateTime,
  formatMoney,
  currentLocationName,
  paymentOptions,
  paymentIconMap,
}: KioskPayStageProps) {
  return (
    <Flex vertical gap={12}>
      <Flex vertical gap={1}>
        <Title
          level={4}
          style={{ margin: 0, color: "#0f172a", fontWeight: 700, fontSize: 18 }}
        >
          {isSubFlow
            ? "Validación de Salida por Suscripción"
            : "Resumen de Estadía y Liquidación"}
        </Title>
        <Text type="secondary" style={{ fontSize: 12 }}>
          Verifica los datos del vehículo y procesa el pago.
        </Text>
      </Flex>

      <Descriptions
        bordered
        size="small"
        column={{ xs: 1, sm: 2 }}
        styles={{
          label: {
            background: "#f8fafc",
            color: "#64748b",
            fontWeight: 600,
            fontSize: 10.5,
            textTransform: "uppercase",
            padding: "5px 10px",
          },
          content: {
            background: "#ffffff",
            padding: "5px 10px",
            fontSize: 12,
          },
        }}
        items={[
          {
            key: "plate",
            label: "Matrícula",
            children: (
              <Text strong style={{ fontSize: 12 }}>
                {ticketPlate(selectedTicket)}
              </Text>
            ),
          },
          {
            key: "space",
            label: "Espacio Asignado",
            children: (
              <Text strong style={{ fontSize: 12.5 }}>
                {ticketSpace(selectedTicket)}
              </Text>
            ),
          },
          {
            key: "entry",
            label: isSubFlow ? "Vigencia / Inicio" : "Hora de Entrada",
            children: (
              <Text strong style={{ fontSize: 12 }}>
                {formatDateTime(selectedTicket.entranceAt)}
              </Text>
            ),
          },
          {
            key: "lot",
            label: "Localidad",
            children: (
              <Text strong style={{ fontSize: 12 }}>
                {currentLocationName}
              </Text>
            ),
          },
        ]}
      />

      {!isSubFlow && loadingQuote && (
        <Alert
          type="info"
          showIcon
          title="Calculando tarifa y tiempo de estadía..."
          style={{ borderRadius: 10, padding: "6px 12px", fontSize: 12 }}
        />
      )}

      {!isSubFlow && quoteError && (
        <Alert
          type="error"
          showIcon
          title="No se pudo calcular el cobro"
          description={quoteError}
          style={{ borderRadius: 10, padding: "6px 12px", fontSize: 12 }}
        />
      )}

      {!isSubFlow && quote && (
        <div
          style={{
            background: "linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%)",
            borderRadius: 12,
            padding: "12px 18px",
            color: "#ffffff",
            boxShadow: "0 6px 16px -4px rgba(30, 58, 138, 0.25)",
          }}
        >
          <Flex justify="space-between" align="center" wrap="wrap" gap={12}>
            <Flex vertical gap={4} style={{ flex: 1, minWidth: 220 }}>
              <Text
                style={{
                  color: "#cbd5e1",
                  fontSize: 10.5,
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                }}
              >
                Desglose de Estadía
              </Text>

              <Flex gap={20} wrap="wrap">
                <Statistic
                  title={
                    <span style={{ color: "#94a3b8", fontSize: 10.5 }}>
                      Tiempo
                    </span>
                  }
                  value={`${quote.elapsedMinutes} min`}
                  valueStyle={{
                    color: "#ffffff",
                    fontSize: 13.5,
                    fontWeight: 700,
                  }}
                />
                <Statistic
                  title={
                    <span style={{ color: "#94a3b8", fontSize: 10.5 }}>
                      Horas cobrables
                    </span>
                  }
                  value={`${quote.chargedHours} h`}
                  valueStyle={{
                    color: "#ffffff",
                    fontSize: 13.5,
                    fontWeight: 700,
                  }}
                />
                <Statistic
                  title={
                    <span style={{ color: "#94a3b8", fontSize: 10.5 }}>
                      Tarifa / hora
                    </span>
                  }
                  value={formatMoney(Number(quote.hourlyRate))}
                  valueStyle={{
                    color: "#ffffff",
                    fontSize: 13.5,
                    fontWeight: 700,
                  }}
                />
              </Flex>
            </Flex>

            <Flex
              vertical
              align="end"
              style={{
                background: "rgba(255, 255, 255, 0.1)",
                border: "1px solid rgba(255, 255, 255, 0.18)",
                borderRadius: 10,
                padding: "8px 14px",
              }}
            >
              <Text
                style={{
                  color: "#bfdbfe",
                  fontSize: 10,
                  fontWeight: 600,
                  textTransform: "uppercase",
                  letterSpacing: "0.04em",
                }}
              >
                Total a Pagar
              </Text>
              <Title
                level={3}
                style={{
                  margin: 0,
                  color: "#ffffff",
                  fontVariantNumeric: "tabular-nums",
                  fontWeight: 800,
                  fontSize: 22,
                  lineHeight: 1.15,
                }}
              >
                {formatMoney(Number(quote.amount))}
              </Title>
            </Flex>
          </Flex>
        </div>
      )}

      {!isSubFlow && (
        <Flex vertical gap={6}>
          <Flex align="center" gap={6}>
            <CreditCardOutlined style={{ color: "#1e3a8a", fontSize: 14 }} />
            <Text strong style={{ fontSize: 12.5, color: "#0f172a" }}>
              Selecciona método de pago
            </Text>
          </Flex>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(165px, 1fr))",
              gap: 8,
            }}
          >
            {paymentOptions.map((opt) => {
              const isSelected = paymentMethod === opt.value;
              const isDisabled = simulatingPayment || !quote;
              return (
                <div
                  key={opt.value}
                  role="button"
                  tabIndex={isDisabled ? -1 : 0}
                  data-disabled={isDisabled}
                  className="kiosk-pay-option"
                  onClick={() => !isDisabled && setPaymentMethod(opt.value)}
                  onKeyDown={(e) => {
                    if (!isDisabled && (e.key === "Enter" || e.key === " ")) {
                      e.preventDefault();
                      setPaymentMethod(opt.value);
                    }
                  }}
                  style={{
                    cursor: isDisabled ? "not-allowed" : "pointer",
                    opacity: isDisabled ? 0.6 : 1,
                    borderRadius: 10,
                    padding: "8px 11px",
                    border: isSelected
                      ? "2px solid #1e3a8a"
                      : "1px solid #cbd5e1",
                    background: isSelected ? "#eff6ff" : "#ffffff",
                  }}
                >
                  <Flex
                    justify="space-between"
                    align="center"
                    style={{ marginBottom: 2 }}
                  >
                    <span
                      style={{
                        color: isSelected ? "#1e3a8a" : "#475569",
                        fontSize: 14,
                      }}
                    >
                      {paymentIconMap[opt.value] || <CreditCardOutlined />}
                    </span>
                    {isSelected && (
                      <CheckCircleFilled
                        style={{ color: "#1e3a8a", fontSize: 13 }}
                      />
                    )}
                  </Flex>
                  <Text
                    strong
                    style={{
                      display: "block",
                      fontSize: 12.5,
                      color: isSelected ? "#1e3a8a" : "#0f172a",
                    }}
                  >
                    {opt.label}
                  </Text>
                  <Text
                    type="secondary"
                    style={{
                      fontSize: 10,
                      lineHeight: 1.25,
                      display: "block",
                      marginTop: 1,
                    }}
                  >
                    {opt.simHint}
                  </Text>
                </div>
              );
            })}
          </div>
        </Flex>
      )}

      {paymentSimStatus && (
        <Alert
          type="info"
          showIcon
          icon={<SafetyCertificateOutlined />}
          title={isSubFlow ? "Validando Suscripción" : "Procesando Pago"}
          description={paymentSimStatus}
          style={{ borderRadius: 10, padding: "6px 12px", fontSize: 12 }}
        />
      )}

      <Divider style={{ margin: "2px 0" }} />

      <Flex justify="space-between" align="center" wrap="wrap" gap={8}>
        <Button
          size="large"
          onClick={resetToScan}
          disabled={simulatingPayment}
          style={{ borderRadius: 8, height: 36 }}
        >
          Regresar
        </Button>
        <Button
          size="large"
          type="primary"
          icon={<DollarOutlined />}
          loading={simulatingPayment || (!isSubFlow && loadingQuote)}
          disabled={!isSubFlow && (!quote || Boolean(quoteError))}
          onClick={() => void handleSimulatePaymentAndCheckout()}
        >
          {isSubFlow
            ? "Confirmar Salida"
            : quote
              ? `Pagar (${formatMoney(Number(quote.amount))}) y Salir`
              : "Pagar y Salir"}
        </Button>
      </Flex>
    </Flex>
  );
}
