import React, { useState } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import {
  Box,
  Drawer,
  Toolbar,
  Typography,
  IconButton,
  Divider,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  useMediaQuery,
} from "@mui/material";
import { useTheme } from "@mui/material/styles";

import MenuIcon from "@mui/icons-material/Menu";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import PointOfSaleIcon from "@mui/icons-material/PointOfSale";
import AccountBalanceWalletIcon from "@mui/icons-material/AccountBalanceWallet";
import InventoryIcon from "@mui/icons-material/Inventory";
import ShoppingBagIcon from "@mui/icons-material/ShoppingBag";
import HistoryIcon from "@mui/icons-material/History";
import { collapsedWidth, drawerWidth, styles } from "../styles/sideMenuStyle";

const navItems = [
  { text: "Ventas", href: "/", icon: <PointOfSaleIcon /> },
  { text: "Caja", href: "/caja", icon: <AccountBalanceWalletIcon /> },
  { text: "Stock", href: "/productoStock", icon: <InventoryIcon /> },
  { text: "Lista distribuidores", href: "/historialCompra", icon: <ShoppingBagIcon /> },
  { text: "Historial de caja", href: "/historialCaja", icon: <HistoryIcon /> },
];

interface SideMenuProps {
  onCollapse?: (collapsed: boolean) => void;
  mobileOpen?: boolean;
  onMobileClose?: () => void;
}

export const Index: React.FC<SideMenuProps> = ({
  onCollapse,
  mobileOpen: controlledMobileOpen,
  onMobileClose,
}) => {
  const theme = useTheme();
  const router = useRouter();
  const isDesktop = useMediaQuery(theme.breakpoints.up("md"));
  const [internalMobileOpen, setInternalMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const isControlled = typeof controlledMobileOpen === "boolean";
  const mobileOpen = isControlled ? controlledMobileOpen : internalMobileOpen;
  const closeMobile = () => {
    if (isControlled) {
      onMobileClose?.();
    } else {
      setInternalMobileOpen(false);
    }
  };

  const handleCollapse = (newState: boolean) => {
    setCollapsed(newState);
    onCollapse?.(newState);
  };

  const width = collapsed ? collapsedWidth : drawerWidth;
  const variant = isDesktop ? "permanent" : "temporary";
  const open = isDesktop ? true : mobileOpen;

  const drawerContent = (
    <Box
      sx={{ ...styles.navBox, height: "100%", position: "relative" }}
      role="presentation"
    >
      <Toolbar sx={styles.toolbar(collapsed)}>
        <Typography
          variant="subtitle1"
          noWrap
          sx={{
            display: collapsed ? "none" : "block",
            fontWeight: 700,
            color: "text.secondary",
            fontSize: "0.8rem",
            letterSpacing: "0.08em",
            textTransform: "uppercase",
          }}
        >
          Navegación
        </Typography>
      </Toolbar>

      <Divider sx={{ opacity: 0.5 }} />

      <List sx={styles.list}>
        {navItems.map((item) => {
          const isActive = router.pathname === item.href;
          return (
            <ListItem key={item.text} disablePadding sx={{ display: "block" }}>
              <ListItemButton
                component={Link}
                href={item.href}
                sx={styles.listItemButton(collapsed, isActive)}
                onClick={() => {
                  if (!isDesktop) closeMobile();
                }}
              >
                <ListItemIcon sx={styles.listItemIcon(collapsed, isActive)}>
                  {React.cloneElement(item.icon, { fontSize: "medium" })}
                </ListItemIcon>
                <ListItemText
                  primary={item.text}
                  sx={styles.listItemText(collapsed)}
                />
              </ListItemButton>
            </ListItem>
          );
        })}
      </List>

      <Divider sx={{ opacity: 0.5 }} />

      <Box
        sx={{
          p: 1.5,
          display: "flex",
          justifyContent: collapsed ? "center" : "flex-end",
          alignItems: "center",
        }}
      >
        <IconButton
          aria-label={collapsed ? "Mostrar menú" : "Ocultar menú"}
          onClick={() => handleCollapse(!collapsed)}
          size="medium"
          sx={{
            borderRadius: "10px",
            bgcolor: "action.hover",
            color: "text.secondary",
            "&:hover": { bgcolor: "action.selected", color: "primary.main" },
          }}
        >
          {collapsed ? <ChevronRightIcon /> : <ChevronLeftIcon />}
        </IconButton>
      </Box>
    </Box>
  );

  return (
    <Box
      component="nav"
      sx={{ width: { md: width }, flexShrink: { md: 0 } }}
      aria-label="menu lateral"
    >
      {!isDesktop && !isControlled && (
        <IconButton
          color="inherit"
          edge="start"
          onClick={() => setInternalMobileOpen(true)}
          sx={styles.menuButton(theme)}
          aria-label="abrir menú"
          size="large"
        >
          <MenuIcon />
        </IconButton>
      )}

      <Drawer
        variant={variant}
        open={open}
        onClose={closeMobile}
        ModalProps={{ keepMounted: true }}
        sx={{
          display: { xs: "block", md: "block" },
          "& .MuiDrawer-paper": styles.drawerPaper(width),
        }}
      >
        {drawerContent}
      </Drawer>
    </Box>
  );
};
