import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { Suspense, useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { LangProvider } from "@/lib/i18n";
import { SessionProvider } from "@/lib/session";
import { siteQuery } from "@/lib/queries";
import icon from "@/assets/school-icon-180.png.asset.json";
import { PwaControls } from "@/components/site/PwaControls";
import { PaymentSync } from '@/components/site/PaymentSync';
import { ProfileSwitcher } from "@/components/site/ProfileSwitcher";
import { useSession } from "@/lib/session";
import { BirthdayCelebration } from "@/components/site/BirthdayCelebration";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { Toaster } from "@/components/ui/sonner";

function NotFoundComponent() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="font-display text-7xl font-bold text-primary">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <div className="mt-6">
          <Link to="/" className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">This page didn't load</h1>
        <p className="mt-2 text-sm text-muted-foreground">Something went wrong. Please try again.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
          >
            Try again
          </button>
          <a href="/" className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground">
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  loader: ({ context }) => context.queryClient.ensureQueryData(siteQuery),
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { name: "theme-color", content: "#D97922" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { title: "Saraswati Shishu Vidya Mandir, Sankhula" },
      { name: "description", content: "Official website & portal of Saraswati Shishu Vidya Mandir, Sankhula, Bhadrak." },
      { property: "og:title", content: "Saraswati Shishu Vidya Mandir, Sankhula" },
      { property: "og:description", content: "Official website & portal of Saraswati Shishu Vidya Mandir, Sankhula, Bhadrak." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "icon", href: icon.url, type: "image/png" },
      { rel: "apple-touch-icon", href: icon.url },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Baloo+Bhaina+2:wght@500;600;700;800&family=Manrope:wght@400;500;600;700&family=Noto+Sans+Oriya:wght@400;600;700&family=Tiro+Devanagari+Sanskrit&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="or">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  return (
    <QueryClientProvider client={queryClient}>
      <LangProvider>
        <SessionProvider>
          <Suspense fallback={<div className="min-h-screen bg-background" />}>
            <div className="flex min-h-screen flex-col bg-background">
              <PwaControls />
              <PaymentSync />
              <Header />
              <ProfileSwitcher />
              <main className="flex-1">
                <PersonalizedOutlet />
              </main>
              <Footer />
            </div>
          </Suspense>
          <Toaster richColors position="top-center" />
        </SessionProvider>
      </LangProvider>
    </QueryClientProvider>
  );
}

function PersonalizedOutlet() { const { token } = useSession(); return <Outlet key={token ?? "public"} />; }
