import React, { createContext, useContext, useMemo, useState, useEffect } from "react";
import type { AppProps } from "next/app";
import Head from "next/head";
import { ThemeProvider, CssBaseline } from "@mui/material";
import { getDarkTheme } from "../theme/theme";
import "../app/globals.css";

interface ColorModeContextType {
  toggleColorMode: () => void;
  mode: "dark" | "light";
}

export const ColorModeContext = createContext<ColorModeContextType>({
  toggleColorMode: () => {},
  mode: "dark",
});

export const useColorMode = () => useContext(ColorModeContext);

export default function App({ Component, pageProps }: AppProps) {
  const [mode, setMode] = useState<"dark" | "light">("dark");

  useEffect(() => {
    const savedMode = localStorage.getItem("themeMode") as "dark" | "light" | null;
    if (savedMode) {
      setMode(savedMode);
    }
  }, []);

  const colorMode = useMemo(
    () => ({
      mode,
      toggleColorMode: () => {
        setMode((prevMode) => {
          const nextMode = prevMode === "light" ? "dark" : "light";
          localStorage.setItem("themeMode", nextMode);
          return nextMode;
        });
      },
    }),
    [mode]
  );

  const theme = useMemo(() => getDarkTheme(mode), [mode]);

  return (
    <ColorModeContext.Provider value={colorMode}>
      <Head>
        <title>MiniMarket</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/iconfinder-basket-4341280_120547.ico" />
        <link rel="shortcut icon" href="/iconfinder-basket-4341280_120547.ico" />
      </Head>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <Component {...pageProps} />
      </ThemeProvider>
    </ColorModeContext.Provider>
  );
}
