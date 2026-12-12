import { createTheme, responsiveFontSizes } from "@mui/material/styles";

export const getDarkTheme = (mode: "dark" | "light" = "dark") => {
  const isDark = mode === "dark";

  let theme = createTheme({
    palette: {
      mode,
      primary: {
        main: "#6366f1", // Indigo Accent
        light: "#818cf8",
        dark: "#4f46e5",
        contrastText: "#ffffff",
      },
      secondary: {
        main: "#10b981", // Emerald Neon Accent
        light: "#34d399",
        dark: "#059669",
        contrastText: "#ffffff",
      },
      background: {
        default: isDark ? "#0b0f19" : "#edf2f8",
        paper: isDark ? "#1e293b" : "#f8fafc",
      },
      text: {
        primary: isDark ? "#f8fafc" : "#0f172a",
        secondary: isDark ? "#94a3b8" : "#64748b",
      },
      divider: isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.08)",
      action: {
        hover: isDark ? "rgba(255, 255, 255, 0.04)" : "rgba(0, 0, 0, 0.04)",
        selected: isDark ? "rgba(99, 102, 241, 0.16)" : "rgba(99, 102, 241, 0.08)",
      },
    },
    shape: {
      borderRadius: 12,
    },
    typography: {
      fontFamily: [
        "Inter",
        "-apple-system",
        "BlinkMacSystemFont",
        '"Segoe UI"',
        "Roboto",
        "sans-serif",
      ].join(","),
      h5: {
        fontWeight: 700,
        letterSpacing: "-0.02em",
      },
      h6: {
        fontWeight: 600,
        letterSpacing: "-0.01em",
      },
      subtitle1: {
        fontWeight: 500,
      },
      button: {
        textTransform: "none",
        fontWeight: 600,
      },
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          body: {
            backgroundColor: isDark ? "#0b0f19" : "#f8fafc",
            color: isDark ? "#f8fafc" : "#0f172a",
            scrollbarWidth: "thin",
            "&::-webkit-scrollbar": {
              width: "8px",
              height: "8px",
            },
            "&::-webkit-scrollbar-track": {
              background: isDark ? "#0b0f19" : "#f1f5f9",
            },
            "&::-webkit-scrollbar-thumb": {
              background: isDark ? "#334155" : "#cbd5e1",
              borderRadius: "4px",
            },
            "&::-webkit-scrollbar-thumb:hover": {
              background: isDark ? "#475569" : "#94a3b8",
            },
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: {
            backgroundImage: "none",
            borderRadius: 16,
            border: isDark ? "1px solid rgba(255, 255, 255, 0.07)" : "1px solid rgba(100, 116, 139, 0.18)",
            boxShadow: isDark
              ? "0 4px 20px 0 rgba(0, 0, 0, 0.35)"
              : "0 3px 14px 0 rgba(51, 65, 85, 0.08)",
          },
          outlined: {
            borderColor: isDark ? "rgba(255, 255, 255, 0.10)" : "rgba(100, 116, 139, 0.22)",
          },
        },
      },
      MuiCard: {
        styleOverrides: {
          root: {
            backgroundImage: "none",
            backgroundColor: isDark ? "#1e293b" : "#f8fafc",
            border: isDark ? "1px solid rgba(255, 255, 255, 0.08)" : "1px solid rgba(100, 116, 139, 0.20)",
          },
        },
      },
      MuiButton: {
        styleOverrides: {
          root: {
            borderRadius: 10,
            padding: "8px 18px",
            boxShadow: "none",
            transition: "all 0.2s ease-in-out",
            "&:hover": {
              transform: "translateY(-1px)",
              boxShadow: "0 4px 12px rgba(99, 102, 241, 0.25)",
            },
          },
          containedPrimary: {
            backgroundColor: "#4f46e5",
            color: "#ffffff",
            "&:hover": {
              backgroundColor: "#4338ca",
              boxShadow: "0 4px 12px rgba(79, 70, 229, 0.24)",
            },
          },
          containedSecondary: {
            backgroundColor: "#059669",
            color: "#ffffff",
            "&:hover": {
              backgroundColor: "#047857",
              boxShadow: "0 4px 12px rgba(5, 150, 105, 0.24)",
            },
          },
          containedSuccess: {
            backgroundColor: "#059669",
            color: "#ffffff",
          },
        },
      },
      MuiTableCell: {
        styleOverrides: {
          root: {
            borderColor: isDark ? "rgba(255, 255, 255, 0.06)" : "rgba(0, 0, 0, 0.06)",
            padding: "12px 16px",
          },
          head: {
            fontWeight: 600,
            backgroundColor: isDark ? "#151e2e" : "#f1f5f9",
            color: isDark ? "#94a3b8" : "#475569",
            textTransform: "uppercase",
            fontSize: "0.75rem",
            letterSpacing: "0.05em",
          },
        },
      },
      MuiTableRow: {
        styleOverrides: {
          root: {
            transition: "background-color 0.15s ease",
            "&:hover": {
              backgroundColor: isDark ? "rgba(255, 255, 255, 0.02) !important" : "rgba(0, 0, 0, 0.02) !important",
            },
          },
        },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            borderRadius: 10,
            backgroundColor: isDark ? "rgba(15, 23, 42, 0.6)" : "#f8fafc",
            "& .MuiOutlinedInput-notchedOutline": {
              borderColor: isDark ? "rgba(255, 255, 255, 0.12)" : "rgba(100, 116, 139, 0.28)",
            },
            "&:hover .MuiOutlinedInput-notchedOutline": {
              borderColor: isDark ? "rgba(255, 255, 255, 0.3)" : "rgba(71, 85, 105, 0.48)",
            },
            "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
              borderColor: "#6366f1",
              borderWidth: 2,
            },
          },
        },
      },
      MuiDrawer: {
        styleOverrides: {
          paper: {
            backgroundColor: isDark ? "#0f172a" : "#e8eef6",
            borderRight: isDark ? "1px solid rgba(255, 255, 255, 0.07)" : "1px solid rgba(100, 116, 139, 0.22)",
          },
        },
      },
    },
  });

  return responsiveFontSizes(theme);
};
