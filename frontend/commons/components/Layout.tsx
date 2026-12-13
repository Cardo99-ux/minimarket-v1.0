import React, { useState } from "react";
import { AppBar, Toolbar, Typography, Box, IconButton, Tooltip, useTheme } from "@mui/material";
import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";
import Brightness4Icon from "@mui/icons-material/Brightness4";
import Brightness7Icon from "@mui/icons-material/Brightness7";
import MenuIcon from "@mui/icons-material/Menu";
import RefreshIcon from "@mui/icons-material/Refresh";
import { SideMenu } from ".";
import { useColorMode } from "../../src/pages/_app";

export const Index = ({ children }: { children: React.ReactNode }) => {
  const [, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const theme = useTheme();
  const { mode, toggleColorMode } = useColorMode();
  const APP_BAR_HEIGHT = 64;

  const isDark = theme.palette.mode === "dark";

  return (
    <Box
      sx={{
        minHeight: ["100vh", "100dvh"],
        width: "100%",
        display: "flex",
        flexDirection: "column",
        bgcolor: "background.default",
        color: "text.primary",
        overflowX: "clip",
      }}
    >
      <AppBar
        position="fixed"
        elevation={0}
        sx={{
          zIndex: theme.zIndex.drawer + 1,
          height: `${APP_BAR_HEIGHT}px`,
          justifyContent: "center",
          backgroundColor: isDark
            ? "rgba(15, 23, 42, 0.82)"
            : "rgba(226, 232, 240, 0.96)",
          backdropFilter: "blur(12px)",
          borderBottom: isDark
            ? "1px solid rgba(255, 255, 255, 0.08)"
            : "1px solid rgba(100, 116, 139, 0.22)",
          color: "text.primary",
        }}
      >
        <Toolbar sx={{ minHeight: `${APP_BAR_HEIGHT}px`, justifyContent: "space-between", gap: 1 }}>
          <Box sx={{ display: "flex", alignItems: "center", minWidth: 0 }}>
            <IconButton
              color="inherit"
              edge="start"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="abrir menú"
              sx={{
                display: { xs: "inline-flex", md: "none" },
                mr: 1,
              }}
            >
              <MenuIcon />
            </IconButton>
            <Box
              sx={{
                width: 38,
                height: 38,
                borderRadius: "10px",
                background: "linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#ffffff",
                mr: 1.5,
                flexShrink: 0,
                boxShadow: "0 4px 12px rgba(99, 102, 241, 0.35)",
              }}
            >
              <ShoppingCartIcon fontSize="small" />
            </Box>
            <Typography
              variant="h6"
              noWrap
              sx={{
                fontWeight: 700,
                background: isDark
                  ? "linear-gradient(90deg, #ffffff 0%, #cbd5e1 100%)"
                  : "linear-gradient(90deg, #0f172a 0%, #334155 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                letterSpacing: "-0.02em",
              }}
            >
              Minimarket
            </Typography>
          </Box>

          <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexShrink: 0 }}>
            <Tooltip title="Actualizar pantalla">
              <IconButton
                onClick={() => window.location.reload()}
                color="inherit"
                aria-label="Actualizar pantalla"
                sx={{
                  bgcolor: isDark ? "rgba(255, 255, 255, 0.05)" : "rgba(0, 0, 0, 0.04)",
                  border: isDark ? "1px solid rgba(255, 255, 255, 0.1)" : "1px solid rgba(0, 0, 0, 0.08)",
                  "&:hover": {
                    bgcolor: isDark ? "rgba(255, 255, 255, 0.1)" : "rgba(0, 0, 0, 0.08)",
                  },
                }}
              >
                <RefreshIcon fontSize="small" />
              </IconButton>
            </Tooltip>

            <Tooltip title={`Cambiar a modo ${isDark ? "claro" : "oscuro"}`}>
              <IconButton
                onClick={toggleColorMode}
                color="inherit"
                sx={{
                  bgcolor: isDark ? "rgba(255, 255, 255, 0.05)" : "rgba(0, 0, 0, 0.04)",
                  border: isDark ? "1px solid rgba(255, 255, 255, 0.1)" : "1px solid rgba(0, 0, 0, 0.08)",
                  "&:hover": {
                    bgcolor: isDark ? "rgba(255, 255, 255, 0.1)" : "rgba(0, 0, 0, 0.08)",
                  },
                }}
              >
                {mode === "dark" ? (
                  <Brightness7Icon sx={{ color: "#f59e0b" }} />
                ) : (
                  <Brightness4Icon sx={{ color: "#6366f1" }} />
                )}
              </IconButton>
            </Tooltip>
          </Box>
        </Toolbar>
      </AppBar>

      <Box sx={{ display: "flex", flexGrow: 1, mt: `${APP_BAR_HEIGHT}px`, minWidth: 0 }}>
        <SideMenu
          onCollapse={setCollapsed}
          mobileOpen={mobileOpen}
          onMobileClose={() => setMobileOpen(false)}
        />

        <Box
          component="main"
          sx={{
            flexGrow: 1,
            minWidth: 0,
            width: "100%",
            p: { xs: 2, md: 3 },
            overflowX: "hidden",
            minHeight: [`calc(100vh - ${APP_BAR_HEIGHT}px)`, `calc(100dvh - ${APP_BAR_HEIGHT}px)`],
            boxSizing: "border-box",
            bgcolor: isDark ? "background.default" : "#edf2f8",
          }}
        >
          <Box
            sx={{
              width: "100%",
              minWidth: 0,
              maxWidth: "1440px",
              mx: "auto",
            }}
          >
            {children}
          </Box>
        </Box>
      </Box>
    </Box>
  );
};
