import React, { useState } from "react";
import { AppBar, Toolbar, Typography, Box, IconButton, Tooltip, useTheme } from "@mui/material";
import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";
import Brightness4Icon from "@mui/icons-material/Brightness4";
import Brightness7Icon from "@mui/icons-material/Brightness7";
import { SideMenu } from ".";
import { collapsedWidth, drawerWidth } from "../styles/sideMenuStyle";
import { useColorMode } from "../../src/pages/_app";

export const Index = ({ children }: { children: React.ReactNode }) => {
  const [collapsed, setCollapsed] = useState(false);
  const theme = useTheme();
  const { mode, toggleColorMode } = useColorMode();
  const APP_BAR_HEIGHT = 64;

  const isDark = theme.palette.mode === "dark";

  return (
    <Box
      sx={{
        minHeight: "100vh",
        width: "100%",
        display: "flex",
        flexDirection: "column",
        bgcolor: "background.default",
        color: "text.primary",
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
            : "rgba(255, 255, 255, 0.82)",
          backdropFilter: "blur(12px)",
          borderBottom: isDark
            ? "1px solid rgba(255, 255, 255, 0.08)"
            : "1px solid rgba(0, 0, 0, 0.08)",
          color: "text.primary",
        }}
      >
        <Toolbar sx={{ minHeight: `${APP_BAR_HEIGHT}px`, justifyContent: "space-between" }}>
          <Box sx={{ display: "flex", alignItems: "center" }}>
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
                boxShadow: "0 4px 12px rgba(99, 102, 241, 0.35)",
              }}
            >
              <ShoppingCartIcon fontSize="small" />
            </Box>
            <Typography
              variant="h6"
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
              Minimarket Aron
            </Typography>
          </Box>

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
        </Toolbar>
      </AppBar>

      <Box sx={{ display: "flex", flexGrow: 1, mt: `${APP_BAR_HEIGHT}px` }}>
        <SideMenu onCollapse={setCollapsed} />

        <Box
          component="main"
          sx={{
            flexGrow: 1,
            transition: theme.transitions.create(["margin", "width"], {
              easing: theme.transitions.easing.sharp,
              duration: theme.transitions.duration.leavingScreen,
            }),
            ml: {
              xs: 0,
              md: collapsed ? `${collapsedWidth}px` : `${drawerWidth}px`,
            },
            p: { xs: 2, md: 3 },
            overflow: "auto",
            minHeight: `calc(100vh - ${APP_BAR_HEIGHT}px)`,
          }}
        >
          {children}
        </Box>
      </Box>
    </Box>
  );
};
