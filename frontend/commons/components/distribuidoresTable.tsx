import React, { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  InputAdornment,
  Paper,
  Snackbar,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import { styled } from "@mui/material/styles";
import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import LocalShippingIcon from "@mui/icons-material/LocalShipping";
import SearchIcon from "@mui/icons-material/Search";
import { api } from "../../lib/api";
import { useBeforeUnload } from "../hooks/useBeforeUnload";

type Distribuidor = {
  id: number;
  nombre: string;
  cuit: string;
  direccion: string;
  email: string;
  telefono: string;
};

type DistribuidorForm = {
  nombre: string;
  cuit: string;
  direccion: string;
  email: string;
  telefono: string;
};

const emptyForm: DistribuidorForm = {
  nombre: "",
  cuit: "",
  direccion: "",
  email: "",
  telefono: "",
};

const StyledTableCell = styled(TableCell)(({ theme }) => ({
  "&.MuiTableCell-head": {
    backgroundColor: theme.palette.mode === "dark" ? "#151e2e" : "#f1f5f9",
    color: theme.palette.text.secondary,
    fontWeight: 600,
    fontSize: "0.75rem",
    textTransform: "uppercase",
  },
}));

export const Index = () => {
  const [distribuidores, setDistribuidores] = useState<Distribuidor[]>([]);
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<DistribuidorForm>(emptyForm);
  const [dialogId, setDialogId] = useState<number | null>(null);
  const [deleteDialog, setDeleteDialog] = useState<Distribuidor | null>(null);
  const [distribuidorInactivo, setDistribuidorInactivo] = useState<{
    id_distribuidor: number;
    nombre: string;
  } | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [snack, setSnack] = useState({ open: false, message: "", severity: "success" as "success" | "error" });
  const rowsPerPage = 10;

  useBeforeUnload(dialogOpen || saving);

  const cargarDistribuidores = async () => {
    setLoading(true);
    try {
      const data = await api.get("/api/productos/distribuidores");
      setDistribuidores(Array.isArray(data) ? data : []);
    } catch (err) {
      setSnack({
        open: true,
        message: err instanceof Error ? err.message : "No se pudieron cargar los distribuidores",
        severity: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void cargarDistribuidores();
  }, []);

  useEffect(() => setPage(0), [search]);

  const abrirAgregar = () => {
    setDialogId(null);
    setForm(emptyForm);
    setDialogOpen(true);
  };

  const abrirModificar = (distribuidor: Distribuidor) => {
    setDialogId(distribuidor.id);
    setForm({
      nombre: distribuidor.nombre || "",
      cuit: distribuidor.cuit || "",
      direccion: distribuidor.direccion || "",
      email: distribuidor.email || "",
      telefono: distribuidor.telefono || "",
    });
    setDialogOpen(true);
  };

  const guardar = async () => {
    if (!form.nombre.trim()) {
      setSnack({ open: true, message: "Ingrese el nombre del distribuidor", severity: "error" });
      return;
    }

    setSaving(true);
    try {
      if (dialogId === null) {
        await api.post("/api/productos/distribuidores", form);
      } else {
        await api.put(`/api/productos/distribuidores/${dialogId}`, form);
      }
      setDialogOpen(false);
      setSnack({
        open: true,
        message: dialogId === null ? "Distribuidor agregado" : "Distribuidor modificado",
        severity: "success",
      });
      await cargarDistribuidores();
    } catch (err: unknown) {
      const apiError = err as Error & { body?: { error?: string; id_distribuidor?: number; nombre?: string } };
      if (apiError.body?.error === "distribuidor_inactivo") {
        setDistribuidorInactivo({
          id_distribuidor: Number(apiError.body.id_distribuidor),
          nombre: apiError.body.nombre || "",
        });
        return;
      }
      setSnack({
        open: true,
        message: err instanceof Error ? err.message : "No se pudo guardar el distribuidor",
        severity: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  const eliminar = async () => {
    if (!deleteDialog) return;
    setSaving(true);
    try {
      await api.del(`/api/productos/distribuidores/${deleteDialog.id}`);
      setDeleteDialog(null);
      setSnack({ open: true, message: "Distribuidor eliminado", severity: "success" });
      await cargarDistribuidores();
    } catch (err) {
      setSnack({
        open: true,
        message: err instanceof Error ? err.message : "No se pudo eliminar el distribuidor",
        severity: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  const confirmarReactivacion = async () => {
    if (!distribuidorInactivo) return;
    try {
      await api.put(
        `/api/productos/distribuidores/${distribuidorInactivo.id_distribuidor}/reactivar`,
        form,
      );
      setDistribuidorInactivo(null);
      setDialogOpen(false);
      setSnack({ open: true, message: "Distribuidor reactivado", severity: "success" });
      await cargarDistribuidores();
    } catch (err) {
      setSnack({
        open: true,
        message: err instanceof Error ? err.message : "No se pudo reactivar el distribuidor",
        severity: "error",
      });
    }
  };

  const filteredRows = distribuidores.filter((row) => {
    const texto = search.toLowerCase();
    return (
      row.nombre?.toLowerCase().includes(texto) ||
      row.cuit?.toLowerCase().includes(texto) ||
      row.email?.toLowerCase().includes(texto)
    );
  });
  const paginatedRows = filteredRows.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);

  return (
    <>
      <Paper elevation={0} sx={{ width: "100%", mt: 2, p: { xs: 2, sm: 3 }, boxSizing: "border-box" }}>
        <Box sx={{ display: "flex", flexDirection: { xs: "column", sm: "row" }, justifyContent: "space-between", alignItems: { xs: "stretch", sm: "center" }, gap: 2, mb: 3 }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <LocalShippingIcon sx={{ color: "primary.main" }} />
            <Typography variant="h6" sx={{ fontWeight: 700 }}>Lista distribuidores</Typography>
          </Box>
          <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", alignItems: "center", width: { xs: "100%", sm: "auto" } }}>
            <TextField
              placeholder="Buscar..."
              size="small"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              sx={{ width: { xs: "100%", sm: 260, lg: 320 } }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon fontSize="small" />
                  </InputAdornment>
                ),
              }}
            />
            <Button variant="contained" startIcon={<AddIcon />} onClick={abrirAgregar} sx={{ flexShrink: 0 }}>
              Agregar
            </Button>
          </Box>
        </Box>

        <TableContainer sx={{ borderRadius: 2, overflowX: "auto", border: 1, borderColor: "divider" }}>
          <Table sx={{ minWidth: 650 }}>
            <TableHead>
              <TableRow>
                <StyledTableCell>Nombre</StyledTableCell>
                <StyledTableCell>CUIT</StyledTableCell>
                <StyledTableCell>Dirección</StyledTableCell>
                <StyledTableCell>Email</StyledTableCell>
                <StyledTableCell>Teléfono</StyledTableCell>
                <StyledTableCell align="center">Acciones</StyledTableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={6} align="center" sx={{ py: 4 }}>Cargando distribuidores...</TableCell></TableRow>
              ) : paginatedRows.length === 0 ? (
                <TableRow><TableCell colSpan={6} align="center" sx={{ py: 4 }}>No se encontraron distribuidores.</TableCell></TableRow>
              ) : paginatedRows.map((row) => (
                <TableRow key={row.id} hover>
                  <TableCell sx={{ fontWeight: 600 }}>{row.nombre}</TableCell>
                  <TableCell sx={{ fontFamily: "monospace" }}>{row.cuit || "—"}</TableCell>
                  <TableCell>{row.direccion || "—"}</TableCell>
                  <TableCell>{row.email || "—"}</TableCell>
                  <TableCell>{row.telefono || "—"}</TableCell>
                  <TableCell align="center">
                    <IconButton size="small" color="primary" title="Modificar" onClick={() => abrirModificar(row)}>
                      <EditIcon />
                    </IconButton>
                    <IconButton size="small" color="error" title="Eliminar" onClick={() => setDeleteDialog(row)}>
                      <DeleteOutlineIcon />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>

        <TablePagination
          component="div"
          count={filteredRows.length}
          rowsPerPage={rowsPerPage}
          page={page}
          onPageChange={(_, newPage) => setPage(newPage)}
          rowsPerPageOptions={[10]}
          labelDisplayedRows={({ from, to, count }) => `${from}–${to} de ${count}`}
        />
      </Paper>

      <Dialog open={dialogOpen} onClose={() => !saving && setDialogOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>{dialogId === null ? "Agregar distribuidor" : "Modificar distribuidor"}</DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2, mt: 1 }}>
            <TextField label="Nombre" value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} fullWidth sx={{ gridColumn: { sm: "1 / -1" } }} />
            <TextField label="CUIT" value={form.cuit} onChange={(e) => setForm({ ...form, cuit: e.target.value })} fullWidth />
            <TextField label="Teléfono" value={form.telefono} onChange={(e) => setForm({ ...form, telefono: e.target.value })} fullWidth />
            <TextField label="Dirección" value={form.direccion} onChange={(e) => setForm({ ...form, direccion: e.target.value })} fullWidth sx={{ gridColumn: { sm: "1 / -1" } }} />
            <TextField label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} fullWidth sx={{ gridColumn: { sm: "1 / -1" } }} />
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setDialogOpen(false)} disabled={saving}>Cancelar</Button>
          <Button variant="contained" onClick={() => void guardar()} disabled={saving}>
            {saving ? "Guardando..." : "Guardar"}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(deleteDialog)} onClose={() => !saving && setDeleteDialog(null)} fullWidth maxWidth="xs">
        <DialogTitle>Eliminar distribuidor</DialogTitle>
        <DialogContent>
          <Typography>¿Desea eliminar a <strong>{deleteDialog?.nombre}</strong>?</Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setDeleteDialog(null)} disabled={saving}>Cancelar</Button>
          <Button color="error" variant="contained" onClick={() => void eliminar()} disabled={saving}>
            {saving ? "Eliminando..." : "Eliminar"}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(distribuidorInactivo)} onClose={() => setDistribuidorInactivo(null)} fullWidth maxWidth="xs">
        <DialogTitle>Distribuidor dado de baja</DialogTitle>
        <DialogContent>
          <Typography>
            Ya existe un distribuidor inactivo con ese nombre
            {distribuidorInactivo?.nombre ? ` (${distribuidorInactivo.nombre})` : ""}.
            ¿Deseás reactivarlo?
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setDistribuidorInactivo(null)}>Cancelar</Button>
          <Button variant="contained" color="success" onClick={() => void confirmarReactivacion()}>
            Reactivar
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar open={snack.open} autoHideDuration={4000} onClose={() => setSnack((current) => ({ ...current, open: false }))}>
        <Alert severity={snack.severity} variant="filled" sx={{ width: "100%" }}>{snack.message}</Alert>
      </Snackbar>
    </>
  );
};
