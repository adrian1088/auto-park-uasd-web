"use client";
import HeaderPage from "@/app/components/HeaderPage";
import { Card, Flex } from "antd";
import { DataTableAuditLog } from "./components/DataTableAuditLog";

export default function AuditLogsPage() {
  return (
    <Flex vertical gap={16}>
      <HeaderPage
        title="Registros de auditoría"
        description="Revisar los registros de auditoría del sistema."
      />
      <Card
        title="Actividad registrada"
        styles={{
          body: {
            padding: 0,
          },
        }}
      >
        <DataTableAuditLog />
      </Card>
    </Flex>
  );
}