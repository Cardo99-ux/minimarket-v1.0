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
import Menu from "@mui/material/Menu";
import Divider from "@mui/material/Divider";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import Tooltip from "@mui/material/Tooltip";
import EditIcon from "@mui/icons-material/Edit";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import AddIcon from "@mui/icons-material/Add";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import FormControlLabel from "@mui/material/FormControlLabel";
import Switch from "@mui/material/Switch";
import RemoveCircleOutlineIcon from "@mui/icons-material/RemoveCircleOutline";
import HistoryIcon from "@mui/icons-material/History";
import { useProductos } from "../hooks/useGetProductos";
import { useEntradaStock } from "../hooks/useEntradaStock";
import { useBeforeUnload } from "../hooks/useBeforeUnload";
import { api } from "../../lib/api";

type TipoProducto = { id: number; detalle: string };
type Distribuidor = { id: number; nombre: string };
type ProductoForm = {
  nombre: string;
  codigo_barra: string;
  unidad_medida: string;
  precio_venta: string;
  precio_costo: string;
  stock: string;
  id_tipo_producto: string;
  id_distribuidora: string;
};
type ProductoFila = {
  id: number;
  nombre: string;
  producto: string | undefined;
  precio: number;
  costo: number;
  codigo_barra: string;
  unidad_medida: string;
  stock: number;
  id_tipo_producto: number | null;
  id_distribuidora: number | null;
  activo: number;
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
  const [mostrarInactivos, setMostrarInactivos] = useState(false);
  const { objList, loading, error, refetch } = useProductos(mostrarInactivos);
  const { registrarEntrada, loading: addingStock } = useEntradaStock();

  const [page, setPage] = useState(0);
  const rowsPerPage = 10;
  const [search, setSearch] = useState("");
  const [stockDialog, setStockDialog] = useState<{ id: number; nombre: string; unidad_medida: string } | null>(null);
  const [cantidad, setCantidad] = useState("1");
  const [ajusteDialog, setAjusteDialog] = useState<{ id: number; nombre: string; unidad_medida: string } | null>(null);
  const [tipoAjuste, setTipoAjuste] = useState<"MERMA" | "AJUSTE_NEGATIVO">("MERMA");
  const [cantidadAjuste, setCantidadAjuste] = useState("1");
  const [motivoAjuste, setMotivoAjuste] = useState("");
  const [historialDialog, setHistorialDialog] = useState<{ id: number; nombre: string } | null>(null);
  const [movimientos, setMovimientos] = useState<Array<{
    id: number;
    tipo_movimiento: string;
    cantidad: number;
    motivo: string | null;
    fecha: string;
  }>>([]);
  const [tipos, setTipos] = useState<TipoProducto[]>([]);
  const [distribuidores, setDistribuidores] = useState<Distribuidor[]>([]);
  const [tipoDialog, setTipoDialog] = useState(false);
  const [nuevoTipo, setNuevoTipo] = useState("");
  const [savingTipo, setSavingTipo] = useState(false);
  const [productoDialog, setProductoDialog] = useState<{ id?: number } | null>(null);
  const [productoEliminar, setProductoEliminar] = useState<{ id: number; nombre: string } | null>(null);
  const [productoInactivo, setProductoInactivo] = useState<{
    id_producto: number;
    nombre: string;
    mensaje: string;
  } | null>(null);
  const [productoForm, setProductoForm] = useState<ProductoForm>({
    nombre: "",
    codigo_barra: "",
    unidad_medida: "Unidad",
    precio_venta: "0",
    precio_costo: "0",
    stock: "0",
    id_tipo_producto: "",
    id_distribuidora: "",
  });
  const [savingProduct, setSavingProduct] = useState(false);
  const [menuAnchorEl, setMenuAnchorEl] = useState<HTMLElement | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<ProductoFila | null>(null);
  const [masivoDialog, setMasivoDialog] = useState(false);
  const [masivoAlcance, setMasivoAlcance] = useState<"todos" | "categoria" | "distribuidor">("todos");
  const [masivoIdFiltro, setMasivoIdFiltro] = useState("");
  const [masivoPorcentaje, setMasivoPorcentaje] = useState("10");
  const [masivoAplicar, setMasivoAplicar] = useState<"venta" | "costo" | "ambos">("venta");
  const [masivoRedondeo, setMasivoRedondeo] = useState<"ninguno" | "decena" | "cincuenta" | "centena">("ninguno");
  const [masivoPreview, setMasivoPreview] = useState<{
    cantidad_afectados: number;
    productos: Array<{
      id: number;
      nombre: string;
      precio_venta_actual: number;
      precio_venta_nuevo: number;
      precio_costo_actual: number;
      precio_costo_nuevo: number;
    }>;
  } | null>(null);
  const [masivoLoading, setMasivoLoading] = useState(false);
  const [snack, setSnack] = useState<{ open: boolean; message: string; severity: "success" | "error" }>({
    open: false,
    message: "",
    severity: "success",
  });

  const hasUnsavedChanges =
    Boolean(productoDialog) ||
    Boolean(stockDialog) ||
    Boolean(ajusteDialog) ||
    tipoDialog ||
    masivoDialog ||
    savingProduct ||
    addingStock ||
    savingTipo ||
    masivoLoading;

  useBeforeUnload(hasUnsavedChanges);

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
      precio_costo: "0",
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
    costo: number;
    stock: number;
    id_tipo_producto: number | null;
    id_distribuidora: number | null;
  }) => {
    setProductoForm({
      nombre: row.nombre,
      codigo_barra: row.codigo_barra,
      unidad_medida: row.unidad_medida,
      precio_venta: String(row.precio),
      precio_costo: String(row.costo ?? 0),
      stock: String(row.stock),
      id_tipo_producto: row.id_tipo_producto ? String(row.id_tipo_producto) : "",
      id_distribuidora: row.id_distribuidora ? String(row.id_distribuidora) : "",
    });
    setProductoDialog({ id: row.id });
  };

  const abrirEntradaStock = (id: number, nombre: string, unidad_medida: string) => {
    setStockDialog({ id, nombre, unidad_medida });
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
    const esUnidad = stockDialog.unidad_medida.trim().toLowerCase() === "unidad";
    if (!Number.isFinite(cantidadIngresada) || cantidadIngresada <= 0 || (esUnidad && !Number.isInteger(cantidadIngresada))) {
      setSnack({
        open: true,
        message: esUnidad
          ? "La cantidad debe ser un numero entero mayor a cero"
          : "La cantidad debe ser un numero decimal mayor a cero",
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

  const abrirAjusteStock = (id: number, nombre: string, unidadMedida: string) => {
    setAjusteDialog({ id, nombre, unidad_medida: unidadMedida });
    setTipoAjuste("MERMA");
    setCantidadAjuste("1");
    setMotivoAjuste("");
  };

  const confirmarAjusteStock = async () => {
    if (!ajusteDialog) return;
    const cantidadIngresada = Number(cantidadAjuste);
    const esUnidad = ajusteDialog.unidad_medida.trim().toLowerCase() === "unidad";
    if (
      !Number.isFinite(cantidadIngresada) ||
      cantidadIngresada <= 0 ||
      (esUnidad && !Number.isInteger(cantidadIngresada))
    ) {
      setSnack({
        open: true,
        message: esUnidad
          ? "La cantidad debe ser un entero mayor que cero"
          : "La cantidad debe ser mayor que cero",
        severity: "error",
      });
      return;
    }
    if (!motivoAjuste.trim()) {
      setSnack({ open: true, message: "Ingrese el motivo del ajuste", severity: "error" });
      return;
    }
    try {
      await api.post("/api/productos/ajuste-stock", {
        id_producto: ajusteDialog.id,
        cantidad: esUnidad ? Number(cantidadIngresada) : Number(cantidadIngresada.toFixed(3)),
        tipo_movimiento: tipoAjuste,
        motivo: motivoAjuste.trim(),
      });
      setAjusteDialog(null);
      setSnack({ open: true, message: "Ajuste de stock registrado", severity: "success" });
      await refetch();
    } catch (err) {
      setSnack({
        open: true,
        message: err instanceof Error ? err.message : "No se pudo registrar el ajuste",
        severity: "error",
      });
    }
  };

  const abrirHistorialMovimientos = async (id: number, nombre: string) => {
    setHistorialDialog({ id, nombre });
    try {
      const data = await api.get(`/api/productos/movimientos/${id}`);
      setMovimientos(Array.isArray(data) ? data : []);
    } catch (err) {
      setMovimientos([]);
      setSnack({
        open: true,
        message: err instanceof Error ? err.message : "No se pudo cargar el historial",
        severity: "error",
      });
    }
  };

  const abrirMasivo = () => {
    setMasivoAlcance("todos");
    setMasivoIdFiltro("");
    setMasivoPorcentaje("10");
    setMasivoAplicar("venta");
    setMasivoRedondeo("ninguno");
    setMasivoPreview(null);
    setMasivoDialog(true);
  };

  const payloadMasivo = (preview: boolean) => ({
    porcentaje: Number(masivoPorcentaje),
    alcance: masivoAlcance,
    id_filtro: masivoAlcance === "todos" ? null : Number(masivoIdFiltro),
    aplicar_a: masivoAplicar,
    redondeo: masivoRedondeo,
    preview,
  });

  const validarMasivo = () => {
    const porcentaje = Number(masivoPorcentaje);
    if (
      !Number.isFinite(porcentaje) ||
      porcentaje === 0 ||
      porcentaje <= -100
    ) {
      setSnack({
        open: true,
        message: "El porcentaje debe ser distinto de 0 y mayor que -100",
        severity: "error",
      });
      return false;
    }
    if (
      masivoAlcance !== "todos" &&
      (!masivoIdFiltro || Number(masivoIdFiltro) <= 0)
    ) {
      setSnack({
        open: true,
        message: "Seleccione la categoría o distribuidor correspondiente",
        severity: "error",
      });
      return false;
    }
    return true;
  };

  const vistaPreviaMasiva = async () => {
    if (!validarMasivo()) return;
    setMasivoLoading(true);
    try {
      const data = await api.post(
        "/api/productos/actualizar-precios-masivo",
        payloadMasivo(true)
      ) as {
        cantidad_afectados: number;
        productos: Array<{
          id: number;
          nombre: string;
          precio_venta_actual: number;
          precio_venta_nuevo: number;
          precio_costo_actual: number;
          precio_costo_nuevo: number;
        }>;
      };
      setMasivoPreview(data);
    } catch (err) {
      setMasivoPreview(null);
      setSnack({
        open: true,
        message: err instanceof Error ? err.message : "No se pudo generar la vista previa",
        severity: "error",
      });
    } finally {
      setMasivoLoading(false);
    }
  };

  const aplicarMasivo = async () => {
    if (!validarMasivo()) return;
    setMasivoLoading(true);
    try {
      const data = await api.post(
        "/api/productos/actualizar-precios-masivo",
        payloadMasivo(false)
      ) as { actualizados: number };
      setMasivoDialog(false);
      setMasivoPreview(null);
      setSnack({
        open: true,
        message: `Se actualizaron ${data.actualizados} producto(s)`,
        severity: "success",
      });
      await refetch();
    } catch (err) {
      setSnack({
        open: true,
        message: err instanceof Error ? err.message : "No se pudieron aplicar los cambios",
        severity: "error",
      });
    } finally {
      setMasivoLoading(false);
    }
  };

  const guardarProducto = async () => {
    const precio = Number(productoForm.precio_venta);
    const costo = Number(productoForm.precio_costo);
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
    const esUnidad = productoForm.unidad_medida.trim().toLowerCase() === "unidad";
    if (
      !Number.isFinite(precio) ||
      !Number.isFinite(costo) ||
      precio < 0 ||
      costo < 0 ||
      !Number.isFinite(stock) ||
      stock < 0 ||
      (esUnidad && !Number.isInteger(stock))
    ) {
      setSnack({
        open: true,
        message: esUnidad
          ? "El precio, costo y stock deben tener valores validos; el stock debe ser entero"
          : "El precio, costo y stock deben tener valores validos",
        severity: "error",
      });
      return;
    }

    const payload = {
      nombre: productoForm.nombre.trim(),
      codigo_barra: productoForm.codigo_barra.trim(),
      unidad_medida: productoForm.unidad_medida.trim(),
      precio_venta: precio,
      precio_costo: costo,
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
    } catch (err: unknown) {
      const apiError = err as Error & { body?: { error?: string; id_producto?: number; nombre?: string; mensaje?: string } };
      if (apiError.body?.error === "producto_inactivo") {
        setProductoInactivo({
          id_producto: Number(apiError.body.id_producto),
          nombre: apiError.body.nombre || "",
          mensaje: apiError.body.mensaje || "¿Deseás reactivarlo?",
        });
        return;
      }
      setSnack({
        open: true,
        message: err instanceof Error ? err.message : "No se pudo guardar el producto",
        severity: "error",
      });
    } finally {
      setSavingProduct(false);
    }
  };

  const confirmarReactivacionProducto = async () => {
    if (!productoInactivo) return;
    const precio = Number(productoForm.precio_venta);
    const costo = Number(productoForm.precio_costo);
    const stock = Number(productoForm.stock);
    try {
      await api.put(`/api/productos/${productoInactivo.id_producto}/reactivar`, {
        nombre: productoForm.nombre.trim(),
        codigo_barra: productoForm.codigo_barra.trim(),
        unidad_medida: productoForm.unidad_medida.trim(),
        precio_venta: precio,
        precio_costo: costo,
        stock,
        id_tipo_producto: Number(productoForm.id_tipo_producto),
        id_distribuidora: Number(productoForm.id_distribuidora),
      });
      setProductoInactivo(null);
      setProductoDialog(null);
      setSnack({ open: true, message: "Producto reactivado", severity: "success" });
      await refetch();
    } catch (err) {
      setSnack({
        open: true,
        message: err instanceof Error ? err.message : "No se pudo reactivar el producto",
        severity: "error",
      });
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

  const reactivarProductoFila = async (id: number) => {
    try {
      await api.put(`/api/productos/${id}/reactivar`, {});
      setSnack({ open: true, message: "Producto reactivado", severity: "success" });
      await refetch();
    } catch (err) {
      setSnack({
        open: true,
        message: err instanceof Error ? err.message : "No se pudo reactivar el producto",
        severity: "error",
      });
    }
  };

  const abrirMenuAcciones = (
    event: React.MouseEvent<HTMLElement>,
    producto: ProductoFila
  ) => {
    setMenuAnchorEl(event.currentTarget);
    setSelectedProduct(producto);
  };

  const cerrarMenuAcciones = () => {
    setMenuAnchorEl(null);
    setSelectedProduct(null);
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
    costo: p?.precio_costo ?? 0,
    codigo_barra: p?.codigo_barra,
    unidad_medida: p?.unidad_medida,
    stock: p?.stock,
    id_tipo_producto: p?.id_tipo_producto ?? null,
    id_distribuidora: p?.id_distribuidora ?? null,
    activo: p?.activo ?? 1,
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
  const fmtKg = (n: number) => Number(n).toFixed(3).replace(/\.?0+$/, "");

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

        <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", alignItems: "center", width: { xs: "100%", sm: "auto" } }}>
          <FormControlLabel
            control={
              <Switch
                checked={mostrarInactivos}
                onChange={(event) => setMostrarInactivos(event.target.checked)}
                size="small"
              />
            }
            label="Mostrar inactivos"
            sx={{ mr: 1, whiteSpace: "nowrap" }}
          />
          <TextField
            placeholder="Buscar por producto o código..."
            variant="outlined"
            size="small"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            sx={{ width: { xs: "100%", sm: 260, lg: 320 } }}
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
            variant="outlined"
            onClick={abrirMasivo}
            sx={{ flexShrink: 0 }}
          >
            Aumento masivo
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

      <TableContainer sx={{ borderRadius: 2, overflowX: "auto", border: 1, borderColor: "divider" }}>
        <Table sx={{ minWidth: 650 }} aria-label="tabla de productos">
          <TableHead>
            <TableRow>
              <StyledTableCell>Stock</StyledTableCell>
              <StyledTableCell align="left">Nombre</StyledTableCell>
              <StyledTableCell align="left">Categoría / Tipo</StyledTableCell>
              <StyledTableCell align="right">Precio Venta</StyledTableCell>
              <StyledTableCell align="right">Precio Costo</StyledTableCell>
              <StyledTableCell align="right">Margen</StyledTableCell>
              <StyledTableCell align="right">Código de Barra</StyledTableCell>
              <StyledTableCell align="center" sx={{ width: 112, minWidth: 112, whiteSpace: "nowrap" }}>
                Acción
              </StyledTableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {paginatedRows.length === 0 ? (
              <TableRow>
                <StyledTableCell colSpan={8} align="center" sx={{ py: 4, color: "text.secondary" }}>
                  No se encontraron coincidencias para "{search}"
                </StyledTableCell>
              </TableRow>
            ) : (
              paginatedRows.map((row) => (
                <StyledTableRow key={row.id}>
                  <StyledTableCell component="th" scope="row" sx={{ opacity: row.activo === 0 ? 0.6 : 1 }}>
                    <Chip
                      label={
                        String(row.unidad_medida).trim().toLowerCase() === "kg"
                          ? fmtKg(Number(row.stock))
                          : Number(row.stock)
                      }
                      size="small"
                      color={Number(row.stock) <= 5 ? "error" : Number(row.stock) <= 15 ? "warning" : "success"}
                      variant="outlined"
                      sx={{ fontWeight: 600, minWidth: 40 }}
                    />
                  </StyledTableCell>
                  <StyledTableCell align="left" sx={{ fontWeight: 600, opacity: row.activo === 0 ? 0.6 : 1, whiteSpace: "normal" }}>
                    {row.nombre}
                  </StyledTableCell>
                  <StyledTableCell align="left" sx={{ color: "text.secondary", opacity: row.activo === 0 ? 0.6 : 1 }}>
                    {row.producto || "—"}
                  </StyledTableCell>
                  <StyledTableCell align="right" sx={{ fontWeight: 700, color: "primary.main", opacity: row.activo === 0 ? 0.6 : 1, whiteSpace: "nowrap" }}>
                    ${fmt(row.precio)}
                  </StyledTableCell>
                  <StyledTableCell align="right" sx={{ color: "text.secondary", opacity: row.activo === 0 ? 0.6 : 1, whiteSpace: "nowrap" }}>
                    ${fmt(row.costo)}
                  </StyledTableCell>
                  <StyledTableCell align="right" sx={{ opacity: row.activo === 0 ? 0.6 : 1, whiteSpace: "nowrap" }}>
                    {(() => {
                      const margenPesos = Number(row.precio) - Number(row.costo);
                      const margenPorcentaje = Number(row.costo) > 0
                        ? ((margenPesos / Number(row.costo)) * 100)
                        : 0;
                      return (
                        <Typography variant="body2" sx={{ fontWeight: 700, color: margenPesos >= 0 ? "success.main" : "error.main" }}>
                          ${fmt(margenPesos)} / {margenPorcentaje.toFixed(1)}%
                        </Typography>
                      );
                    })()}
                  </StyledTableCell>
                  <StyledTableCell align="right" sx={{ fontFamily: "monospace", color: "text.secondary", opacity: row.activo === 0 ? 0.6 : 1, whiteSpace: "nowrap" }}>
                    {row.codigo_barra || "—"}
                  </StyledTableCell>
                  <StyledTableCell
                    align="center"
                    sx={{ width: 112, minWidth: 112, whiteSpace: "nowrap", opacity: 1 }}
                  >
                    <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 0.25 }}>
                      {row.activo === 1 ? (
                        <>
                          <Tooltip title="Sumar stock">
                            <IconButton
                              size="small"
                              color="success"
                              onClick={() => abrirEntradaStock(row.id, row.nombre, row.unidad_medida)}
                            >
                              <AddCircleOutlineIcon />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Más acciones">
                            <IconButton
                              size="small"
                              onClick={(event) => abrirMenuAcciones(event, row)}
                              aria-label={`Más acciones para ${row.nombre}`}
                            >
                              <MoreVertIcon />
                            </IconButton>
                          </Tooltip>
                        </>
                      ) : (
                        <>
                          <Button
                            size="small"
                            variant="outlined"
                            color="success"
                            sx={{ minWidth: 72, px: 1 }}
                            onClick={() => void reactivarProductoFila(row.id)}
                          >
                            Reactivar
                          </Button>
                          <Tooltip title="Más acciones">
                            <IconButton
                              size="small"
                              onClick={(event) => abrirMenuAcciones(event, row)}
                              aria-label={`Más acciones para ${row.nombre}`}
                            >
                              <MoreVertIcon />
                            </IconButton>
                          </Tooltip>
                        </>
                      )}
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

      <Menu
        anchorEl={menuAnchorEl}
        open={Boolean(menuAnchorEl)}
        onClose={cerrarMenuAcciones}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
      >
        {selectedProduct?.activo === 1 ? (
          <>
            <MenuItem
              onClick={() => {
                const producto = selectedProduct;
                cerrarMenuAcciones();
                if (producto) abrirAjusteStock(producto.id, producto.nombre, producto.unidad_medida);
              }}
            >
              <ListItemIcon>
                <RemoveCircleOutlineIcon fontSize="small" />
              </ListItemIcon>
              <ListItemText>Registrar merma / ajuste</ListItemText>
            </MenuItem>
            <MenuItem
              onClick={() => {
                const producto = selectedProduct;
                cerrarMenuAcciones();
                if (producto) void abrirHistorialMovimientos(producto.id, producto.nombre);
              }}
            >
              <ListItemIcon>
                <HistoryIcon fontSize="small" />
              </ListItemIcon>
              <ListItemText>Ver historial de movimientos</ListItemText>
            </MenuItem>
            <MenuItem
              onClick={() => {
                const producto = selectedProduct;
                cerrarMenuAcciones();
                if (producto) abrirEditarProducto(producto);
              }}
            >
              <ListItemIcon>
                <EditIcon fontSize="small" />
              </ListItemIcon>
              <ListItemText>Editar producto</ListItemText>
            </MenuItem>
            <Divider />
            <MenuItem
              sx={{ color: "error.main" }}
              onClick={() => {
                const producto = selectedProduct;
                cerrarMenuAcciones();
                if (producto) setProductoEliminar({ id: producto.id, nombre: producto.nombre });
              }}
            >
              <ListItemIcon sx={{ color: "error.main" }}>
                <DeleteOutlineIcon fontSize="small" />
              </ListItemIcon>
              <ListItemText>Dar de baja</ListItemText>
            </MenuItem>
          </>
        ) : (
          <MenuItem
            onClick={() => {
              const producto = selectedProduct;
              cerrarMenuAcciones();
              if (producto) void abrirHistorialMovimientos(producto.id, producto.nombre);
            }}
          >
            <ListItemIcon>
              <HistoryIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText>Ver historial de movimientos</ListItemText>
          </MenuItem>
        )}
      </Menu>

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

        <Dialog
          open={masivoDialog}
          onClose={() => !masivoLoading && setMasivoDialog(false)}
          fullWidth
          maxWidth="lg"
        >
          <DialogTitle>Aumento masivo de precios</DialogTitle>
          <DialogContent sx={{ pt: 1 }}>
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2, mt: 1 }}>
              <TextField
                select
                label="Alcance"
                value={masivoAlcance}
                onChange={(event) => {
                  setMasivoAlcance(event.target.value as "todos" | "categoria" | "distribuidor");
                  setMasivoIdFiltro("");
                  setMasivoPreview(null);
                }}
                fullWidth
              >
                <MenuItem value="todos">Todos los productos</MenuItem>
                <MenuItem value="categoria">Por categoría</MenuItem>
                <MenuItem value="distribuidor">Por distribuidor</MenuItem>
              </TextField>
              {masivoAlcance === "categoria" && (
                <TextField
                  select
                  label="Categoría"
                  value={masivoIdFiltro}
                  onChange={(event) => {
                    setMasivoIdFiltro(event.target.value);
                    setMasivoPreview(null);
                  }}
                  fullWidth
                >
                  {tipos.map((tipo) => (
                    <MenuItem key={tipo.id} value={tipo.id}>{tipo.detalle}</MenuItem>
                  ))}
                </TextField>
              )}
              {masivoAlcance === "distribuidor" && (
                <TextField
                  select
                  label="Distribuidor"
                  value={masivoIdFiltro}
                  onChange={(event) => {
                    setMasivoIdFiltro(event.target.value);
                    setMasivoPreview(null);
                  }}
                  fullWidth
                >
                  {distribuidores.map((distribuidor) => (
                    <MenuItem key={distribuidor.id} value={distribuidor.id}>{distribuidor.nombre}</MenuItem>
                  ))}
                </TextField>
              )}
              <TextField
                label="Porcentaje"
                type="number"
                value={masivoPorcentaje}
                onChange={(event) => {
                  setMasivoPorcentaje(event.target.value);
                  setMasivoPreview(null);
                }}
                inputProps={{ step: 0.1 }}
                fullWidth
                helperText="Positivo para aumento, negativo para rebaja"
              />
              <TextField
                select
                label="Precios a actualizar"
                value={masivoAplicar}
                onChange={(event) => {
                  setMasivoAplicar(event.target.value as "venta" | "costo" | "ambos");
                  setMasivoPreview(null);
                }}
                fullWidth
              >
                <MenuItem value="venta">Solo precio de venta</MenuItem>
                <MenuItem value="costo">Solo precio de costo</MenuItem>
                <MenuItem value="ambos">Ambos precios</MenuItem>
              </TextField>
              <TextField
                select
                label="Redondeo"
                value={masivoRedondeo}
                onChange={(event) => {
                  setMasivoRedondeo(event.target.value as "ninguno" | "decena" | "cincuenta" | "centena");
                  setMasivoPreview(null);
                }}
                fullWidth
              >
                <MenuItem value="ninguno">Exacto (2 decimales)</MenuItem>
                <MenuItem value="decena">Múltiplo de $10</MenuItem>
                <MenuItem value="cincuenta">Múltiplo de $50</MenuItem>
                <MenuItem value="centena">Múltiplo de $100</MenuItem>
              </TextField>
            </Box>

            {masivoPreview && (
              <Box sx={{ mt: 3 }}>
                <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 700 }}>
                  Vista previa: {masivoPreview.cantidad_afectados} producto(s)
                </Typography>
                <TableContainer sx={{ maxHeight: 360, border: 1, borderColor: "divider", borderRadius: 1 }}>
                  <Table size="small" stickyHeader>
                    <TableHead>
                      <TableRow>
                        <TableCell>Producto</TableCell>
                        <TableCell align="right">Venta actual</TableCell>
                        <TableCell align="right">Venta nueva</TableCell>
                        <TableCell align="right">Costo actual</TableCell>
                        <TableCell align="right">Costo nuevo</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {masivoPreview.productos.map((producto) => (
                        <TableRow key={producto.id}>
                          <TableCell>{producto.nombre}</TableCell>
                          <TableCell align="right">${fmt(producto.precio_venta_actual)}</TableCell>
                          <TableCell align="right" sx={{ fontWeight: 700, color: "primary.main" }}>${fmt(producto.precio_venta_nuevo)}</TableCell>
                          <TableCell align="right">${fmt(producto.precio_costo_actual)}</TableCell>
                          <TableCell align="right" sx={{ fontWeight: 700 }}>${fmt(producto.precio_costo_nuevo)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Box>
            )}
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button onClick={() => setMasivoDialog(false)} disabled={masivoLoading}>Cancelar</Button>
            <Button variant="outlined" onClick={() => void vistaPreviaMasiva()} disabled={masivoLoading}>
              {masivoLoading ? "Procesando..." : "Vista previa"}
            </Button>
            <Button
              variant="contained"
              onClick={() => void aplicarMasivo()}
              disabled={masivoLoading || !masivoPreview}
            >
              Aplicar cambios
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
              label="Precio de costo"
              type="number"
              value={productoForm.precio_costo}
              onChange={(event) => setProductoForm((current) => ({ ...current, precio_costo: event.target.value }))}
              inputProps={{ min: 0, step: 0.01 }}
              fullWidth
            />
            <TextField
              label="Stock"
              type="number"
              value={productoForm.stock}
              onChange={(event) => setProductoForm((current) => ({ ...current, stock: event.target.value }))}
              inputProps={{
                min: 0,
                step: productoForm.unidad_medida.trim().toLowerCase() === "kg" ? 0.001 : 1,
              }}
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
            {(() => {
              const venta = Number(productoForm.precio_venta);
              const costo = Number(productoForm.precio_costo);
              const margenPesos = Number.isFinite(venta) && Number.isFinite(costo) ? venta - costo : 0;
              const margenPorcentaje = Number.isFinite(costo) && costo > 0
                ? (margenPesos / costo) * 100
                : 0;
              return (
                <Box sx={{ display: "flex", alignItems: "center", px: 1 }}>
                  <Typography variant="body2" color={margenPesos >= 0 ? "success.main" : "error.main"} sx={{ fontWeight: 700 }}>
                    Margen estimado: ${fmt(margenPesos)} / {margenPorcentaje.toFixed(1)}%
                  </Typography>
                </Box>
              );
            })()}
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

      <Dialog open={Boolean(productoInactivo)} onClose={() => setProductoInactivo(null)} fullWidth maxWidth="xs">
        <DialogTitle>Producto dado de baja</DialogTitle>
        <DialogContent>
          <Typography>
            {productoInactivo?.mensaje} {productoInactivo?.nombre ? `(${productoInactivo.nombre})` : ""}
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setProductoInactivo(null)}>Cancelar</Button>
          <Button variant="contained" color="success" onClick={() => void confirmarReactivacionProducto()}>
            Reactivar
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
            inputProps={{
              min: 0,
              step: stockDialog?.unidad_medida.trim().toLowerCase() === "kg" ? 0.001 : 1,
            }}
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

      <Dialog open={Boolean(ajusteDialog)} onClose={() => setAjusteDialog(null)} fullWidth maxWidth="xs">
        <DialogTitle>Registrar merma / ajuste</DialogTitle>
        <DialogContent sx={{ pt: 1, display: "grid", gap: 2 }}>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            {ajusteDialog?.nombre}
          </Typography>
          <TextField
            select
            label="Tipo de ajuste"
            value={tipoAjuste}
            onChange={(event) => setTipoAjuste(event.target.value as "MERMA" | "AJUSTE_NEGATIVO")}
          >
            <MenuItem value="MERMA">Merma</MenuItem>
            <MenuItem value="AJUSTE_NEGATIVO">Ajuste negativo</MenuItem>
          </TextField>
          <TextField
            label="Cantidad"
            type="number"
            value={cantidadAjuste}
            onChange={(event) => setCantidadAjuste(event.target.value)}
            inputProps={{
              min: 0,
              step: ajusteDialog?.unidad_medida.trim().toLowerCase() === "kg" ? 0.001 : 1,
            }}
          />
          <TextField
            label="Motivo"
            value={motivoAjuste}
            onChange={(event) => setMotivoAjuste(event.target.value)}
            placeholder="Ej: Vencido, Roto, Consumo interno"
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setAjusteDialog(null)}>Cancelar</Button>
          <Button variant="contained" color="warning" onClick={() => void confirmarAjusteStock()}>
            Registrar ajuste
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(historialDialog)} onClose={() => setHistorialDialog(null)} fullWidth maxWidth="md">
        <DialogTitle>Historial de movimientos - {historialDialog?.nombre}</DialogTitle>
        <DialogContent sx={{ pt: 1 }}>
          <TableContainer sx={{ mt: 1 }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Fecha</TableCell>
                  <TableCell>Tipo</TableCell>
                  <TableCell align="right">Cantidad</TableCell>
                  <TableCell>Motivo</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {movimientos.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} align="center" sx={{ py: 3 }}>
                      No hay movimientos registrados.
                    </TableCell>
                  </TableRow>
                ) : movimientos.map((movimiento) => (
                  <TableRow key={movimiento.id}>
                    <TableCell>{movimiento.fecha}</TableCell>
                    <TableCell>{movimiento.tipo_movimiento}</TableCell>
                    <TableCell align="right">{Number(movimiento.cantidad).toFixed(3).replace(/\.?0+$/, "")}</TableCell>
                    <TableCell>{movimiento.motivo || "—"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setHistorialDialog(null)}>Cerrar</Button>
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
