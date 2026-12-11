export const drawerWidth = 240;
export const collapsedWidth = 64;

export const styles = {
  drawerPaper: (width: number) => ({
    width,
    boxSizing: "border-box",
    transition: "width 220ms cubic-bezier(0.4, 0, 0.2, 1)",
    overflowX: "hidden",
    boxShadow: "none",
  }),
  navBox: {
    display: "flex",
    flexDirection: "column",
    height: "100%",
  },
  toolbar: (collapsed: boolean) => ({
    display: "flex",
    alignItems: "center",
    justifyContent: collapsed ? "center" : "space-between",
    px: 2,
    minHeight: "64px !important",
  }),
  toggleButton: {
    transition: "opacity 180ms",
    opacity: 0,
    ml: 1,
    bgcolor: "transparent",
    "&:hover": { bgcolor: "action.hover" },
  },
  list: {
    flex: 1,
    overflowY: "auto",
    overflowX: "hidden",
    display: "flex",
    flexDirection: "column",
    px: 1,
    py: 2,
    gap: 0.5,
  },
  listItemButton: (collapsed: boolean, active: boolean) => ({
    minHeight: 46,
    borderRadius: "10px",
    justifyContent: collapsed ? "center" : "flex-start",
    px: collapsed ? 1.5 : 2,
    width: "100%",
    display: "flex",
    alignItems: "center",
    transition: "all 0.2s ease",
    backgroundColor: active ? "rgba(99, 102, 241, 0.12)" : "transparent",
    color: active ? "primary.main" : "text.secondary",
    "&:hover": {
      backgroundColor: active ? "rgba(99, 102, 241, 0.18)" : "action.hover",
      color: active ? "primary.main" : "text.primary",
    },
  }),
  listItemIcon: (collapsed: boolean, active: boolean) => ({
    minWidth: 0,
    mr: collapsed ? 0 : 2,
    justifyContent: "center",
    alignItems: "center",
    display: "flex",
    color: active ? "primary.main" : "text.secondary",
    transition: "color 0.2s ease",
  }),
  listItemText: (collapsed: boolean) => ({
    opacity: collapsed ? 0 : 1,
    width: collapsed ? 0 : "auto",
    minWidth: collapsed ? 0 : "unset",
    padding: 0,
    margin: 0,
    overflow: "hidden",
    transition: "opacity 0.2s, width 0.2s",
    whiteSpace: "nowrap",
    "& .MuiTypography-root": {
      fontWeight: 500,
      fontSize: "0.9rem",
    },
  }),
  userBox: (collapsed: boolean) => ({
    p: 1,
    textAlign: collapsed ? "center" : "left",
  }),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  menuButton: (theme: any) => ({
    position: "fixed",
    top: 12,
    left: 12,
    zIndex: theme.zIndex?.appBar ? theme.zIndex.appBar + 1 : 1200,
    bgcolor: "background.paper",
    boxShadow: 2,
  }),
};
