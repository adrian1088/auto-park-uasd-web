import Image from "next/image";

export type AppLogoFullProps = {
  variant?: "full" | "side" | "sideCollapsed";
  style?: React.CSSProperties;
};

export const AppLogo = ({ variant = "full", style }: AppLogoFullProps) => {
  if (variant === "sideCollapsed") {
    return (
      <Image
        loading="eager"
        src="/images/logo-without-name.png"
        alt="Auto Park UASD"
        width={40}
        height={60}
        style={{
          width: "100%",
          maxWidth: 60,
          height: "auto",
          ...style,
        }}
      />
    );
  }
  if (variant === "side") {
    return (
      <Image
        loading="eager"
        src="/images/logo2.png"
        alt="Auto Park UASD"
        width={230}
        height={60}
        style={{
          width: "100%",
          maxWidth: 230,
          height: "auto",
          ...style,
        }}
      />
    );
  }

  return (
    <Image
      loading="eager"
      src="/images/logo.png"
      alt="Auto Park UASD"
      width={855}
      height={247}
      style={{
        width: "100%",
        maxWidth: 300,
        height: "auto",
        marginBottom: 44,
        ...style,
      }}
    />
  );
};
