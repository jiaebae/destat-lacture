import {
  isRouteErrorResponse,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  useLocation,
} from "react-router";

import type { Route } from "./+types/root";
import "./app.css";
import Navigation from "./components/navigation";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { WagmiProvider } from "wagmi";
import { useEffect, useRef, useState } from "react";

type WalletModule = typeof import("./lib/rabbykit.client");

export const links: Route.LinksFunction = () => [
  { rel: "preconnect", href: "https://fonts.googleapis.com" },
  {
    rel: "preconnect",
    href: "https://fonts.gstatic.com",
    crossOrigin: "anonymous",
  },
  {
    rel: "stylesheet",
    href: "https://fonts.googleapis.com/css2?family=Inter:ital,opsz,wght@0,14..32,100..900;1,14..32,100..900&display=swap",
  },
];

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  const location = useLocation();
  const visit = useRef({ key: "", id: "" });
  useEffect(() => {
    if (visit.current.key !== location.key || !visit.current.id) {
      visit.current = { key: location.key, id: crypto.randomUUID() };
    }
    void fetch("/dashboard/visit", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ requestId: visit.current.id }),
    }).then(response => {
      if (response.ok) window.dispatchEvent(new Event("destat:visit-recorded"));
    }).catch(() => { /* Analytics failure must not break navigation. */ });
  }, [location.key]);
  const [queryClient] = useState(() => new QueryClient());
  const [wallet, setWallet] = useState<WalletModule>();
  const [walletError, setWalletError] = useState(false);

  useEffect(() => {
    let active = true;
    import("./lib/rabbykit.client")
      .then((module) => {
        if (active) setWallet(module);
      })
      .catch(() => {
        if (active) setWalletError(true);
      });
    return () => { active = false; };
  }, []);

  const content = (
    <>
      <Navigation onConnect={wallet ? () => wallet.rabbykit.open() : undefined} />
      <main className="min-h-screen px-5 pb-20 pt-32 sm:px-10 sm:pt-24 lg:px-20">
        {walletError && <p role="alert">지갑 연결 화면을 불러오지 못했습니다. 새로고침해 주세요.</p>}
        {wallet ? <Outlet /> : !walletError && <p role="status">연결 설정을 불러오는 중입니다...</p>}
      </main>
    </>
  );

  if (!wallet) return content;

  return (
    <WagmiProvider config={wallet.config}>
      <QueryClientProvider client={queryClient}>
        {content}
      </QueryClientProvider>
    </WagmiProvider>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  let message = "Oops!";
  let details = "An unexpected error occurred.";
  let stack: string | undefined;

  if (isRouteErrorResponse(error)) {
    message = error.status === 404 ? "404" : "Error";
    details =
      error.status === 404
        ? "The requested page could not be found."
        : error.statusText || details;
  } else if (import.meta.env.DEV && error && error instanceof Error) {
    details = error.message;
    stack = error.stack;
  }

  return (
    <main className="pt-16 p-4 container mx-auto">
      <h1>{message}</h1>
      <p>{details}</p>
      {stack && (
        <pre className="w-full p-4 overflow-x-auto">
          <code>{stack}</code>
        </pre>
      )}
    </main>
  );
}
