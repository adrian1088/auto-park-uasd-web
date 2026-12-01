"use client";

import {
  getAuditLogsPaginated,
  type AuditLog,
  type AuditLogStatus,
} from "@/app/lib/api/audit-logs";
import { DEFAULT_PAGE_SIZE } from "@/app/lib/constants";
import { getErrorMessage } from "@/app/lib/utils";
import { Alert, Button, Table, Tag, Typography } from "antd";
import type { TableProps } from "antd";
import { useEffect, useState } from "react";

function getStatusTag(status: AuditLogStatus) {
  return status === "SUCCESS" ? (
    <Tag color="green">Exitoso</Tag>
  ) : (
    <Tag color="red">Error</Tag>
  );
}

function hasDetails(auditLog: AuditLog) {
  return Boolean(auditLog.payload || auditLog.errorMessage);
}

export function DataTableAuditLog() {
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [reloadKey, setReloadKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadAuditLogs() {
      setLoading(true);
      setLoadError(null);

      try {
        const response = await getAuditLogsPaginated({
          page,
          limit: pageSize,
        });

        if (!active) return;
        setAuditLogs(response.data);
        setTotal(response.meta.total);
      } catch (error) {
        if (active) setLoadError(getErrorMessage(error));
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadAuditLogs();
    return () => {
      active = false;
    };
  }, [page, pageSize, reloadKey]);

  const columns: TableProps<AuditLog>["columns"] = [
    {
      title: "ID",
      dataIndex: "id",
      key: "id",
      width: 80,
    },
    {
      title: "Acción",
      dataIndex: "action",
      key: "action",
    },
    {
      title: "Recurso",
      dataIndex: "resource",
      key: "resource",
      render: (resource: string, auditLog) =>
        auditLog.resourceId
          ? `${resource} #${auditLog.resourceId}`
          : resource,
    },
    {
      title: "Usuario",
      dataIndex: "userId",
      key: "userId",
      width: 110,
      render: (userId: number | null) => userId ?? "Sistema",
    },
    {
      title: "Estado",
      dataIndex: "status",
      key: "status",
      width: 110,
      render: getStatusTag,
    },
  ];

  return (
    <>
      {loadError && (
        <Alert
          type="error"
          showIcon
          title="No se pudieron cargar los registros de auditoría."
          description={loadError}
          action={
            <Button
              size="small"
              onClick={() => setReloadKey((key) => key + 1)}
            >
              Reintentar
            </Button>
          }
        />
      )}
      <Table<AuditLog>
        rowKey="id"
        columns={columns}
        dataSource={auditLogs}
        loading={loading}
        scroll={{ x: 800 }}
        locale={{ emptyText: "Sin registros de auditoría." }}
        expandable={{
          rowExpandable: hasDetails,
          expandedRowRender: (auditLog) => (
            <>
              {auditLog.errorMessage && (
                <Typography.Paragraph type="danger">
                  {auditLog.errorMessage}
                </Typography.Paragraph>
              )}
              {auditLog.payload && (
                <Typography.Paragraph copyable={{ text: JSON.stringify(auditLog.payload) }}>
                  <pre style={{ margin: 0, whiteSpace: "pre-wrap" }}>
                    {JSON.stringify(auditLog.payload, null, 2)}
                  </pre>
                </Typography.Paragraph>
              )}
            </>
          ),
        }}
        pagination={{
          current: page,
          pageSize,
          total,
          showSizeChanger: true,
          style: { paddingRight: "24px" },
        }}
        onChange={(pagination) => {
          setPage(pagination.current ?? 1);
          setPageSize(pagination.pageSize ?? DEFAULT_PAGE_SIZE);
        }}
      />
    </>
  );
}
