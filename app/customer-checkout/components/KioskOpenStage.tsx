"use client";

import React from "react";
import { Button, Flex, Progress, Result, Typography } from "antd";
import { CheckCircleOutlined } from "@ant-design/icons";

const { Text } = Typography;

interface KioskOpenStageProps {
  isSubFlow: boolean;
  paidAmount: number;
  countdown: number;
  formatMoney: (n: number) => string;
  resetToScan: () => void;
  loadActiveTickets: () => void;
}

export function KioskOpenStage({
  isSubFlow,
  paidAmount,
  countdown,
  formatMoney,
  resetToScan,
  loadActiveTickets,
}: KioskOpenStageProps) {
  return (
    <div
      style={{
        background: "linear-gradient(180deg, #f0fdf4 0%, #ffffff 100%)",
        border: "1px solid #bbf7d0",
        borderRadius: 12,
        padding: "8px 14px",
      }}
    >
      <Result
        status="success"
        style={{ padding: "8px 12px" }}
        title={
          <span
            style={{
              color: "#14532d",
              fontWeight: 800,
              fontSize: 18,
              letterSpacing: "0.015em",
            }}
          >
            ¡BARRERA ABIERTA, BUEN VIAJE!
          </span>
        }
        subTitle={
          <Flex vertical align="center" gap={8} style={{ marginTop: 2 }}>
            <Text style={{ fontSize: 12.5, color: "#166534" }}>
              {isSubFlow
                ? `Suscripción validada. Avance con precaución. Cierre en ${countdown}s.`
                : `Pago confirmado (${formatMoney(paidAmount)}). Avance con precaución. Cierre en ${countdown}s.`}
            </Text>

            <Progress
              percent={Math.max(0, Math.min(100, (countdown / 6) * 100))}
              showInfo={false}
              strokeColor="#16a34a"
              railColor="#dcfce7"
              size="small"
              style={{ width: "100%", maxWidth: 260, margin: 0 }}
            />
          </Flex>
        }
        extra={[
          <Button
            key="finish-now"
            type="primary"
            onClick={() => {
              resetToScan();
              void loadActiveTickets();
            }}
            style={{
              background: "#15803d",
              borderColor: "#15803d",
              borderRadius: 8,
              fontWeight: 600,
              paddingInline: 20,
              height: 34,
              fontSize: 12.5,
              marginTop: 4,
            }}
          >
            Finalizar ahora
          </Button>,
        ]}
      />
    </div>
  );
}