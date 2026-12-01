This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Roles y reservaciones

Los roles `admin` y `operator` ven el menú completo. El rol `user` ve
únicamente Reservaciones y, al iniciar sesión sin una ruta de destino, entra
en esa pantalla. Si intenta abrir otra pantalla privada, se muestra acceso
denegado.

La API limita las consultas y acciones de reservaciones de `user` a las
asociadas a su ID. Las reservas de invitados creadas por personal no se
asocian automáticamente por correo. Las demás API no están restringidas por
rol como parte de esta funcionalidad; ocultar el menú no las protege.

La API incluida utiliza cookies de sesión; configura
`NEXT_PUBLIC_TOKEN_STORAGE=cookie` y, si web y API no comparten origen de
cookies, usa el proxy de API descrito en `app/lib/http/README.md`.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
