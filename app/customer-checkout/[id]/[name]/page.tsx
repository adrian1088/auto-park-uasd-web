"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Card, Flex, Steps, Typography, message } from "antd";
import QRCode from "qrcode";
import {
  checkOutTicket,
  getCheckoutQuote,
  getTicketsPaginated,
  type CheckoutQuote,
  type Ticket,
} from "@/app/lib/api/tickets";
import {
  validateReservationQr,
  type Reservation,
} from "@/app/lib/api/reservations";
import { SubscriptionsService } from "@/app/lib/api/subscriptions";
import type { PaymentMethod } from "@/app/lib/api/payments";
import { getParkingLots, type ParkingLot } from "@/app/lib/api/lots";
import { formatDateTime, formatMoney } from "@/app/lib/utils/format";

import { KioskScanStage } from "../../components/KioskScanStage";
import { KioskPayStage } from "../../components/KioskPayStage";
import { KioskReceiptStage } from "../../components/KioskReceiptStage";
import { KioskOpenStage } from "../../components/KioskOpenStage";

import {
  CreditCardOutlined,
  EnvironmentOutlined,
  GlobalOutlined,
  WalletOutlined,
} from "@ant-design/icons";
import { getErrorMessage } from "../../../lib/utils";
import { AppLogo } from "../../../components/AppLogo";
import { useParams } from "next/navigation";

const { Title, Text } = Typography;
const DEFAULT_LOT_ID = 3;

const PAYMENT_OPTIONS: Array<{
  value: PaymentMethod;
  label: string;
  simHint: string;
}> = [
  {
    value: "CASH" as PaymentMethod,
    label: "Efectivo",
    simHint: "Validación en caja de salida",
  },
  {
    value: "CREDIT_CARD" as PaymentMethod,
    label: "Tarjeta de Crédito",
    simHint: "Chip EMV / Contactless •••• 4821",
  },
  {
    value: "DEBIT_CARD" as PaymentMethod,
    label: "Tarjeta de Débito",
    simHint: "Cuenta verificada •••• 9014",
  },
  {
    value: "PAYPAL" as PaymentMethod,
    label: "PayPal",
    simHint: "Cargo digital en pasarela",
  },
];

const PAYMENT_ICON_MAP: Record<string, React.ReactNode> = {
  CASH: <WalletOutlined style={{ fontSize: 18 }} />,
  CREDIT_CARD: <CreditCardOutlined style={{ fontSize: 18 }} />,
  DEBIT_CARD: <CreditCardOutlined style={{ fontSize: 18 }} />,
  PAYPAL: <GlobalOutlined style={{ fontSize: 18 }} />,
};

const formatLotDisplayName = (rawName?: string | null): string => {
  if (!rawName) return "Sede Universitaria UASD";
  const cleaned = rawName.replace(/[-_]+/g, " ").trim();
  if (!cleaned) return "Sede Universitaria UASD";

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

const extractQrCodeValue = (rawInput: string): string => {
  const trimmed = rawInput.trim();
  if (!trimmed) return "";
  if (trimmed.includes("|")) {
    const parts = trimmed.split("|");
    return (parts[1] || parts[0] || "").trim();
  }
  return trimmed;
};

const ticketPlate = (ticket: Ticket) =>
  ticket.vehiclePlateNumber ||
  ticket.plateNumber ||
  ticket.vehicle?.plateNumber ||
  ticket.reservation?.vehiclePlateNumber ||
  "N/A";

const ticketSpace = (ticket: Ticket) =>
  ticket.spaceNumber ||
  ticket.spot?.spaceNumber ||
  ticket.spotNumber ||
  ticket.reservation?.parkingSpace?.spaceNumber ||
  "N/A";

const isSubscriptionTicket = (ticket: Ticket | null): boolean => {
  if (!ticket) return false;
  const code = String(ticket.code ?? "").toUpperCase();
  return (
    code.startsWith("SUB-") ||
    code.includes("SUB-QR") ||
    (!ticket.reservation &&
      !ticket.payment &&
      Number(
        ticket.rateAmount ?? ticket.rate_amount ?? ticket.rate?.amount ?? 0,
      ) === 0 &&
      Boolean(
        ticket.parkingSpaceId || ticket.spot?.spaceNumber || ticket.spaceNumber,
      ))
  );
};

type CheckoutStage = "scan" | "pay" | "receipt" | "open";

const STAGE_STEP_INDEX: Record<CheckoutStage, number> = {
  scan: 0,
  pay: 1,
  receipt: 2,
  open: 3,
};

const MONO_FONT =
  "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";

export default function CustomerCheckOutPage() {
  const [messageApi, contextHolder] = message.useMessage();

  const [lots, setLots] = useState<ParkingLot[]>([]);
  const [selectedLotId, setSelectedLotId] = useState<number>(DEFAULT_LOT_ID);
  const [lotsLoading, setLotsLoading] = useState<boolean>(true);

  const [stage, setStage] = useState<CheckoutStage>("scan");
  const [qrInput, setQrInput] = useState("");
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [searchingTicket, setSearchingTicket] = useState(false);

  const [activeTickets, setActiveTickets] = useState<Ticket[]>([]);
  const [loadingActiveList, setLoadingActiveList] = useState(false);

  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [isSubFlow, setIsSubFlow] = useState(false);
  const [quote, setQuote] = useState<CheckoutQuote | null>(null);
  const [loadingQuote, setLoadingQuote] = useState(false);
  const [quoteError, setQuoteError] = useState<string | null>(null);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    "CREDIT_CARD" as PaymentMethod,
  );
  const [simulatingPayment, setSimulatingPayment] = useState(false);
  const [paymentSimStatus, setPaymentSimStatus] = useState<string | null>(null);
  const [completedTicket, setCompletedTicket] = useState<Ticket | null>(null);
  const [paidAmount, setPaidAmount] = useState<number>(0);

  const [countdown, setCountdown] = useState(6);
  const [liveTime, setLiveTime] = useState("");
  const [liveDate, setLiveDate] = useState("");

  const receiptQrRef = useRef<HTMLCanvasElement | null>(null);
  const gateTimerRef = useRef<NodeJS.Timeout | null>(null);
  const countdownTimerRef = useRef<NodeJS.Timeout | null>(null);

  const { id, name } = useParams<{ id: string; name: string }>();
  const parkingLotId = Number(id);
  const parkingLotName = decodeURIComponent(name);

  const clearGateTimers = () => {
    if (gateTimerRef.current) clearTimeout(gateTimerRef.current);
    if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
    gateTimerRef.current = null;
    countdownTimerRef.current = null;
  };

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

  useEffect(() => {
    let active = true;
    getParkingLots()
      .then((data) => {
        if (!active || !Array.isArray(data) || data.length === 0) return;
        setLots(data);
      })
      .catch((err: unknown) => {
        console.error("[CustomerCheckout lots]", err);
      })
      .finally(() => {
        if (active) setLotsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const loadActiveTickets = useCallback(async () => {
    setLoadingActiveList(true);
    try {
      const res = await getTicketsPaginated({
        status: "ACTIVE",
        page: 1,
        limit: 30,
      });
      setActiveTickets(res.data ?? []);
    } catch (err: unknown) {
      console.error("[CustomerCheckout active tickets]", err);
    } finally {
      setLoadingActiveList(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadActiveTickets();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadActiveTickets]);

  const resetToScan = useCallback(() => {
    clearGateTimers();
    setStage("scan");
    setQrInput("");
    setLookupError(null);
    setSelectedTicket(null);
    setIsSubFlow(false);
    setQuote(null);
    setQuoteError(null);
    setSimulatingPayment(false);
    setPaymentSimStatus(null);
    setCompletedTicket(null);
    setPaidAmount(0);
    setCountdown(6);
  }, []);

  useEffect(() => {
    if (stage !== "open") return;
    if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);

    countdownTimerRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          resetToScan();
          void loadActiveTickets();
          return 6;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
    };
  }, [stage, resetToScan, loadActiveTickets]);

  useEffect(() => () => clearGateTimers(), []);

  useEffect(() => {
    if (stage !== "receipt" || !completedTicket) return;
    const frame = requestAnimationFrame(() => {
      if (!receiptQrRef.current) return;
      const payload = isSubFlow
        ? [
            "AUTOPARK-SUB-EXIT",
            completedTicket.code,
            ticketPlate(completedTicket),
            completedTicket.exitAt || new Date().toISOString(),
          ].join("|")
        : [
            "AUTOPARK-EXIT",
            completedTicket.code,
            ticketPlate(completedTicket),
            completedTicket.exitAt || new Date().toISOString(),
            paidAmount.toFixed(2),
          ].join("|");

      QRCode.toCanvas(receiptQrRef.current, payload, {
        width: 108,
        margin: 1,
        color: { dark: "#0f172a", light: "#ffffff" },
      }).catch((err: unknown) => console.error("[Receipt QR]", err));
    });
    return () => cancelAnimationFrame(frame);
  }, [stage, completedTicket, paidAmount, isSubFlow]);

  const openTicketForCheckout = useCallback(async (ticket: Ticket) => {
    clearGateTimers();
    setLookupError(null);
    setQuoteError(null);
    setPaymentSimStatus(null);
    setCompletedTicket(null);
    setSelectedTicket(ticket);
    setQuote(null);

    const subDetected = isSubscriptionTicket(ticket);
    setIsSubFlow(subDetected);

    if (subDetected) {
      setLoadingQuote(false);
      setPaidAmount(0);
      setStage("pay");
      return;
    }

    setLoadingQuote(true);
    setStage("pay");

    try {
      const quoteData = await getCheckoutQuote(ticket.id);
      setQuote(quoteData);
      setPaidAmount(Number(quoteData.amount ?? 0));
    } catch (err: unknown) {
      setQuoteError(getErrorMessage(err));
    } finally {
      setLoadingQuote(false);
    }
  }, []);

  const handleScanOrSearch = async (overrideValue?: string) => {
    const sourceText = overrideValue ?? qrInput;
    const normalized = extractQrCodeValue(sourceText).toUpperCase();
    if (!normalized) {
      setLookupError("Ingresa o escanea el código QR de tu ticket.");
      return;
    }

    setSearchingTicket(true);
    setLookupError(null);

    try {
      const response = await getTicketsPaginated({
        status: "ACTIVE",
        page: 1,
        limit: 50,
      });
      const list = response.data ?? [];
      setActiveTickets(list);

      const matched = list.find((t) => {
        const codeMatch =
          String(t.code ?? "")
            .trim()
            .toUpperCase() === normalized;
        const plateMatch = ticketPlate(t).trim().toUpperCase() === normalized;
        const idMatch = String(t.id) === normalized.replace(/^#/, "");
        return codeMatch || plateMatch || idMatch;
      });

      if (matched) {
        await openTicketForCheckout(matched);
        return;
      }

      if (normalized.startsWith("SUB-")) {
        const allSubs = await SubscriptionsService.findAll();
        const foundSub = allSubs.find((s) => {
          const plates = String(s.plateNumbers ?? "").toUpperCase();
          return (
            normalized.includes(String(s.id)) || plates.includes(normalized)
          );
        });

        const subTicket: Ticket = {
          id: foundSub?.id ?? 0,
          code: normalized,
          vehiclePlateNumber:
            foundSub?.plateNumbers?.split(",")[0]?.trim().toUpperCase() ||
            "SUBSCRIPCIÓN",
          spaceNumber: foundSub?.parkingSpace?.spaceNumber || "ASIGNADO",
          entranceAt: foundSub?.startDate || new Date().toISOString(),
          exitAt: null,
          status: "ACTIVE",
          rateAmount: 0,
        };
        await openTicketForCheckout(subTicket);
        return;
      }

      if (normalized.startsWith("RES-")) {
        const res: Reservation = await validateReservationQr(normalized);
        const resTicket: Ticket = {
          id: Number(res.id ?? 0),
          code: String(res.qrCode ?? normalized),
          vehiclePlateNumber:
            String(res.vehiclePlateNumber ?? "").toUpperCase() || "RESERVA",
          spaceNumber: String(res.parkingSpace?.spaceNumber ?? "ASIGNADO"),
          entranceAt: res.startTime || new Date().toISOString(),
          exitAt: null,
          status: "ACTIVE",
          rateAmount: 0,
          reservation: {
            id: res.id,
            vehiclePlateNumber: res.vehiclePlateNumber,
            parkingSpace: res.parkingSpace?.spaceNumber
              ? { spaceNumber: String(res.parkingSpace.spaceNumber) }
              : null,
          },
        };
        await openTicketForCheckout(resTicket);
        return;
      }

      setLookupError(
        `No se encontró un ticket activo para "${normalized}". Verifica el código o matrícula.`,
      );
    } catch (err: unknown) {
      setLookupError(getErrorMessage(err));
    } finally {
      setSearchingTicket(false);
    }
  };

  const handleSimulatePaymentAndCheckout = async () => {
    if (!selectedTicket || simulatingPayment) return;
    if (!isSubFlow && !quote) return;

    setSimulatingPayment(true);
    setQuoteError(null);

    const selectedOpt = PAYMENT_OPTIONS.find((o) => o.value === paymentMethod);

    try {
      if (isSubFlow) {
        setPaymentSimStatus("Validando pase de suscripción...");
        await new Promise((r) => setTimeout(r, 800));

        const exitNow = new Date().toISOString();
        const doneSubTicket: Ticket = {
          ...selectedTicket,
          exitAt: exitNow,
          status: "COMPLETED",
          rateAmount: 0,
        };

        setPaidAmount(0);
        setCompletedTicket(doneSubTicket);
        setStage("receipt");
        messageApi.success("Salida de suscripción validada.");

        gateTimerRef.current = setTimeout(() => {
          setCountdown(6);
          setStage("open");
        }, 4000);
        return;
      }

      setPaymentSimStatus(
        selectedOpt?.simHint || "Procesando autorización de pago...",
      );
      await new Promise((r) => setTimeout(r, 1100));

      setPaymentSimStatus("Registrando salida y transacción...");
      const finalAmount = Number(quote?.amount ?? 0);
      const updatedTicket = await checkOutTicket(
        selectedTicket.id,
        paymentMethod,
      );

      setPaidAmount(finalAmount);
      setCompletedTicket(updatedTicket);
      setStage("receipt");
      messageApi.success("Pago registrado y salida autorizada.");

      gateTimerRef.current = setTimeout(() => {
        setCountdown(6);
        setStage("open");
      }, 4500);
    } catch (err: unknown) {
      const msg = getErrorMessage(err);
      setQuoteError(msg);
      setPaymentSimStatus(null);
      messageApi.error(`Error al procesar salida: ${msg}`);
    } finally {
      setSimulatingPayment(false);
    }
  };

  const selectedLot = lots.find((l) => Number(l.id) === Number(selectedLotId));
  const currentLocationName = lotsLoading
    ? "Sede Universitaria UASD"
    : formatLotDisplayName(selectedLot?.name);

  const exitDateValue = completedTicket?.exitAt || new Date().toISOString();

  return (
    <Flex
      className="kiosk-container"
      style={{
        height: "100dvh",
        maxHeight: "100vh",
        overflow: "visible",
      }}
      vertical={true}
    >
      <Flex
        vertical
        align="center"
        justify="center"
        flex="1"
        style={{ padding: 40 }}
      >
        <AppLogo style={{ marginBottom: 20 }} />
        <Flex
          vertical
          align="center"
          justify="center"
          style={{ marginBottom: 20 }}
        >
          <Title style={{ color: "#1677ff" }} level={3}>
            <EnvironmentOutlined /> {parkingLotName ?? "Nombre de la localidad"}
          </Title>
        </Flex>

        <style>{`
        .ant-modal-wrap {
          padding-top: 76px !important;
        }
        @keyframes kioskScanBeam {
          0%, 100% { transform: translateY(4px); opacity: 0.45; }
          50% { transform: translateY(68px); opacity: 1; }
        }
        .kiosk-scan-beam {
          animation: kioskScanBeam 2.6s ease-in-out infinite;
        }
        .kiosk-pay-option {
          transition: all 0.18s ease;
        }
        .kiosk-pay-option:hover:not([data-disabled="true"]) {
          transform: translateY(-1px);
          border-color: #3b82f6 !important;
          box-shadow: 0 4px 12px rgba(30, 58, 138, 0.08);
        }
        .kiosk-quick-chip {
          transition: all 0.16s ease;
        }
        .kiosk-quick-chip:hover {
          border-color: #1e3a8a !important;
          background-color: #eff6ff !important;
          transform: translateY(-1px);
        }
      `}</style>

        {contextHolder}

        {/* Contenedor central */}
        <div
          style={{
            width: "100%",
            maxWidth: 960,
            padding: "20px 20px 40px",
            boxSizing: "border-box",
          }}
        >
          <Card
            styles={{ body: { padding: 0 } }}
            style={{
              width: "100%",
              borderRadius: 20,
              overflow: "hidden",
              border: "1px solid #cbd5e1",
              boxShadow:
                "0 20px 45px -12px rgba(15, 23, 42, 0.12), 0 4px 12px rgba(15, 23, 42, 0.04)",
              background: "#ffffff",
              position: "relative",
            }}
          >
            {/* Franja azul superior en la tarjeta general */}
            <div
              style={{
                position: "absolute",
                inset: "0 0 auto",
                height: 7,
                background: "#0ea5e9",
                zIndex: 10,
              }}
            />

            <div
              style={{
                background: "#f8fafc",
                borderBottom: "1px solid #e2e8f0",
                padding: "18px 32px",
              }}
            >
              <Steps
                size="small"
                current={STAGE_STEP_INDEX[stage]}
                items={[
                  { title: "Escanear Ticket" },
                  { title: isSubFlow ? "Validar Pase" : "Pago y Liquidación" },
                  { title: "Comprobante" },
                  { title: "Apertura" },
                ]}
              />
            </div>

            <div style={{ padding: "32px 36px 36px" }}>
              {stage === "scan" && (
                <KioskScanStage
                  qrInput={qrInput}
                  setQrInput={setQrInput}
                  lookupError={lookupError}
                  setLookupError={setLookupError}
                  searchingTicket={searchingTicket}
                  handleScanOrSearch={handleScanOrSearch}
                  activeTickets={activeTickets}
                  loadActiveTickets={loadActiveTickets}
                  loadingActiveList={loadingActiveList}
                  openTicketForCheckout={openTicketForCheckout}
                  ticketPlate={ticketPlate}
                  monoFont={MONO_FONT}
                />
              )}

              {stage === "pay" && selectedTicket && (
                <KioskPayStage
                  selectedTicket={selectedTicket}
                  isSubFlow={isSubFlow}
                  quote={quote}
                  loadingQuote={loadingQuote}
                  quoteError={quoteError}
                  paymentMethod={paymentMethod}
                  setPaymentMethod={setPaymentMethod}
                  simulatingPayment={simulatingPayment}
                  paymentSimStatus={paymentSimStatus}
                  handleSimulatePaymentAndCheckout={
                    handleSimulatePaymentAndCheckout
                  }
                  resetToScan={resetToScan}
                  ticketPlate={ticketPlate}
                  ticketSpace={ticketSpace}
                  formatDateTime={formatDateTime}
                  formatMoney={formatMoney}
                  currentLocationName={currentLocationName}
                  paymentOptions={PAYMENT_OPTIONS}
                  paymentIconMap={PAYMENT_ICON_MAP}
                  monoFont={MONO_FONT}
                />
              )}

              {stage === "receipt" && completedTicket && (
                <KioskReceiptStage
                  completedTicket={completedTicket}
                  isSubFlow={isSubFlow}
                  currentLocationName={currentLocationName}
                  ticketPlate={ticketPlate}
                  ticketSpace={ticketSpace}
                  formatDateTime={formatDateTime}
                  exitDateValue={exitDateValue}
                  quote={quote}
                  paymentMethod={paymentMethod}
                  paymentOptions={PAYMENT_OPTIONS}
                  formatMoney={formatMoney}
                  paidAmount={paidAmount}
                  receiptQrRef={receiptQrRef}
                  clearGateTimers={clearGateTimers}
                  setCountdown={setCountdown}
                  setStage={setStage}
                  monoFont={MONO_FONT}
                />
              )}

              {stage === "open" && (
                <KioskOpenStage
                  isSubFlow={isSubFlow}
                  paidAmount={paidAmount}
                  countdown={countdown}
                  formatMoney={formatMoney}
                  resetToScan={resetToScan}
                  loadActiveTickets={loadActiveTickets}
                />
              )}
            </div>
          </Card>
        </div>
        <Flex align="center" justify="center" gap={6} style={{ marginTop: 40 }}>
          <Text type="secondary">
            {liveDate} {liveTime}
          </Text>
        </Flex>
      </Flex>
    </Flex>
  );
}
