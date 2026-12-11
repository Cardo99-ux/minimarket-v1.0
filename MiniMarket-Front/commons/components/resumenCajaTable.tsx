import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Paper,
  Snackbar,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import AccountBalanceWalletIcon from "@mui/icons-material/AccountBalanceWallet";
import LockOpenIcon from "@mui/icons-material/LockOpen";
import LockIcon from "@mui/icons-material/Lock";
import { api } from "../../lib/api";

type CajaActual = {
  id: number;
  fecha_apertura: string;
  fecha_cierre: string | null;
  saldo_inicial: number;
  saldo_final: number | null;
  estado: string;
  total_ventas: number;
};

type VentaDelDia = {
  id: number;
  fecha: string;
  total: number;
  medio_pago: string;
  id_caja: number;
  cantidad_items: number;
};

export const Index = () => {
  const [caja, setCaja] = useState<CajaActual | null>(null);
  const [ventas, setVentas] = useState<VentaDelDia[]>([]);
  const [saldoInicial, setSaldoInicial] = useState("0");
  const [saldoFinal, setSaldoFinal] = useState("");
  const [openDialog, setOpenDialog] = useState<"abrir" | "cerrar" | null>(null);
  const [loading, setLoading] = useState(false);
  const [snack, setSnack] = useState({ open: false, message: "", severity: "success" as "success" | "error" });

  const cargarDatos = useCallback(async () => {
    setLoading(true);
    try {
      const [cajaData, ventasData] = await Promise.all([
        api.get("/api/ventas/caja-del-dia"),
        api.get("/api/ventas/ventas-del-dia"),
      ]);
      setCaja(cajaData && typeof cajaData === "object" && !Array.isArray(cajaData) ? cajaData : null);
      setVentas(Array.isArray(ventasData) ? ventasData : []);
    } catch (err) {
      setSnack({
        open: true,
        message: err instanceof Error ? err.message : "No se pudo cargar la caja",
        severity: "error",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void cargarDatos();
  }, [cargarDatos]);

  const cajaAbierta = caja?.estado?.toUpperCase() === "ABIERTA";
  const ventasSesion = useMemo(
    () => (caja ? ventas.filter((venta) => venta.id_caja === caja.id) : []),
    [caja, ventas]
  );
  const totalVentasSesion = useMemo(
    () => ventasSesion.reduce((total, venta) => total + Number(venta.total || 0), 0),
    [ventasSesion]
  );

  const fmt = (valor: number) =>
    valor.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const abrirCaja = async () => {
    const saldo = Number(saldoInicial);
    if (!Number.isFinite(saldo) || saldo < 0) {
      setSnack({ open: true, message: "Ingrese un saldo inicial valido", severity: "error" });
      return;
    }
    try {
      await api.post("/api/ventas/abrir-caja", { saldo_inicial: saldo });
      setOpenDialog(null);
      setSaldoInicial("0");
      setSnack({ open: true, message: "Caja abierta correctamente", severity: "success" });
      await cargarDatos();
    } catch (err) {
      setSnack({
        open: true,
        message: err instanceof Error ? err.message : "No se pudo abrir la caja",
        severity: "error",
      });
    }
  };

  const cerrarCaja = async () => {
    if (!caja) return;
    const saldo = Number(saldoFinal);
    if (!Number.isFinite(saldo) || saldo < 0) {
      setSnack({ open: true, message: "Ingrese un saldo final valido", severity: "error" });
      return;
    }
    try {
      await api.post("/api/ventas/cerrar-caja", { id_caja: caja.id, saldo_final: saldo });
      setOpenDialog(null);
      setSaldoFinal("");
      setSnack({ open: true, message: "Caja cerrada correctamente", severity: "success" });
      await cargarDatos();
    } catch (err) {
      setSnack({
        open: true,
        message: err instanceof Error ? err.message : "No se pudo cerrar la caja",
        severity: "error",
      });
    }
  };

  return (
    <Box>
      <Paper elevation={0} sx={{ p: 3, mb: 3 }}>
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 2, flexWrap: "wrap" }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
            <AccountBalanceWalletIcon color="primary" />
            <Typography variant="h6" sx={{ fontWeight: 700 }}>Estado de caja</Typography>
          </Box>
          <Chip
            label={cajaAbierta ? "Caja abierta" : "Caja cerrada"}
            color={cajaAbierta ? "success" : "default"}
          />
        </Box>

        {caja ? (
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(4, 1fr)" }, gap: 2, mt: 3 }}>
            <Box><Typography variant="caption" color="text.secondary">Apertura</Typography><Typography>{caja.fecha_apertura}</Typography></Box>
            <Box><Typography variant="caption" color="text.secondary">Saldo inicial</Typography><Typography>${fmt(Number(caja.saldo_inicial))}</Typography></Box>
            <Box><Typography variant="caption" color="text.secondary">Ventas de la sesion</Typography><Typography>${fmt(totalVentasSesion)}</Typography></Box>
            <Box><Typography variant="caption" color="text.secondary">Cantidad de ventas</Typography><Typography>{ventasSesion.length}</Typography></Box>
          </Box>
        ) : (
          <Typography color="text.secondary" sx={{ mt: 2 }}>No hay una caja registrada para hoy.</Typography>
        )}

        <Box sx={{ mt: 3, display: "flex", gap: 1, flexWrap: "wrap" }}>
          <Button
            variant="contained"
            startIcon={<LockOpenIcon />}
            disabled={loading || cajaAbierta}
            onClick={() => setOpenDialog("abrir")}
          >
            Abrir caja
          </Button>
          <Button
            variant="outlined"
            color="error"
            startIcon={<LockIcon />}
            disabled={loading || !cajaAbierta}
            onClick={() => {
              setSaldoFinal(String(totalVentasSesion + Number(caja?.saldo_inicial || 0)));
              setOpenDialog("cerrar");
            }}
          >
            Cerrar caja
          </Button>
        </Box>
      </Paper>

      <Paper elevation={0} sx={{ p: 3 }}>
        <Typography variant="h6" sx={{ mb: 2, fontWeight: 700 }}>Registro de ventas del dia</Typography>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>N. venta</TableCell>
                <TableCell>Medio de pago</TableCell>
                <TableCell align="right">Items</TableCell>
                <TableCell align="right">Total</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {ventasSesion.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} align="center" sx={{ py: 4 }}>No hay ventas registradas en esta sesion.</TableCell>
                </TableRow>
              ) : ventasSesion.map((venta) => (
                <TableRow key={venta.id}>
                  <TableCell>#{venta.id}</TableCell>
                  <TableCell>{venta.medio_pago}</TableCell>
                  <TableCell align="right">{venta.cantidad_items}</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700 }}>${fmt(Number(venta.total))}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      <Dialog open={openDialog === "abrir"} onClose={() => setOpenDialog(null)} fullWidth maxWidth="xs">
        <DialogTitle>Apertura manual de caja</DialogTitle>
        <DialogContent sx={{ pt: 1 }}>
          <TextField
            autoFocus
            label="Saldo inicial"
            type="number"
            value={saldoInicial}
            onChange={(event) => setSaldoInicial(event.target.value)}
            inputProps={{ min: 0, step: 0.01 }}
            fullWidth
            sx={{ mt: 1 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDialog(null)}>Cancelar</Button>
          <Button variant="contained" onClick={() => void abrirCaja()} startIcon={<LockOpenIcon />}>Abrir</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={openDialog === "cerrar"} onClose={() => setOpenDialog(null)} fullWidth maxWidth="xs">
        <DialogTitle>Cierre de caja</DialogTitle>
        <DialogContent sx={{ pt: 1 }}>
          <TextField
            autoFocus
            label="Saldo final contado"
            type="number"
            value={saldoFinal}
            onChange={(event) => setSaldoFinal(event.target.value)}
            inputProps={{ min: 0, step: 0.01 }}
            fullWidth
            sx={{ mt: 1 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDialog(null)}>Cancelar</Button>
          <Button variant="contained" color="error" onClick={() => void cerrarCaja()} startIcon={<LockIcon />}>Cerrar</Button>
        </DialogActions>
      </Dialog>

      <Snackbar open={snack.open} autoHideDuration={4000} onClose={() => setSnack((current) => ({ ...current, open: false }))}>
        <Alert severity={snack.severity} variant="filled" sx={{ width: "100%" }}>{snack.message}</Alert>
      </Snackbar>
    </Box>
  );
};
