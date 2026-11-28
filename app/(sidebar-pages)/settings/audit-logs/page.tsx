"use client";
import HeaderPage from "@/app/components/HeaderPage";
import { Flex, message } from "antd";

export const AuditLogsPage = () => {
  const [messageApi, contextHolder] = message.useMessage();

  return (
       <Flex vertical gap={16}>
      {contextHolder}
      <HeaderPage
        title="Audit Logs"
        description="Revisar los registros de auditoría del sistema."
      />
    </Flex>
  );
};