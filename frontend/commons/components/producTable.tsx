import React, { useState } from "react";
import { styled } from "@mui/material/styles";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell, { tableCellClasses } from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Paper from "@mui/material/Paper";
import TablePagination from "@mui/material/TablePagination";
import TextField from "@mui/material/TextField";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import InputAdornment from "@mui/material/InputAdornment";
import Chip from "@mui/material/Chip";
import SearchIcon from "@mui/icons-material/Search";
import Inventory2Icon from "@mui/icons-material/Inventory2";
import AddCircleOutlineIcon from "@mui/icons-material/AddCircleOutline";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Snackbar from "@mui/material/Snackbar";
import Alert from "@mui/material/Alert";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import EditIcon from "@mui/icons-material/Edit";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import AddIcon from "@mui/icons-material/Add";
import { useProductos } from "../hooks/useGetProductos";
import { useEntradaStock } from "../hooks/useEntradaStock";
import { api } from "../../lib/api";

type TipoProducto = { id: number; detalle: string };
type Distribuidor = { id: number; nombre: string };
type ProductoForm = {
  nombre: string;
  codigo_barra: string;
  unidad_medida: string;
  precio_venta: string;
  stock: string;
  id_tipo_producto: string;
  id_distribuidora: string;
};

const StyledTableCell = styled(TableCell)(({ theme }) => ({
  [`&.${tableCellClasses.head}`]: {
    backgroundColor: theme.palette.mode === "dark" ? "#151e2e" : "#f1f5f9",
    color: theme.palette.text.secondary,
    fontWeight: 600,
    fontSize: "0.75rem",
    textTransform: "uppercase",
    letterSpacing: "0.05em",
    borderBottom: `1px solid ${theme.palette.divider}`,
  },
  [`&.${tableCellClasses.body}`]: {
    fontSize: "0.875rem",
    borderColor: theme.palette.divider,
  },
}));

const StyledTableRow = styled(TableRow)(({ theme }) => ({
  transition: "background-color 0.15s ease",
  "&:hover": {
    backgroundColor: `${theme.palette.action.hover} !important`,
  },
  "&:last-child td, &:last-child th": {
    border: 0,
  },
}));

export const Index = () => {
  const { objList, loading, error, refetch } = useProductos();
  const { registrarEntrada, loading: addingStock } = useEntradaStock();

  const [page, setPage] = useState(0);
  const rowsPerPage = 10;
  const [search, setSearch] = useState("");
  const [stockDialog, setStockDialog] = useState<{ id: number; nombre: string } | null>(null);
  const [cantidad, setCantidad] = useState("1");
  const [tipos, setTipos] = useState<TipoProducto[]>([]);
  const [distribuidores, setDistribuidores] = useState<Distribuidor[]>([]);
  const [tipoDialog, setTipoDialog] = useState(false);
  const [nuevoTipo, setNuevoTipo] = useState("");
  const [savingTipo, setSavingTipo] = useState(false);
  const [productoDialog, setProductoDialog] = useState<{ id?: number } | null>(null);
  const [productoEliminar, setProductoEliminar] = useState<{ id: number; nombre: string } | null>(null);
  const [productoForm, setProductoForm] = useState<ProductoForm>({
    nombre: "",
    codigo_barra: "",
    unidad_medida: "Unidad",
    precio_venta: "0",
    stock: "0",
    id_tipo_producto: "",
    id_distribuidora: "",
  });
  const [savingProduct, setSavingProduct] = useState(false);
  const [snack, setSnack] = useState<{ open: boolean; message: string; severity: "success" | "error" }>({
    open: false,
    message: "",
    severity: "success",
  });

  React.useEffect(() => {
    setPage(0);
  }, [search]);

  React.useEffect(() => {
    const cargarCatalogos = async () => {
      try {
        const [tiposData, distribuidoresData] = await Promise.all([
          api.get("/api/productos/tipos"),
          api.get("/api/productos/distribuidores"),
        ]);
        setTipos(Array.isArray(tiposData) ? tiposData : []);
        setDistribuidores(Array.isArray(distribuidoresData) ? distribuidoresData : []);
      } catch (err) {
        setSnack({
          open: true,
          message: err instanceof Error ? err.message : "No se pudieron cargar los tipos y distribuidores",
          severity: "error",
        });
      }
    };
    void cargarCatalogos();
  }, []);

  const abrirNuevoProducto = () => {
    setProductoForm({
      nombre: "",
      codigo_barra: "",
      unidad_medida: "Unidad",
      precio_venta: "0",
      stock: "0",
      id_tipo_producto: tipos[0] ? String(tipos[0].id) : "",
      id_distribuidora: distribuidores[0] ? String(distribuidores[0].id) : "",
    });
    setProductoDialog({});
  };

  const abrirEditarProducto = (row: {
    id: number;
    nombre: string;
    codigo_barra: string;
    unidad_medida: string;
    precio: number;
    stock: number;
    id_tipo_producto: number | null;
    id_distribuidora: number | null;
  }) => {
    setProductoForm({
      nombre: row.nombre,
      codigo_barra: row.codigo_barra,
      unidad_medida: row.unidad_medida,
      precio_venta: String(row.precio),
      stock: String(row.stock),
      id_tipo_producto: row.id_tipo_producto ? String(row.id_tipo_producto) : "",
      id_distribuidora: row.id_distribuidora ? String(row.id_distribuidora) : "",
    });
    setProductoDialog({ id: row.id });
  };

  const abrirEntradaStock = (id: number, nombre: string) => {
    setStockDialog({ id, nombre });
    setCantidad("1");
  };

  const cerrarEntradaStock = () => {
    if (!addingStock) setStockDialog(null);
  };

  const guardarTipo = async () => {
    const detalle = nuevoTipo.trim();
    if (!detalle) {
      setSnack({ open: true, message: "Ingrese el nombre de la categoria", severity: "error" });
      return;
    }

    setSavingTipo(true);
    try {
      const tipoCreado = await api.post("/api/productos/tipos", { detalle });
      setTipos((actuales) =>
        [...actuales, tipoCreado].sort((a, b) => a.detalle.localeCompare(b.detalle))
      );
      setNuevoTipo("");
      setTipoDialog(false);
      setSnack({ open: true, message: "Categoria agregada", severity: "success" });
    } catch (err) {
      setSnack({
        open: true,
        message: err instanceof Error ? err.message : "No se pudo agregar la categoria",
        severity: "error",
      });
    } finally {
      setSavingTipo(false);
    }
  };

  const confirmarEntradaStock = async () => {
    if (!stockDialog) return;

    const cantidadIngresada = Number(cantidad);
    if (!Number.isInteger(cantidadIngresada) || cantidadIngresada <= 0) {
      setSnack({
        open: true,
        message: "La cantidad debe ser un numero entero mayor a cero",
        severity: "error",
      });
      return;
    }

    try {
      await registrarEntrada(stockDialog.id, cantidadIngresada);
      setSnack({
        open: true,
        message: `Se agregaron ${cantidadIngresada} unidad(es) al stock`,
        severity: "success",
      });
      setStockDialog(null);
      await refetch();
    } catch (err) {
      setSnack({
        open: true,
        message: err instanceof Error ? err.message : "No se pudo agregar el stock",
        severity: "error",
      });
    }
  };

  const guardarProducto = async () => {
    const precio = Number(productoForm.precio_venta);
    const stock = Number(productoForm.stock);
    const idTipo = Number(productoForm.id_tipo_producto);
    const idDistribuidor = Number(productoForm.id_distribuidora);

    if (
      !productoForm.nombre.trim() ||
      !productoForm.codigo_barra.trim() ||
      !productoForm.unidad_medida.trim() ||
      !idTipo ||
      !idDistribuidor
    ) {
      setSnack({ open: true, message: "Complete todos los datos del producto", severity: "error" });
      return;
    }
    if (!Number.isFinite(precio) || precio < 0 || !Number.isInteger(stock) || stock < 0) {
      setSnack({ open: true, message: "El precio y el stock deben tener valores validos", severity: "error" });
      return;
    }

    const payload = {
      nombre: productoForm.nombre.trim(),
      codigo_barra: productoForm.codigo_barra.trim(),
      unidad_medida: productoForm.unidad_medida.trim(),
      precio_venta: precio,
      stock,
      id_tipo_producto: idTipo,
      id_distribuidora: idDistribuidor,
    };

    setSavingProduct(true);
    try {
      if (productoDialog?.id) {
        await api.put(`/api/productos/${productoDialog.id}`, payload);
        setSnack({ open: true, message: "Producto actualizado", severity: "success" });
      } else {
        await api.post("/api/productos/", payload);
        setSnack({ open: true, message: "Producto agregado", severity: "success" });
      }
      setProductoDialog(null);
      await refetch();
    } catch (err) {
      setSnack({
        open: true,
        message: err instanceof Error ? err.message : "No se pudo guardar el producto",
        severity: "error",
      });
    } finally {
      setSavingProduct(false);
    }
  };

  const eliminarProducto = async () => {
    if (!productoEliminar) return;
    setSavingProduct(true);
    try {
      await api.del(`/api/productos/${productoEliminar.id}`);
      setSnack({ open: true, message: "Producto eliminado", severity: "success" });
      setProductoEliminar(null);
      await refetch();
    } catch (err) {
      setSnack({
        open: true,
        message: err instanceof Error ? err.message : "No se pudo eliminar el producto",
        severity: "error",
      });
    } finally {
      setSavingProduct(false);
    }
  };

  if (loading)
    return (
      <Box sx={{ p: 4, textAlign: "center" }}>
        <Typography color="text.secondary">Cargando catálogo de productos...</Typography>
      </Box>
    );

  if (error)
    return (
      <Box sx={{ p: 4, textAlign: "center", color: "error.main" }}>
        <Typography variant="body1">Error al cargar productos: {error}</Typography>
      </Box>
    );

  const rows = (objList || []).map((p) => ({
    id: p?.id,
    nombre: p?.nombre,
    producto: p?.tipo_producto,
    precio: p?.precio_venta,
    codigo_barra: p?.codigo_barra,
    unidad_medida: p?.unidad_medida,
    stock: p?.stock,
    id_tipo_producto: p?.id_tipo_producto ?? null,
    id_distribuidora: p?.id_distribuidora ?? null,
  }));

  const filteredRows = rows.filter(
    (row) =>
      row.nombre?.toLowerCase().includes(search.toLowerCase()) ||
      row.producto?.toLowerCase().includes(search.toLowerCase()) ||
      row.codigo_barra?.toLowerCase().includes(search.toLowerCase())
  );

  const paginatedRows = filteredRows.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage
  );

  const handleChangePage = (event: unknown, newPage: number) => {
    setPage(newPage);
  };

  const fmt = (n: number) =>
    typeof n === "number"
      ? n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      : n;

  return (
    <>
      <Paper
      elevation={0}
      sx={{
        width: "100%",
        mt: 2,
        p: { xs: 2, sm: 3 },
        boxSizing: "border-box",
      }}
    >
      <Box
        sx={{
          display: "flex",
          flexDirection: { xs: "column", sm: "row" },
          justifyContent: "space-between",
          alignItems: { xs: "stretch", sm: "center" },
          gap: 2,
          mb: 3,
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <Inventory2Icon sx={{ color: "primary.main" }} />
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            Inventario de Productos
          </Typography>
        </Box>

        <Box sx={{ display: "flex", gap: 1, width: { xs: "100%", sm: "auto" } }}>
          <TextField
            placeholder="Buscar por producto o código..."
            variant="outlined"
            size="small"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            sx={{ width: { xs: "100%", sm: 320 } }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" sx={{ color: "text.secondary" }} />
                </InputAdornment>
              ),
            }}
          />
          <Button
            variant="outlined"
            startIcon={<AddIcon />}
            onClick={() => {
              setNuevoTipo("");
              setTipoDialog(true);
            }}
            sx={{ flexShrink: 0 }}
          >
            Categoria
          </Button>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={abrirNuevoProducto}
            sx={{ flexShrink: 0 }}
          >
            Nuevo
          </Button>
        </Box>
      </Box>

      <TableContainer sx={{ borderRadius: 2, overflow: "hidden", border: 1, borderColor: "divider" }}>
        <Table sx={{ minWidth: 650 }} aria-label="tabla de productos">
          <TableHead>
            <TableRow>
              <StyledTableCell>Stock</StyledTableCell>
              <StyledTableCell align="left">Nombre</StyledTableCell>
              <StyledTableCell align="left">Categoría / Tipo</StyledTableCell>
              <StyledTableCell align="right">Precio Venta</StyledTableCell>
              <StyledTableCell align="right">Código de Barra</StyledTableCell>
              <StyledTableCell align="center">Acción</StyledTableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {paginatedRows.length === 0 ? (
              <TableRow>
                <StyledTableCell colSpan={6} align="center" sx={{ py: 4, color: "text.secondary" }}>
                  No se encontraron coincidencias para "{search}"
                </StyledTableCell>
              </TableRow>
            ) : (
              paginatedRows.map((row) => (
                <StyledTableRow key={row.id}>
                  <StyledTableCell component="th" scope="row">
                    <Chip
                      label={row.stock}
                      size="small"
                      color={Number(row.stock) <= 5 ? "error" : Number(row.stock) <= 15 ? "warning" : "success"}
                      variant="outlined"
                      sx={{ fontWeight: 600, minWidth: 40 }}
                    />
                  </StyledTableCell>
                  <StyledTableCell align="left" sx={{ fontWeight: 600 }}>
                    {row.nombre}
                  </StyledTableCell>
                  <StyledTableCell align="left" sx={{ color: "text.secondary" }}>
                    {row.producto || "—"}
                  </StyledTableCell>
                  <StyledTableCell align="right" sx={{ fontWeight: 700, color: "primary.main" }}>
                    ${fmt(row.precio)}
                  </StyledTableCell>
                  <StyledTableCell align="right" sx={{ fontFamily: "monospace", color: "text.secondary" }}>
                    {row.codigo_barra || "—"}
                  </StyledTableCell>
                  <StyledTableCell align="center">
                    <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 0.5 }}>
                      <IconButton
                        size="small"
                        color="success"
                        title="Agregar stock"
                        onClick={() => abrirEntradaStock(row.id, row.nombre)}
                      >
                        <AddCircleOutlineIcon />
                      </IconButton>
                      <IconButton
                        size="small"
                        color="primary"
                        title="Editar producto"
                        onClick={() => abrirEditarProducto(row)}
                      >
                        <EditIcon />
                      </IconButton>
                      <IconButton
                        size="small"
                        color="error"
                        title="Eliminar producto"
                        onClick={() => setProductoEliminar({ id: row.id, nombre: row.nombre })}
                      >
                        <DeleteOutlineIcon />
                      </IconButton>
                    </Box>
                  </StyledTableCell>
                </StyledTableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <TablePagination
        component="div"
        count={filteredRows.length}
        rowsPerPage={10}
        page={page}
        onPageChange={handleChangePage}
        rowsPerPageOptions={[10]}
        labelDisplayedRows={({ from, to, count }) => `${from}–${to} de ${count}`}
        sx={{ borderTop: 1, borderColor: "divider", mt: 1 }}
      />
      </Paper>

      <Dialog open={tipoDialog} onClose={() => !savingTipo && setTipoDialog(false)} fullWidth maxWidth="xs">
        <DialogTitle sx={{ pb: 1 }}>Nueva categoria / tipo de producto</DialogTitle>
        <DialogContent sx={{ px: 3, pt: 2, pb: 1 }}>
          <Box sx={{ mt: 2 }}>
            <TextField
              autoFocus
              label="Nombre de la categoria"
              value={nuevoTipo}
              onChange={(event) => setNuevoTipo(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") void guardarTipo();
              }}
              placeholder="Ej: Golosinas"
              fullWidth
            />
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setTipoDialog(false)} disabled={savingTipo}>
            Cancelar
          </Button>
          <Button variant="contained" onClick={() => void guardarTipo()} disabled={savingTipo}>
            {savingTipo ? "Guardando..." : "Agregar"}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(productoDialog)} onClose={() => !savingProduct && setProductoDialog(null)} fullWidth maxWidth="sm">
        <DialogTitle>{productoDialog?.id ? "Editar producto" : "Agregar producto"}</DialogTitle>
        <DialogContent sx={{ pt: 1 }}>
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2, mt: 1 }}>
            <TextField
              label="Nombre"
              value={productoForm.nombre}
              onChange={(event) => setProductoForm((current) => ({ ...current, nombre: event.target.value }))}
              fullWidth
            />
            <TextField
              label="Código de barras"
              value={productoForm.codigo_barra}
              onChange={(event) => setProductoForm((current) => ({ ...current, codigo_barra: event.target.value }))}
              fullWidth
            />
            <TextField
              label="Unidad de medida"
              value={productoForm.unidad_medida}
              onChange={(event) => setProductoForm((current) => ({ ...current, unidad_medida: event.target.value }))}
              placeholder="Unidad, Kg, Litro..."
              fullWidth
            />
            <TextField
              label="Precio de venta"
              type="number"
              value={productoForm.precio_venta}
              onChange={(event) => setProductoForm((current) => ({ ...current, precio_venta: event.target.value }))}
              inputProps={{ min: 0, step: 0.01 }}
              fullWidth
            />
            <TextField
              label="Stock"
              type="number"
              value={productoForm.stock}
              onChange={(event) => setProductoForm((current) => ({ ...current, stock: event.target.value }))}
              inputProps={{ min: 0, step: 1 }}
              fullWidth
            />
            <TextField
              select
              label="Tipo"
              value={productoForm.id_tipo_producto}
              onChange={(event) => setProductoForm((current) => ({ ...current, id_tipo_producto: event.target.value }))}
              fullWidth
            >
              {tipos.map((tipo) => (
                <MenuItem key={tipo.id} value={tipo.id}>{tipo.detalle}</MenuItem>
              ))}
            </TextField>
            <TextField
              select
              label="Distribuidor"
              value={productoForm.id_distribuidora}
              onChange={(event) => setProductoForm((current) => ({ ...current, id_distribuidora: event.target.value }))}
              fullWidth
              sx={{ gridColumn: { sm: "1 / -1" } }}
            >
              {distribuidores.map((distribuidor) => (
                <MenuItem key={distribuidor.id} value={distribuidor.id}>{distribuidor.nombre}</MenuItem>
              ))}
            </TextField>
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setProductoDialog(null)} disabled={savingProduct}>Cancelar</Button>
          <Button variant="contained" onClick={() => void guardarProducto()} disabled={savingProduct}>
            {savingProduct ? "Guardando..." : "Guardar"}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(productoEliminar)} onClose={() => !savingProduct && setProductoEliminar(null)} fullWidth maxWidth="xs">
        <DialogTitle>Eliminar producto</DialogTitle>
        <DialogContent>
          <Typography>¿Desea eliminar <strong>{productoEliminar?.nombre}</strong>?</Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setProductoEliminar(null)} disabled={savingProduct}>Cancelar</Button>
          <Button color="error" variant="contained" onClick={() => void eliminarProducto()} disabled={savingProduct}>
            {savingProduct ? "Eliminando..." : "Eliminar"}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(stockDialog)} onClose={cerrarEntradaStock} fullWidth maxWidth="xs">
        <DialogTitle>Agregar stock</DialogTitle>
        <DialogContent sx={{ pt: 1 }}>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            {stockDialog?.nombre}
          </Typography>
          <TextField
            autoFocus
            label="Cantidad a ingresar"
            type="number"
            value={cantidad}
            onChange={(event) => setCantidad(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") void confirmarEntradaStock();
            }}
            inputProps={{ min: 1, step: 1 }}
            fullWidth
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={cerrarEntradaStock} disabled={addingStock}>
            Cancelar
          </Button>
          <Button
            variant="contained"
            onClick={() => void confirmarEntradaStock()}
            disabled={addingStock}
            startIcon={<AddCircleOutlineIcon />}
          >
            {addingStock ? "Agregando..." : "Agregar"}
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={snack.open}
        autoHideDuration={4000}
        onClose={() => setSnack((current) => ({ ...current, open: false }))}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert
          onClose={() => setSnack((current) => ({ ...current, open: false }))}
          severity={snack.severity}
          variant="filled"
          sx={{ width: "100%" }}
        >
          {snack.message}
        </Alert>
      </Snackbar>
    </>
  );
};
