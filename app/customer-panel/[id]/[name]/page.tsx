"use client";

import React, {
  useEffect,
  useState,
  useRef,
  Component,
  type ErrorInfo,
  type ReactNode,
} from "react";
import { Button, Typography, Space, Segmented, Flex } from "antd";
import {
  CarOutlined,
  EnvironmentOutlined,
  QrcodeOutlined,
  ReloadOutlined,
} from "@ant-design/icons";
import QRCode from "qrcode";

import KioskInitial from "../../components/Initial";
import KioskScanner from "../../components/Lpr";
import KioskTicket from "../../../components/gate/Ticket";
import KioskSuccess from "../../../components/gate/Success";
import ReservationQrScanner, {
  type ReservationRecord,
} from "../../../components/gate/ReservationQrScanner";

import { getValidPlates, processGateEntry } from "@/app/lib/api/gate";
import {
  checkInTicket,
  getTicketsPaginated,
  type Ticket,
} from "@/app/lib/api/tickets";
import { getParkingLots, type ParkingLot } from "@/app/lib/api/lots";

import "./page.css";
import { AppLogo } from "@/app/components/AppLogo";
import { getErrorMessage } from "../../../lib/utils";
import { useParams } from "next/navigation";

const { Title, Text } = Typography;

const DEFAULT_PLATES = [
  "A-312-XYZ",
  "B-214-ABC",
  "C-923-ZZZ",
  "D-216-WWW",
  "E-581-QQQ",
];
const DEFAULT_LOT_ID = 3;
const NO_SPACE_IN_LOT_MSG = "No hay espacios disponibles en esta localidad";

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

const KIOSK_DICT = {
  barrierOpen: "BARRERA ABIERTA",
  getTicket: "OBTENER TICKET",
  pressTicket: "TOCAR AQUÍ",
  approachVehicle:
    "Acerque su vehículo a la barra de contención para lectura automática",
  plateRecognition: "RECONOCIMIENTO DE MATRÍCULA",
  scanning: "LEYENDO PLACA LPR...",
  printingTicket: "Imprimiendo ticket…",
  takeTicket: "RETIRE SU TICKET TÉRMICO",
  ticketInstruction: "Por favor tome el boleto impreso en el slot inferior",
  parkingReceipt: "Comprobante de Estacionamiento",
  plateLabel: "MATRÍCULA:",
  dateTimeLabel: "FECHA / HORA:",
  locationLabel: "UBICACIÓN:",
  rateLabel: "TARIFA:",
  barrierOpenTitle: "¡BARRERA ABIERTA!",
  driveCarefully: "AVANCE CON PRECAUCIÓN HASTA SU ESPACIO ASIGNADO",
  closingIn: "Cierre automático en:",
};

type TicketExt = Ticket & {
  rate_amount?: number | string | null;
  rate?: { amount?: number | string | null } | null;
};

class AreaErrorBoundary extends Component<
  { children: ReactNode; resetKey: string; onReset: () => void },
  { message: string | null }
> {
  state = { message: null as string | null };

  static getDerivedStateFromError(err: unknown) {
    return { message: err instanceof Error ? err.message : String(err) };
  }

  componentDidCatch(err: unknown, info: ErrorInfo) {
    console.error("[KioskAreaError]", err, info.componentStack);
  }

  componentDidUpdate(prevProps: { resetKey: string }) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.message) {
      this.setState({ message: null });
    }
  }

  render() {
    if (this.state.message) {
      return (
        <div style={{ textAlign: "center", padding: 16 }}>
          <Text type="danger" style={{ display: "block", marginBottom: 10 }}>
            {this.state.message}
          </Text>
          <Button
            icon={<ReloadOutlined />}
            onClick={() => {
              this.setState({ message: null });
              this.props.onReset();
            }}
          >
            Reiniciar
          </Button>
        </div>
      );
    }
    return this.props.children;
  }
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

const extractRawErrorText = (err: unknown): string => {
  if (!err) return "";
  if (typeof err === "string") return err;
  if (err instanceof Error) return err.message || "";
  const o = err as {
    message?: unknown;
    body?: { message?: unknown };
    data?: { message?: unknown };
  };
  const raw = o.body?.message ?? o.data?.message ?? o.message;
  if (Array.isArray(raw)) return raw.join(", ");
  return typeof raw === "string" ? raw : "";
};

const isNoSpaceError = (err: unknown): boolean => {
  const txt = extractRawErrorText(err).toLowerCase();
  return (
    txt.includes("no hay espacios disponibles") ||
    txt.includes("no hay espacio disponible") ||
    txt.includes("sin espacio") ||
    txt.includes("no available space") ||
    txt.includes("piso 1") ||
    txt.includes("floor") ||
    txt.includes("piso") ||
    txt.includes("espacio") ||
    txt.includes("space") ||
    txt.includes("localidad") ||
    txt.includes("lot") ||
    txt.includes("full")
  );
};

const isDuplicateError = (err: unknown): boolean => {
  if (err && typeof err === "object") {
    const o = err as {
      status?: number;
      statusCode?: number;
      body?: { statusCode?: number };
      data?: { statusCode?: number };
    };
    const st =
      o.status ?? o.statusCode ?? o.body?.statusCode ?? o.data?.statusCode;
    if (Number(st) === 409) return true;
  }
  const txt = extractRawErrorText(err).toLowerCase();
  return (
    txt.includes("409") ||
    txt.includes("ya tiene un ticket activo") ||
    txt.includes("ticket activo")
  );
};

const toFriendlyKioskError = (
  err: unknown,
  hasCandidatePlates = true,
): string => {
  if (isNoSpaceError(err)) return NO_SPACE_IN_LOT_MSG;
  const txt = extractRawErrorText(err).trim();
  if (isDuplicateError(err)) {
    return hasCandidatePlates
      ? NO_SPACE_IN_LOT_MSG
      : "No hay matrículas disponibles";
  }
  if (
    !txt ||
    txt.includes("500") ||
    txt.toLowerCase().includes("internal server error")
  ) {
    return hasCandidatePlates
      ? NO_SPACE_IN_LOT_MSG
      : "No hay matrículas disponibles";
  }
  return txt;
};

const extractTicketPlate = (t: Ticket): string =>
  String(
    t.vehiclePlateNumber ||
      t.plateNumber ||
      t.vehicle?.plateNumber ||
      t.reservation?.vehiclePlateNumber ||
      "",
  )
    .trim()
    .toUpperCase();

export default function CustomerPanelPage() {
  const [lots, setLots] = useState<ParkingLot[]>([]);
  const [lotsLoading, setLotsLoading] = useState<boolean>(true);
  const [selectedLotId, setSelectedLotId] = useState<number>(DEFAULT_LOT_ID);

  const [entryType, setEntryType] = useState<
    "SIN_RESERVACION" | "CON_RESERVACION"
  >("SIN_RESERVACION");
  const [reservationCode, setReservationCode] = useState("");
  const [reservationLoading, setReservationLoading] = useState(false);

  const [liveTime, setLiveTime] = useState("12:00:00");
  const [liveDate, setLiveDate] = useState("martes, 20 de octubre de 2026");

  const [step, setStep] = useState<"initial" | "lpr" | "ticket" | "open">(
    "initial",
  );
  const [lprSubtitle, setLprSubtitle] = useState(
    "Procesando imagen LPR en tiempo real…",
  );
  const [ticketTimeVal, setTicketTimeVal] = useState("20/10/26 12:00");
  const [ticketCodeVal, setTicketCodeVal] = useState("TK-89421094");
  const [scannedPlate, setScannedPlate] = useState(DEFAULT_PLATES[0]);
  const [assignedSpaceVal, setAssignedSpaceVal] = useState("N/A");
  const [ticketRateVal, setTicketRateVal] = useState<number | string | null>(
    null,
  );
  const [isSubscriptionTicket, setIsSubscriptionTicket] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [countdown, setCountdown] = useState(5);

  const qrCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const flowTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const countdownRef = useRef<NodeJS.Timeout | null>(null);

  const { id, name } = useParams<{ id: string; name: string }>();
  const parkingLotId = Number(id);
  const parkingLotName = decodeURIComponent(name);

  const clearTimers = () => {
    if (flowTimeoutRef.current) clearTimeout(flowTimeoutRef.current);
    if (countdownRef.current) clearInterval(countdownRef.current);
    flowTimeoutRef.current = null;
    countdownRef.current = null;
  };

  useEffect(() => {
    let active = true;
    getParkingLots()
      .then((data) => {
        if (!active || !Array.isArray(data) || data.length === 0) return;
        setLots(data);
        const defaultLot = data.find((l) => Number(l.id) === DEFAULT_LOT_ID);
        setSelectedLotId((current) => {
          const exists = data.some((l) => Number(l.id) === Number(current));
          if (exists) return current;
          return defaultLot ? Number(defaultLot.id) : Number(data[0].id);
        });
      })
      .catch((err) => {
        console.error("[Kiosk lots]", err);
      })
      .finally(() => {
        if (active) setLotsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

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
    if (step !== "ticket") return;
    const frame = requestAnimationFrame(() => {
      if (!qrCanvasRef.current) return;
      QRCode.toCanvas(
        qrCanvasRef.current,
        `AUTOPARK|${ticketCodeVal}|${scannedPlate}|${ticketTimeVal}|${assignedSpaceVal}`,
        { width: 84, margin: 0, color: { dark: "#0f172a", light: "#ffffff" } },
        (error: Error | null | undefined) => {
          if (error) setErrorMsg(error.message);
        },
      );
    });
    return () => cancelAnimationFrame(frame);
  }, [step, ticketCodeVal, scannedPlate, ticketTimeVal, assignedSpaceVal]);

  useEffect(() => {
    if (countdownRef.current) clearInterval(countdownRef.current);
    if (step !== "open") return;
    countdownRef.current = setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) {
          if (countdownRef.current) clearInterval(countdownRef.current);
          setStep("initial");
          setEntryType("SIN_RESERVACION");
          return 5;
        }
        return c - 1;
      });
    }, 1000);
    return () => {
      if (countdownRef.current) clearInterval(countdownRef.current);
    };
  }, [step]);

  useEffect(() => () => clearTimers(), []);

  const selectedLot = lots.find((l) => Number(l.id) === Number(selectedLotId));
  const currentLocationName = lotsLoading
    ? "Cargando localidad..."
    : formatLotDisplayName(selectedLot?.name);

  const handleSelectLot = (lotId: number) => {
    clearTimers();
    setErrorMsg(null);
    setSelectedLotId(lotId);
    setStep("initial");
  };

  const handleCycleLot = () => {
    if (lots.length <= 1) return;
    const currentIndex = lots.findIndex(
      (l) => Number(l.id) === Number(selectedLotId),
    );
    const nextLot = lots[(currentIndex + 1) % lots.length];
    if (!nextLot) return;
    handleSelectLot(Number(nextLot.id));
  };

  const openTicketThenGate = (data: {
    plate: string;
    code: string;
    space: string;
    entryTime?: string;
    rate?: number | string | null;
    isSubscription?: boolean;
  }) => {
    clearTimers();
    setErrorMsg(null);
    const d = new Date(data.entryTime || Date.now());
    const valid = Number.isNaN(d.getTime()) ? new Date() : d;
    const pad = (n: number) => String(n).padStart(2, "0");

    setScannedPlate(data.plate || DEFAULT_PLATES[0]);
    setTicketTimeVal(
      `${pad(valid.getDate())}/${pad(valid.getMonth() + 1)}/${String(valid.getFullYear()).slice(-2)} ${pad(valid.getHours())}:${pad(valid.getMinutes())}`,
    );
    setTicketCodeVal(data.code || `TCK-${Date.now()}`);
    setAssignedSpaceVal(data.space || "N/A");
    setTicketRateVal(data.rate ?? null);
    setIsSubscriptionTicket(Boolean(data.isSubscription));
    setStep("ticket");

    flowTimeoutRef.current = setTimeout(() => {
      setCountdown(5);
      setStep("open");
    }, 3500);
  };

  const getAllActivePlatesSet = async (): Promise<Set<string>> => {
    const activePlates = new Set<string>();
    let page = 1;
    const limit = 100;

    try {
      while (page <= 20) {
        const res = await getTicketsPaginated({
          status: "ACTIVE",
          page,
          limit,
        });
        const rows = res?.data ?? [];
        for (const row of rows) {
          const plate = extractTicketPlate(row);
          if (plate) activePlates.add(plate);
        }
        if (rows.length < limit) break;
        const metaObj = res as unknown as {
          meta?: { total?: number; totalItems?: number };
          pagination?: { total?: number };
        };
        const total =
          metaObj?.meta?.total ??
          metaObj?.meta?.totalItems ??
          metaObj?.pagination?.total;
        if (typeof total === "number" && page * limit >= total) break;
        page += 1;
      }
    } catch (err) {
      console.error("[Kiosk active tickets lookup]", err);
    }

    return activePlates;
  };

  const getCandidatePlatesWithoutActiveTicket = async (): Promise<string[]> => {
    const [platesFromApi, activePlateSet] = await Promise.all([
      getValidPlates().catch(() => DEFAULT_PLATES),
      getAllActivePlatesSet(),
    ]);

    return Array.from(
      new Set<string>([
        ...(Array.isArray(platesFromApi) ? platesFromApi : []),
        ...DEFAULT_PLATES,
      ]),
    )
      .map((p) => String(p).trim().toUpperCase())
      .filter((p) => p && !activePlateSet.has(p));
  };

  const startTicketFlow = async () => {
    clearTimers();
    setErrorMsg(null);
    setLprSubtitle("Procesando imagen LPR en tiempo real…");
    setStep("lpr");

    let hasCandidates = true;

    try {
      const candidates = await getCandidatePlatesWithoutActiveTicket();
      hasCandidates = candidates.length > 0;
      const pool = hasCandidates ? candidates : [...DEFAULT_PLATES];

      const shuffled = [...pool].sort(() => Math.random() - 0.5);
      let chosenPlate = shuffled[0];
      setScannedPlate(chosenPlate);
      await wait(1000);
      setLprSubtitle(`¡Matrícula Verificada: ${chosenPlate}!`);

      let ticket: TicketExt | null = null;
      let lastErr: unknown = null;

      for (const candidatePlate of shuffled) {
        chosenPlate = candidatePlate;
        setScannedPlate(chosenPlate);
        try {
          ticket = (await checkInTicket({
            plateNumber: candidatePlate,
            parkingLotId: selectedLotId,
          })) as TicketExt;
          lastErr = null;
          break;
        } catch (err) {
          if (isNoSpaceError(err)) {
            throw new Error(NO_SPACE_IN_LOT_MSG);
          }
          if (isDuplicateError(err)) {
            lastErr = err;
            continue;
          }
          lastErr = err;
          break;
        }
      }

      if (!ticket) {
        throw new Error(toFriendlyKioskError(lastErr, hasCandidates));
      }

      await wait(900);

      openTicketThenGate({
        plate: ticket.vehiclePlateNumber || ticket.plateNumber || chosenPlate,
        code: ticket.code,
        space:
          ticket.spot?.spaceNumber ||
          ticket.spaceNumber ||
          ticket.spotNumber ||
          "N/A",
        entryTime: ticket.entranceAt,
        rate:
          ticket.rateAmount ??
          ticket.rate_amount ??
          ticket.rate?.amount ??
          null,
        isSubscription: false,
      });
    } catch (err) {
      const msg = toFriendlyKioskError(err, hasCandidates);
      console.error("[Kiosk sin reserva]", err);
      setErrorMsg(msg);
      setLprSubtitle(msg);
      flowTimeoutRef.current = setTimeout(() => setStep("initial"), 3000);
    }
  };

  const handleReservationResolved = async (res: ReservationRecord) => {
    if (reservationLoading) return;
    setReservationLoading(true);
    setErrorMsg(null);
    try {
      const plate = String(
        res.vehiclePlateNumber ?? res.vehicle_plate_number ?? "",
      )
        .trim()
        .toUpperCase();

      if (res.isSubscriptionPass) {
        const space =
          res.parkingSpaceNumber ||
          res.parkingSpace?.spaceNumber ||
          res.parkingLotName ||
          res.parkingSpace?.floor?.lot?.name ||
          "N/A";

        openTicketThenGate({
          plate: plate || "N/A",
          code: res.qrCode ?? res.qr_code ?? reservationCode.trim(),
          space,
          entryTime: new Date().toISOString(),
          rate: null,
          isSubscription: true,
        });
        setReservationCode("");
        return;
      }

      const resId = Number(res.id);

      if (Number.isInteger(resId) && resId > 0) {
        const ticket = (await checkInTicket({
          reservationId: resId,
        })) as TicketExt;
        openTicketThenGate({
          plate: ticket.vehiclePlateNumber || plate || DEFAULT_PLATES[0],
          code: ticket.code,
          space: ticket.spot?.spaceNumber || ticket.spaceNumber || "N/A",
          entryTime: ticket.entranceAt,
          rate:
            ticket.rateAmount ??
            ticket.rate_amount ??
            ticket.rate?.amount ??
            null,
          isSubscription: false,
        });
        setReservationCode("");
        return;
      }

      const lotId = Number(res.parkingSpace?.floor?.lot?.id) || selectedLotId;
      const gate = await processGateEntry(
        plate || "AUTO",
        lotId,
        "MANUAL",
        res.qrCode ?? res.qr_code ?? reservationCode.trim(),
      );
      if (!gate) throw new Error("Sin respuesta de garita.");

      openTicketThenGate({
        plate: gate.plateNumber || plate || DEFAULT_PLATES[0],
        code: gate.ticketNumber,
        space: gate.assignedSpace || "N/A",
        entryTime: gate.entryTime,
        rate: gate.rateAmount ?? gate.rate_amount ?? null,
        isSubscription: false,
      });
      setReservationCode("");
    } catch (err) {
      const friendly = toFriendlyKioskError(err);
      setErrorMsg(friendly);
      throw new Error(friendly);
    } finally {
      setReservationLoading(false);
    }
  };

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
        <Segmented
          style={{ marginBottom: 20 }}
          size="large"
          value={entryType}
          onChange={(val) => {
            clearTimers();
            setErrorMsg(null);
            setEntryType(val as "SIN_RESERVACION" | "CON_RESERVACION");
            setStep("initial");
          }}
          options={[
            {
              label: (
                <Flex
                  align="center"
                  gap={6}
                  style={{ padding: 10, fontSize: 18 }}
                >
                  <CarOutlined />
                  <Text style={{ fontSize: 18 }}>Sin Reserva</Text>
                </Flex>
              ),
              value: "SIN_RESERVACION",
            },
            {
              label: (
                <Flex
                  align="center"
                  gap={6}
                  style={{ padding: 10, fontSize: 18 }}
                >
                  <QrcodeOutlined />
                  <Text style={{ fontSize: 18 }}>Con Reserva</Text>
                </Flex>
              ),
              value: "CON_RESERVACION",
            },
          ]}
        />
        <AreaErrorBoundary
          resetKey={`${step}-${entryType}-${ticketCodeVal}`}
          onReset={() => {
            clearTimers();
            setErrorMsg(null);
            setStep("initial");
          }}
        >
          {step === "initial" && entryType === "SIN_RESERVACION" && (
            <KioskInitial onGetTicket={startTicketFlow} dict={KIOSK_DICT} />
          )}

          {step === "initial" && entryType === "CON_RESERVACION" && (
            <div
              style={{
                width: "100%",
                maxWidth: 680,
                background: "#fff",
                borderRadius: 20,
                padding: "20px 24px",
                border: "1px solid #e2e8f0",
              }}
            >
              <ReservationQrScanner
                entryType={entryType}
                setEntryType={(val) => {
                  clearTimers();
                  setEntryType(val);
                  setStep("initial");
                }}
                reservationCode={reservationCode}
                setReservationCode={setReservationCode}
                onResolved={handleReservationResolved}
                loading={reservationLoading}
              />
            </div>
          )}

          {step === "lpr" && (
            <KioskScanner
              key={scannedPlate}
              lprSubtitle={lprSubtitle}
              detectedPlate={scannedPlate}
              dict={KIOSK_DICT}
            />
          )}

          {step === "ticket" && (
            <KioskTicket
              qrCanvasRef={qrCanvasRef}
              ticketTimeVal={ticketTimeVal}
              ticketCodeVal={ticketCodeVal}
              plateNumberVal={scannedPlate}
              assignedSpaceVal={assignedSpaceVal}
              rateVal={ticketRateVal}
              isSubscription={isSubscriptionTicket}
              dict={KIOSK_DICT}
            />
          )}

          {step === "open" && (
            <KioskSuccess countdown={countdown} dict={KIOSK_DICT} />
          )}

          {errorMsg && (
            <Text type="danger" style={{ fontSize: 12, marginTop: 6 }}>
              {errorMsg}
            </Text>
          )}
        </AreaErrorBoundary>
        <Flex align="center" justify="center" gap={6} style={{ marginTop: 40 }}>
          <Text type="secondary">
            {liveDate} {liveTime}
          </Text>
        </Flex>
      </Flex>
    </Flex>
  );
}
