"use client";
import {
  Alert,
  Button,
  Checkbox,
  Flex,
  Form,
  Input,
  Typography,
  message,
} from "antd";
import { UserOutlined, LockOutlined } from "@ant-design/icons";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { getCurrentUser, login } from "@/app/lib/api/auth";
import { http } from "@/app/lib/http";
import { AppLogo } from "@/app/components/AppLogo";
import { getErrorMessage } from "@/app/lib/utils";

const { Title, Paragraph, Text, Link } = Typography;

const SignInPage = () => {
  const router = useRouter();
  const isAuthenticated = http.storage.exposesToken && !!http.storage.get();
  const isLoading = false;
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const loginStarted = useRef(false);

  useEffect(() => {
    if (isAuthenticated && !loginStarted.current) {
      void getCurrentUser()
        .then((user) => {
          router.replace(user.role === "user" ? "/reservations" : "/");
        })
        .catch((error: unknown) => {
          setErrorMessage(getErrorMessage(error));
        });
    }
  }, [isAuthenticated, isLoading, router]);

  const onFinish = async (values: {
    identifier: string;
    password: string;
    remember: boolean;
  }) => {
    loginStarted.current = true;
    setSubmitting(true);
    setErrorMessage(null);

    try {
      await login(values.identifier, values.password);
      const user = await getCurrentUser();
      message.success("Bienvenido de nuevo");
      const next = new URLSearchParams(window.location.search).get("next");
      router.replace(
        next && next.startsWith("/") && !next.startsWith("//")
          ? next
          : user.role === "user"
            ? "/reservations"
            : "/",
      );
    } catch (error) {
      const errorMsg = getErrorMessage(error);
      setErrorMessage(
        !errorMsg
          ? "Credenciales inválidas. Verifica tu usuario/correo y contraseña."
          : `No se pudo iniciar sesión: ${errorMsg}`,
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Flex
      align="center"
      justify="center"
      style={{
        width: "100%",
        maxWidth: 380,
        margin: "0 auto",
        padding: "0 24px",
      }}
      vertical
    >
      <AppLogo />
      <Title level={4}>Iniciar Sesión</Title>
      <Paragraph style={{ textAlign: "center" }} type="secondary">
        Usa tu nombre de usuario o dirección de correo electrónico para ingresar
        a la plataforma.
      </Paragraph>
      {errorMessage ? (
        <Alert
          title={errorMessage}
          type="error"
          showIcon
          style={{ width: "100%", marginBottom: 16 }}
        />
      ) : null}
      <Form
        name="login"
        disabled={submitting || isLoading}
        initialValues={{ remember: true }}
        onFinish={onFinish}
        style={{ width: "100%" }}
        layout="vertical"
      >
        <Form.Item
          name="identifier"
          rules={[
            {
              required: true,
              message:
                "Por favor ingresa tu nombre de usuario o correo electrónico!",
            },
          ]}
        >
          <Input
            size="large"
            prefix={<UserOutlined />}
            placeholder="Nombre de usuario o correo electrónico"
            autoComplete="username"
          />
        </Form.Item>
        <Form.Item
          name="password"
          rules={[
            { required: true, message: "Por favor ingresa tu contraseña!" },
          ]}
        >
          <Input.Password
            size="large"
            prefix={<LockOutlined />}
            placeholder="Contraseña"
            autoComplete="current-password"
          />
        </Form.Item>
        <Form.Item>
          <Flex justify="space-between" align="center">
            <Form.Item name="remember" valuePropName="checked" noStyle>
              <Checkbox>
                {" "}
                <Text>Recuérdame</Text>{" "}
              </Checkbox>
            </Form.Item>
            <Link href="/forgot-password" style={{ fontSize: 14 }}>
              Olvidaste tu contraseña
            </Link>
          </Flex>
        </Form.Item>

        <Form.Item>
          <Button
            block
            type="primary"
            size="large"
            htmlType="submit"
            loading={submitting || isLoading}
          >
            Iniciar sesión
          </Button>
        </Form.Item>
      </Form>
      <Flex justify="center" align="center" gap={4} style={{ marginTop: 16 }}>
        <Text>¿No tienes una cuenta? </Text>
        <Link href="/sign-up" style={{ fontSize: 14 }}>
          Regístrate
        </Link>
      </Flex>
    </Flex>
  );
};

export default SignInPage;
