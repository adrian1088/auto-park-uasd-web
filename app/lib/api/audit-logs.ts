import type {
  ApiParamsPagination,
  ApiResponseWithPagination,
} from "@/app/lib/api/base";
import { http } from "@/app/lib/http";

export type AuditLogStatus = "SUCCESS" | "ERROR";

export interface AuditLog {
  id: number;
  userId: number | null;
  action: string;
  payload: Record<string, unknown> | null;
  resource: string;
  resourceId: string | null;
  status: AuditLogStatus;
  errorMessage?: string | null;
}

const auditLogsPath = "/audit-logs";

export function getAuditLogsPaginated(params: ApiParamsPagination = {}) {
  return http.get<ApiResponseWithPagination<AuditLog>>(auditLogsPath, {
    query: params,
  });
}
