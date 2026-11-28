import { HttpError } from "../http";

export const requiredText = (
  values: Record<string, unknown>,
  key: string,
  label: string,
) => {
  const value = values[key];
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`${label} es obligatorio.`);
  }
  return value.trim();
};

export const getErrorMessage = (error: unknown) => {
  if (typeof error === "string") {
    return error;
  }
  if (error instanceof HttpError) {
    const body = error.body;
    const message =
      typeof body === "object" && body !== null && "message" in body
        ? body.message
        : undefined;

    if (Array.isArray(message)) {
      return message.join(", ");
    }
    if (typeof message === "string" && message.trim()) {
      return message;
    }
    if (typeof body === "string" && body.trim()) {
      return body;
    }

    return `Error HTTP ${error.status}`;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return "Ocurrió un error inesperado.";
};