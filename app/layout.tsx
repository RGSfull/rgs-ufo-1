import "./globals.css";
import type { Metadata } from "next";
import Providers from "./providers";
import MenuProvider from "./providers/MenuProvider";
import DrawerMount from "./partials/DrawerMount";

export const metadata: Metadata = {
  title: "INNER CIRCLE",
  description: "RGS · UFO",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="cs" className="h-full">
      <head>
        <meta
          name="viewport"
          content="width=device-width,initial-scale=1,maximum-scale=1,viewport-fit=cover"
        />
      </head>
      <body className="h-full bg-[var(--rg-bg)] text-white antialiased">
        <Providers>
          <MenuProvider>
            {children}
            <DrawerMount />
          </MenuProvider>
        </Providers>
      </body>
    </html>
  );
}