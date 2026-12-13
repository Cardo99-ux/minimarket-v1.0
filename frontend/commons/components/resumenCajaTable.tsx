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
  ToggleButton,
  ToggleButtonGroup,
  TextField,
  Typography,
  MenuItem,
} from "@mui/material";
import AccountBalanceWalletIcon from "@mui/icons-material/AccountBalanceWallet";
import LockOpenIcon from "@mui/icons-material/LockOpen";
import LockIcon from "@mui/icons-material/Lock";
import DownloadIcon from "@mui/icons-material/Download";
import { api } from "../../lib/api";
import { useBeforeUnload } from "../hooks/useBeforeUnload";

type CajaActual = {
  id: number;
  fecha_apertura: string;
  fecha_cierre: string | null;
  saldo_inicial: number;
  saldo_final: number | null;
  estado: string;
  total_ventas: number;
  desglose_medios_pago?: Record<string, number>;
  total_ingresos_extra?: number;
  total_egresos?: number;
  efectivo_esperado?: number;
  ganancia_estimada?: number;
};

type VentaDelDia = {
  id: number;
  fecha: string;
  total: number;
  medio_pago: string;
  estado: string;
  id_caja: number;
  cantidad_items: number;
};

type CajaHistorica = {
  id: number;
  fecha_apertura: string;
  fecha_cierre: string | null;
  saldo_inicial: number;
  saldo_final: number | null;
  total_ventas: number;
  saldo_esperado: number | null;
  diferencia: number | null;
};

type PeriodoCaja = "diario" | "semanal" | "anual";

export const Index = ({ modo = "caja" }: { modo?: "caja" | "historial" }) => {
  const [caja, setCaja] = useState<CajaActual | null>(null);
  const [ventas, setVentas] = useState<VentaDelDia[]>([]);
  const [cajasHistoricas, setCajasHistoricas] = useState<CajaHistorica[]>([]);
  const [periodo, setPeriodo] = useState<PeriodoCaja>("diario");
  const [saldoInicial, setSaldoInicial] = useState("0");
  const [saldoFinal, setSaldoFinal] = useState("");
  const [openDialog, setOpenDialog] = useState<"abrir" | "cerrar" | "movimiento" | null>(null);
  const [tipoMovimiento, setTipoMovimiento] = useState<"INGRESO" | "EGRESO">("EGRESO");
  const [montoMovimiento, setMontoMovimiento] = useState("");
  const [motivoMovimiento, setMotivoMovimiento] = useState("");
  const [resultadoArqueo, setResultadoArqueo] = useState<{
    saldo_esperado: number;
    saldo_final: number;
    diferencia: number;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [snack, setSnack] = useState({ open: false, message: "", severity: "success" as "success" | "error" });

  useBeforeUnload(openDialog !== null);

  const cargarDatos = useCallback(async () => {
    setLoading(true);
    try {
      if (modo === "historial") {
        const historial = await api.get(`/api/ventas/historial-cajas-completo?periodo=${periodo}`);
        setCajasHistoricas(Array.isArray(historial) ? historial : []);
        return;
      }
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
  }, [modo, periodo]);

  useEffect(() => {
    void cargarDatos();
  }, [cargarDatos]);

  const cajaAbierta = caja?.estado?.toUpperCase() === "ABIERTA";
  const ventasSesion = useMemo(
    () => (caja ? ventas.filter((venta) => venta.id_caja === caja.id) : []),
    [caja, ventas]
  );
  const totalVentasSesion = useMemo(
    () => ventasSesion
      .filter((venta) => venta.estado !== "ANULADA")
      .reduce((total, venta) => total + Number(venta.total || 0), 0),
    [ventasSesion]
  );

  const fmt = (valor: number) =>
    Number(valor).toFixed(2);

  const cajasFiltradas = useMemo(() => {
    return cajasHistoricas;
  }, [cajasHistoricas]);

  const resumenHistorico = useMemo(() => ({
    sesiones: cajasFiltradas.length,
    ventas: cajasFiltradas.reduce(
      (total, sesion) => total + Number(sesion.total_ventas || 0),
      0
    ),
  }), [cajasFiltradas]);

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

  const registrarMovimiento = async () => {
    const monto = Number(montoMovimiento);
    if (!Number.isFinite(monto) || monto <= 0) {
      setSnack({ open: true, message: "El monto debe ser mayor que cero", severity: "error" });
      return;
    }
    if (!motivoMovimiento.trim()) {
      setSnack({ open: true, message: "Ingrese el motivo del movimiento", severity: "error" });
      return;
    }
    try {
      await api.post("/api/ventas/caja/movimiento", {
        tipo: tipoMovimiento,
        monto,
        motivo: motivoMovimiento.trim(),
      });
      setOpenDialog(null);
      setMontoMovimiento("");
      setMotivoMovimiento("");
      setSnack({ open: true, message: "Movimiento registrado", severity: "success" });
      await cargarDatos();
    } catch (err) {
      setSnack({
        open: true,
        message: err instanceof Error ? err.message : "No se pudo registrar el movimiento",
        severity: "error",
      });
    }
  };

  const descargarBackup = async () => {
    try {
      const hostname = window.location.hostname || "127.0.0.1";
      const response = await fetch(`http://${hostname}:5000/api/sistema/backup`);
      if (!response.ok) {
        throw new Error("No se pudo crear el respaldo");
      }
      const blob = await response.blob();
      const disposition = response.headers.get("Content-Disposition") || "";
      const match = disposition.match(/filename="?([^";]+)"?/i);
      const filename = match?.[1] || `backup_minimarket_${new Date().toISOString().replace(/[:.]/g, "-")}.sqlite3`;
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setSnack({ open: true, message: "Backup descargado correctamente", severity: "success" });
    } catch (err) {
      setSnack({
        open: true,
        message: err instanceof Error ? err.message : "No se pudo descargar el backup",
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
      const resultado = await api.post("/api/ventas/cerrar-caja", { id_caja: caja.id, saldo_final: saldo });
      setResultadoArqueo({
        saldo_esperado: Number(resultado.saldo_esperado || 0),
        saldo_final: Number(resultado.saldo_final || saldo),
        diferencia: Number(resultado.diferencia || 0),
      });
      setOpenDialog(null);
      setSaldoFinal("");
      const diferencia = Number(resultado.diferencia || 0);
      setSnack({
        open: true,
        message: `Caja cerrada. Esperado $${fmt(Number(resultado.saldo_esperado || 0))}; diferencia $${fmt(diferencia)}`,
        severity: diferencia === 0 ? "success" : "error",
      });
      await cargarDatos();
    } catch (err) {
      setSnack({
        open: true,
        message: err instanceof Error ? err.message : "No se pudo cerrar la caja",
        severity: "error",
      });
    }
  };

  const anularVenta = async (idVenta: number) => {
    if (!cajaAbierta) return;
    try {
      await api.del(`/api/ventas/anular-venta/${idVenta}`);
      setSnack({ open: true, message: "Venta anulada", severity: "success" });
      await cargarDatos();
    } catch (err) {
      setSnack({
        open: true,
        message: err instanceof Error ? err.message : "No se pudo anular la venta",
        severity: "error",
      });
    }
  };

  if (modo === "historial") {
    const formatearFecha = (fecha: string | null) => {
      if (!fecha) return "—";
      const valor = new Date(String(fecha).replace(" ", "T"));
      return Number.isNaN(valor.getTime())
        ? fecha
        : valor.toLocaleString("es-AR", {
            dateStyle: "short",
            timeStyle: "short",
          });
    };

    return (
      <Box>
        <Paper elevation={0} sx={{ p: 3, mb: 3 }}>
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 2, flexWrap: "wrap" }}>
            <Typography variant="h6" sx={{ fontWeight: 700 }}>Control de sesiones de caja</Typography>
            <ToggleButtonGroup
              exclusive
              size="small"
              value={periodo}
              onChange={(_, nuevoPeriodo: PeriodoCaja | null) => {
                if (nuevoPeriodo) setPeriodo(nuevoPeriodo);
              }}
              aria-label="Periodo del historial"
            >
              <ToggleButton value="diario">Diario</ToggleButton>
              <ToggleButton value="semanal">Semanal</ToggleButton>
              <ToggleButton value="anual">Anual</ToggleButton>
            </ToggleButtonGroup>
          </Box>

          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(3, 1fr)" }, gap: 2, mt: 3 }}>
            <Box>
              <Typography variant="caption" color="text.secondary">Sesiones</Typography>
              <Typography variant="h5" sx={{ fontWeight: 700 }}>{resumenHistorico.sesiones}</Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary">Total vendido</Typography>
              <Typography variant="h5" sx={{ fontWeight: 700 }}>${fmt(resumenHistorico.ventas)}</Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary">Periodo</Typography>
              <Typography variant="h5" sx={{ fontWeight: 700, textTransform: "capitalize" }}>{periodo}</Typography>
            </Box>
          </Box>
        </Paper>

        <Paper elevation={0} sx={{ p: 3 }}>
          <Typography variant="h6" sx={{ mb: 2, fontWeight: 700 }}>Historial de aperturas y cierres</Typography>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Sesion</TableCell>
                  <TableCell>Apertura</TableCell>
                  <TableCell>Cierre</TableCell>
                  <TableCell align="right">Saldo inicial</TableCell>
                  <TableCell align="right">Ventas</TableCell>
                  <TableCell align="right">Saldo final</TableCell>
                  <TableCell align="right">Saldo esperado</TableCell>
                  <TableCell align="right">Diferencia</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={8} align="center" sx={{ py: 4 }}>Cargando sesiones...</TableCell>
                  </TableRow>
                ) : cajasFiltradas.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} align="center" sx={{ py: 4 }}>No hay sesiones registradas en este periodo.</TableCell>
                  </TableRow>
                ) : cajasFiltradas.map((sesion) => (
                  <TableRow key={sesion.id} hover>
                    <TableCell sx={{ fontWeight: 700 }}>#{sesion.id}</TableCell>
                    <TableCell>{formatearFecha(sesion.fecha_apertura)}</TableCell>
                    <TableCell>{formatearFecha(sesion.fecha_cierre)}</TableCell>
                    <TableCell align="right">${fmt(Number(sesion.saldo_inicial || 0))}</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700 }}>${fmt(Number(sesion.total_ventas || 0))}</TableCell>
                    <TableCell align="right">
                      {sesion.saldo_final == null ? "—" : `$${fmt(Number(sesion.saldo_final))}`}
                    </TableCell>
                    <TableCell align="right">
                      {sesion.saldo_esperado == null ? "—" : `$${fmt(Number(sesion.saldo_esperado))}`}
                    </TableCell>
                    <TableCell
                      align="right"
                      sx={{
                        fontWeight: 700,
                        color: sesion.diferencia == null
                          ? "text.secondary"
                          : Number(sesion.diferencia) >= 0
                            ? "success.main"
                            : "error.main",
                      }}
                    >
                      {sesion.diferencia == null ? "—" : `$${fmt(Number(sesion.diferencia))}`}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>

        <Snackbar open={snack.open} autoHideDuration={4000} onClose={() => setSnack((current) => ({ ...current, open: false }))}>
          <Alert severity={snack.severity} variant="filled" sx={{ width: "100%" }}>{snack.message}</Alert>
        </Snackbar>
      </Box>
    );
  }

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
          <>
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(4, 1fr)" }, gap: 2, mt: 3 }}>
              <Box><Typography variant="caption" color="text.secondary">Apertura</Typography><Typography>{caja.fecha_apertura}</Typography></Box>
              <Box><Typography variant="caption" color="text.secondary">Saldo inicial</Typography><Typography>${fmt(Number(caja.saldo_inicial))}</Typography></Box>
              <Box><Typography variant="caption" color="text.secondary">Ventas de la sesion</Typography><Typography>${fmt(totalVentasSesion)}</Typography></Box>
              <Box><Typography variant="caption" color="text.secondary">Cantidad de ventas</Typography><Typography>{ventasSesion.length}</Typography></Box>
            </Box>
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(3, 1fr)", md: "repeat(6, 1fr)" }, gap: 1.5, mt: 2 }}>
              {Object.entries(caja.desglose_medios_pago || {}).map(([medio, monto]) => (
                <Paper key={medio} variant="outlined" sx={{ p: 1.5 }}>
                  <Typography variant="caption" color="text.secondary">{medio}</Typography>
                  <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>${fmt(Number(monto))}</Typography>
                </Paper>
              ))}
              <Paper variant="outlined" sx={{ p: 1.5 }}>
                <Typography variant="caption" color="text.secondary">Ingresos extra</Typography>
                <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>${fmt(Number(caja.total_ingresos_extra || 0))}</Typography>
              </Paper>
              <Paper variant="outlined" sx={{ p: 1.5 }}>
                <Typography variant="caption" color="text.secondary">Egresos</Typography>
                <Typography variant="subtitle1" sx={{ fontWeight: 700, color: "error.main" }}>${fmt(Number(caja.total_egresos || 0))}</Typography>
              </Paper>
              <Paper variant="outlined" sx={{ p: 1.5 }}>
                <Typography variant="caption" color="text.secondary">Efectivo esperado</Typography>
                <Typography variant="subtitle1" sx={{ fontWeight: 800, color: "primary.main" }}>${fmt(Number(caja.efectivo_esperado || 0))}</Typography>
              </Paper>
              <Paper variant="outlined" sx={{ p: 1.5 }}>
                <Typography variant="caption" color="text.secondary">Ganancia estimada</Typography>
                <Typography variant="subtitle1" sx={{ fontWeight: 700, color: "success.main" }}>${fmt(Number(caja.ganancia_estimada || 0))}</Typography>
              </Paper>
            </Box>
          </>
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
            disabled={loading || !cajaAbierta}
            onClick={() => setOpenDialog("movimiento")}
          >
            Registrar movimiento de caja
          </Button>
          <Button
            variant="text"
            startIcon={<DownloadIcon />}
            disabled={loading}
            onClick={() => void descargarBackup()}
          >
            Descargar Backup
          </Button>
          <Button
            variant="outlined"
            color="error"
            startIcon={<LockIcon />}
            disabled={loading || !cajaAbierta}
            onClick={() => {
              setResultadoArqueo(null);
              setSaldoFinal(String(caja?.efectivo_esperado ?? 0));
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
                <TableCell align="center">Acción</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {ventasSesion.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} align="center" sx={{ py: 4 }}>No hay ventas registradas en esta sesion.</TableCell>
                </TableRow>
              ) : ventasSesion.map((venta) => (
                <TableRow key={venta.id}>
                  <TableCell>#{venta.id}</TableCell>
                  <TableCell>
                    {venta.medio_pago}
                    {venta.estado === "ANULADA" && (
                      <Chip label="ANULADA" size="small" color="error" sx={{ ml: 1 }} />
                    )}
                  </TableCell>
                  <TableCell align="right">{venta.cantidad_items}</TableCell>
                  <TableCell
                    align="right"
                    sx={{
                      fontWeight: 700,
                      color: venta.estado === "ANULADA" ? "text.disabled" : "text.primary",
                      textDecoration: venta.estado === "ANULADA" ? "line-through" : "none",
                    }}
                  >
                    ${fmt(venta.estado === "ANULADA" ? 0 : Number(venta.total))}
                  </TableCell>
                  <TableCell align="center">
                    <Button
                      size="small"
                      color="error"
                      variant="outlined"
                      disabled={!cajaAbierta || venta.estado === "ANULADA"}
                      onClick={() => void anularVenta(venta.id)}
                    >
                      Anular
                    </Button>
                  </TableCell>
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

      <Dialog open={openDialog === "movimiento"} onClose={() => setOpenDialog(null)} fullWidth maxWidth="xs">
        <DialogTitle>Registrar movimiento de caja</DialogTitle>
        <DialogContent sx={{ pt: 1, display: "grid", gap: 2 }}>
          <TextField
            select
            label="Tipo"
            value={tipoMovimiento}
            onChange={(event) => setTipoMovimiento(event.target.value as "INGRESO" | "EGRESO")}
            sx={{ mt: 1 }}
          >
            <MenuItem value="INGRESO">Ingreso extra</MenuItem>
            <MenuItem value="EGRESO">Egreso / Retiro</MenuItem>
          </TextField>
          <TextField
            label="Monto"
            type="number"
            value={montoMovimiento}
            onChange={(event) => setMontoMovimiento(event.target.value)}
            inputProps={{ min: 0, step: 0.01 }}
          />
          <TextField
            label="Motivo"
            value={motivoMovimiento}
            onChange={(event) => setMotivoMovimiento(event.target.value)}
            placeholder="Ej: Pago a distribuidor"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDialog(null)}>Cancelar</Button>
          <Button variant="contained" onClick={() => void registrarMovimiento()}>
            Registrar
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={openDialog === "cerrar"} onClose={() => setOpenDialog(null)} fullWidth maxWidth="xs">
        <DialogTitle>Cierre de caja</DialogTitle>
        <DialogContent sx={{ pt: 1 }}>
          {caja && (
            <>
              <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1, mb: 1, mt: 1 }}>
                <Paper variant="outlined" sx={{ p: 1.5 }}>
                  <Typography variant="caption" color="text.secondary">Esperado</Typography>
                  <Typography sx={{ fontWeight: 700 }}>${fmt(Number(caja.efectivo_esperado || 0))}</Typography>
                </Paper>
                <Paper variant="outlined" sx={{ p: 1.5 }}>
                  <Typography variant="caption" color="text.secondary">Contado</Typography>
                  <Typography sx={{ fontWeight: 700 }}>${fmt(Number(saldoFinal || 0))}</Typography>
                </Paper>
              </Box>
              {(() => {
                const diferencia = Number(saldoFinal || 0) - Number(caja.efectivo_esperado || 0);
                return (
                  <Paper
                    variant="outlined"
                    sx={{
                      p: 1.5,
                      mb: 2,
                      borderColor: diferencia === 0 ? "success.main" : diferencia > 0 ? "success.main" : "error.main",
                    }}
                  >
                    <Typography variant="caption" color="text.secondary">Diferencia</Typography>
                    <Typography sx={{ fontWeight: 800, color: diferencia >= 0 ? "success.main" : "error.main" }}>
                      ${fmt(diferencia)} {diferencia === 0 ? "(Exacto)" : diferencia > 0 ? "(Sobrante)" : "(Faltante)"}
                    </Typography>
                  </Paper>
                );
              })()}
            </>
          )}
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
