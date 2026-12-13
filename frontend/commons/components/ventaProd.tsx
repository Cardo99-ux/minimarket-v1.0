import React, { useMemo, useRef, useState } from "react";
import {
  Box,
  Paper,
  TextField,
  Button,
  InputAdornment,
  Table,
  TableContainer,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  IconButton,
  Typography,
  Snackbar,
  Alert,
  Divider,
  Card,
  CardContent,
  Autocomplete,
  MenuItem,
} from "@mui/material";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import QrCodeScannerIcon from "@mui/icons-material/QrCodeScanner";
import PointOfSaleIcon from "@mui/icons-material/PointOfSale";
import AddIcon from "@mui/icons-material/Add";
import SearchIcon from "@mui/icons-material/Search";
import { useProductos } from "../hooks/useGetProductos";
import { usePostVenta } from "../hooks/usePostVenta";
import { useBeforeUnload } from "../hooks/useBeforeUnload";
import { api } from "../../lib/api";

type ListaProductos = {
  id: number;
  nombre: string;
  codigo_barra: string;
  precio_venta: number;
  stock?: number;
  unidad_medida?: string;
};

type ItemVentaLocal = {
  id_producto: number;
  nombre: string;
  codigo_barra?: string;
  precio_unitario: number;
  cantidad: number;
};

type VentaProductoPayload = {
  saldo_inicial: number;
  total_venta: number;
  id_medio_pago: number;
  items: { id_producto: number; cantidad: number; precio_unitario: number }[];
};

type MedioPago = {
  id: number;
  nombre: string;
};

export const Index = () => {
  const { objList = [], refetch } = useProductos() as {
    objList: ListaProductos[];
    loading?: boolean;
    refetch: () => Promise<void>;
  };
  const { postVenta, loading: posting } = usePostVenta();
  const barcodeInputRef = useRef<HTMLInputElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [codeValue, setCodeValue] = useState("");
  const [selectedProduct, setSelectedProduct] = useState<ListaProductos | null>(null);
  const [items, setItems] = useState<ItemVentaLocal[]>([]);
  const [mediosPago, setMediosPago] = useState<MedioPago[]>([]);
  const [idMedioPago, setIdMedioPago] = useState<number | "">("");
  const [snack, setSnack] = useState<{ open: boolean; message: string; severity: "success" | "error" | "info" }>({
    open: false,
    message: "",
    severity: "info",
  });

  React.useEffect(() => {
    const cargarMediosPago = async () => {
      try {
        const data = await api.get("/api/ventas/medios-pago");
        const medios = Array.isArray(data) ? data : [];
        setMediosPago(medios);
        const efectivo = medios.find((medio: MedioPago) =>
          medio.nombre.toLowerCase().includes("efectivo")
        );
        setIdMedioPago(Number(efectivo?.id ?? medios[0]?.id ?? ""));
      } catch (err) {
        setSnack({
          open: true,
          message: err instanceof Error ? err.message : "No se pudieron cargar los medios de pago",
          severity: "error",
        });
      }
    };
    void cargarMediosPago();
  }, []);

  React.useEffect(() => {
    barcodeInputRef.current?.focus();
  }, []);

  useBeforeUnload(items.length > 0 || posting);

  const total = useMemo(() => items.reduce((s, it) => s + it.precio_unitario * it.cantidad, 0), [items]);
  const fmt = (n: number) => n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const fmtKg = (n: number) => n.toFixed(3).replace(/\.?0+$/, "");

  const obtenerStock = (idProducto: number) =>
    Math.max(0, Number(objList.find((producto) => producto.id === idProducto)?.stock ?? 0));

  const cantidadDisponible = (idProducto: number) => obtenerStock(idProducto);

  const controlarCantidad = (idProducto: number, cantidadSolicitada: number) => {
    const stock = cantidadDisponible(idProducto);
    const producto = objList.find((item) => item.id === idProducto);
    const esUnidad = producto?.unidad_medida?.trim().toLowerCase() === "unidad";
    if (!Number.isFinite(cantidadSolicitada) || (esUnidad && !Number.isInteger(cantidadSolicitada)) || cantidadSolicitada < 0.001) {
      return { cantidad: 1, excedida: false };
    }
    if (cantidadSolicitada > stock) {
      return { cantidad: stock, excedida: true };
    }
    return {
      cantidad: esUnidad ? cantidadSolicitada : Number(cantidadSolicitada.toFixed(3)),
      excedida: false,
    };
  };

  const handleAddByCode = (raw: string) => {
    const code = raw?.trim();
    if (!code) {
      setSnack({ open: true, message: "Ingresá un código de barras", severity: "info" });
      return;
    }

    const product = objList.find((p) => p.codigo_barra === code);
    if (!product) {
      setSnack({ open: true, message: "Producto no encontrado en el catálogo", severity: "error" });
      return;
    }

    const stock = obtenerStock(product.id);
    if (stock <= 0) {
      setSnack({
        open: true,
        message: `Stock insuficiente: ${product.nombre} no tiene unidades disponibles`,
        severity: "error",
      });
      return;
    }

    setItems((prev) => {
      const exists = prev.find((it) => it.id_producto === product!.id);
      if (exists) {
        if (exists.cantidad >= stock) {
          setSnack({
            open: true,
            message: `Stock insuficiente: solo existen ${stock} unidad(es) de ${product.nombre}`,
            severity: "error",
          });
          return prev;
        }
        return prev.map((it) => (it.id_producto === product!.id ? { ...it, cantidad: it.cantidad + 1 } : it));
      }
      const newItem: ItemVentaLocal = {
        id_producto: product.id,
        nombre: product.nombre,
        codigo_barra: product.codigo_barra,
        precio_unitario: product.precio_venta,
        cantidad: 1,
      };
      return [...prev, newItem];
    });

    setCodeValue("");
    barcodeInputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") handleAddByCode(codeValue);
  };

  const handleChangeQty = (id_producto: number, cantidad: number) => {
    const resultado = controlarCantidad(id_producto, cantidad);
    if (resultado.excedida) {
      const producto = objList.find((item) => item.id === id_producto);
      const stock = cantidadDisponible(id_producto);
      setSnack({
        open: true,
        message: `Stock insuficiente: solo existen ${stock} unidad(es) de ${producto?.nombre || "este producto"}`,
        severity: "error",
      });
    }
    setItems((prev) =>
      prev.map((it) => (it.id_producto === id_producto ? { ...it, cantidad: resultado.cantidad } : it))
    );
  };

  const handleRemove = (id_producto: number) => setItems((prev) => prev.filter((it) => it.id_producto !== id_producto));

  const agregarPorNombre = (product: ListaProductos | null) => {
    if (!product) return;
    const stock = obtenerStock(product.id);
    if (stock <= 0) {
      setSnack({
        open: true,
        message: `Stock insuficiente: ${product.nombre} no tiene unidades disponibles`,
        severity: "error",
      });
      return;
    }

    setItems((prev) => {
      const existe = prev.find((item) => item.id_producto === product.id);
      if (existe) {
        if (existe.cantidad >= stock) {
          setSnack({
            open: true,
            message: `Stock insuficiente: solo existen ${stock} unidad(es) de ${product.nombre}`,
            severity: "error",
          });
          return prev;
        }
        return prev.map((item) =>
          item.id_producto === product.id
            ? { ...item, cantidad: item.cantidad + 1 }
            : item
        );
      }

      return [
        ...prev,
        {
          id_producto: product.id,
          nombre: product.nombre,
          codigo_barra: product.codigo_barra,
          precio_unitario: product.precio_venta,
          cantidad: 1,
        },
      ];
    });

    setSelectedProduct(null);
    barcodeInputRef.current?.focus();
  };

  const handleCheckout = async () => {
    if (items.length === 0) {
      setSnack({ open: true, message: "No hay productos en la orden de venta", severity: "error" });
      return;
    }
    if (!idMedioPago) {
      setSnack({ open: true, message: "Seleccione un medio de pago", severity: "error" });
      return;
    }

    const payload: VentaProductoPayload = {
      saldo_inicial: 0,
      total_venta: Number(Number(total).toFixed(2)),
      id_medio_pago: Number(idMedioPago),
      items: items.map((it) => ({
        id_producto: it.id_producto,
        cantidad: it.cantidad,
        precio_unitario: it.precio_unitario,
      })),
    };

    try {
      await postVenta(payload);
      setSnack({ open: true, message: "Venta registrada con éxito", severity: "success" });
      setItems([]);
      await refetch();
      setCodeValue("");
      setSelectedProduct(null);
      barcodeInputRef.current?.focus();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err: any) {
      setSnack({ open: true, message: err?.message ?? "Error al registrar la venta", severity: "error" });
    }
  };

  React.useEffect(() => {
    const manejarAtajo = (event: KeyboardEvent) => {
      if (document.querySelector('[role="dialog"]')) return;

      if (event.key === "F2") {
        event.preventDefault();
        searchInputRef.current?.focus();
        return;
      }

      if (event.key === "F9" || (event.ctrlKey && event.key === "Enter")) {
        if (items.length > 0 && idMedioPago && !posting) {
          event.preventDefault();
          void handleCheckout();
        }
        return;
      }

      if (event.key === "Escape") {
        event.preventDefault();
        setCodeValue("");
        setSelectedProduct(null);
        barcodeInputRef.current?.focus();
      }
    };

    window.addEventListener("keydown", manejarAtajo);
    return () => window.removeEventListener("keydown", manejarAtajo);
  }, [handleCheckout, items, idMedioPago, mediosPago, posting]);

  return (
    <Box sx={{ width: "100%", mt: 1 }}>
      {/* Top Header Card */}
      <Paper elevation={0} sx={{ p: { xs: 2, sm: 3 }, mb: 3 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 2 }}>
          <PointOfSaleIcon sx={{ color: "primary.main", fontSize: 28 }} />
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            Punto de Venta
          </Typography>
        </Box>

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              sm: "minmax(0, 1fr) minmax(0, 1fr)",
              xl: "minmax(220px, 1fr) minmax(240px, 1.15fr) minmax(200px, 220px) minmax(210px, 230px)",
            },
            gap: 2,
            alignItems: "start",
          }}
        >
          <TextField
            autoFocus
            inputRef={barcodeInputRef}
            label="Escanear o Ingresar Código"
            placeholder="Ej. 77912345"
            value={codeValue}
            onChange={(e) => setCodeValue(e.target.value)}
            onKeyDown={handleKeyDown}
            fullWidth
            size="medium"
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <QrCodeScannerIcon sx={{ color: "text.secondary" }} />
                </InputAdornment>
              ),
              endAdornment: (
                <InputAdornment position="end">
                  <Button
                    onClick={() => handleAddByCode(codeValue)}
                    disabled={!codeValue}
                    variant="contained"
                    size="small"
                    startIcon={<AddIcon />}
                  >
                    Agregar
                  </Button>
                </InputAdornment>
              ),
            }}
          />

          <Autocomplete<ListaProductos>
            value={selectedProduct}
            options={objList}
            getOptionLabel={(product) => `${product.nombre} - ${product.codigo_barra}`}
            isOptionEqualToValue={(option, value) => option.id === value.id}
            onChange={(_event, product) => {
              setSelectedProduct(product);
              agregarPorNombre(product);
            }}
            noOptionsText="No se encontraron productos"
            renderInput={(params) => (
              <TextField
                {...params}
                inputRef={searchInputRef}
                label="Buscar producto por nombre (F2)"
                placeholder="Ej. Coca-Cola"
                size="medium"
                InputProps={{
                  ...params.InputProps,
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon sx={{ color: "text.secondary" }} />
                      {params.InputProps.startAdornment}
                    </InputAdornment>
                  ),
                }}
              />
            )}
            sx={{ minWidth: 0, width: "100%" }}
          />

          <Card variant="outlined" sx={{ minWidth: 0 }}>
            <CardContent sx={{ p: 1.5, "&:last-child": { pb: 1.5 } }}>
              <TextField
                select
                label="Medio de pago"
                value={idMedioPago}
                onChange={(event) => setIdMedioPago(Number(event.target.value))}
                size="medium"
                fullWidth
              >
                {mediosPago.map((medio) => (
                  <MenuItem key={medio.id} value={medio.id}>
                    {medio.nombre}
                  </MenuItem>
                ))}
              </TextField>
            </CardContent>
          </Card>

          <Button
            variant="contained"
            color="secondary"
            onClick={handleCheckout}
            startIcon={<CheckCircleIcon />}
            disabled={items.length === 0 || posting || !idMedioPago}
            sx={{
              minWidth: { sm: 220 },
              height: 56,
              fontSize: "1rem",
              fontWeight: 700,
              background: items.length > 0 ? "linear-gradient(135deg, #10b981 0%, #059669 100%)" : undefined,
              boxShadow: items.length > 0 ? "0 4px 14px rgba(16, 185, 129, 0.35)" : "none",
            }}
          >
            {posting ? "Procesando..." : `Cobrar (F9) • $${fmt(total)}`}
          </Button>
        </Box>
      </Paper>

      {/* Main Order Table Card */}
      <Paper elevation={0} sx={{ p: 0, overflow: "hidden" }}>
        <TableContainer sx={{ overflowX: "auto" }}>
          <Table size="medium" sx={{ minWidth: 640 }}>
          <TableHead>
            <TableRow>
              <TableCell sx={{ pl: 3 }}>Producto</TableCell>
              <TableCell>Código</TableCell>
              <TableCell align="right">Precio Unitario</TableCell>
              <TableCell align="center" sx={{ width: 140 }}>
                Cantidad
              </TableCell>
              <TableCell align="right">Subtotal</TableCell>
              <TableCell align="center" sx={{ width: 80, pr: 3 }}>
                Acción
              </TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} align="center" sx={{ py: 8 }}>
                  <Typography color="text.secondary" variant="body1">
                    No hay productos agregados a la venta actual.
                  </Typography>
                  <Typography color="text.secondary" variant="caption">
                    Escaneá un código de barras arriba para comenzar.
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              items.map((it) => (
                <TableRow key={it.id_producto}>
                  <TableCell sx={{ pl: 3, fontWeight: 600 }}>{it.nombre}</TableCell>
                  <TableCell sx={{ fontFamily: "monospace", color: "text.secondary" }}>{it.codigo_barra ?? "—"}</TableCell>
                  <TableCell align="right" sx={{ color: "text.secondary" }}>${fmt(it.precio_unitario)}</TableCell>

                  <TableCell align="center">
                    {(() => {
                      const stock = cantidadDisponible(it.id_producto);
                      const producto = objList.find((item) => item.id === it.id_producto);
                      const esUnidad = producto?.unidad_medida?.trim().toLowerCase() === "unidad";
                      return (
                        <TextField
                          type="number"
                          inputProps={{
                            min: esUnidad ? 1 : 0.001,
                            max: stock,
                            step: esUnidad ? 1 : 0.001,
                            style: { textAlign: "center", fontWeight: 600 },
                          }}
                          value={esUnidad ? it.cantidad : fmtKg(it.cantidad)}
                          onWheel={(event) => event.currentTarget.blur()}
                          onChange={(e) => handleChangeQty(it.id_producto, Number(e.target.value))}
                          onBlur={() => {
                            if (it.cantidad > stock) {
                              handleChangeQty(it.id_producto, stock);
                            }
                          }}
                          error={it.cantidad > stock}
                          helperText={
                            it.cantidad > stock
                              ? `Disponible: ${esUnidad ? stock : fmtKg(stock)}`
                              : `Stock: ${esUnidad ? stock : fmtKg(stock)}`
                          }
                          size="small"
                          sx={{ width: 110 }}
                        />
                      );
                    })()}
                  </TableCell>

                  <TableCell align="right" sx={{ fontWeight: 700, color: "primary.main" }}>
                    ${fmt(it.precio_unitario * it.cantidad)}
                  </TableCell>

                  <TableCell align="center" sx={{ pr: 3 }}>
                    <IconButton
                      size="small"
                      color="error"
                      onClick={() => handleRemove(it.id_producto)}
                      aria-label="Eliminar"
                      sx={{ bgcolor: "action.hover" }}
                    >
                      <DeleteOutlineIcon fontSize="small" />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
        </TableContainer>

        <Divider />

        {/* Total Summary Footer */}
        <Box
          sx={{
            p: 3,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            bgcolor: (theme) => (theme.palette.mode === "dark" ? "rgba(15, 23, 42, 0.4)" : "rgba(241, 245, 249, 0.5)"),
          }}
        >
          <Typography variant="body2" color="text.secondary">
            Items cargados: <strong>{items.reduce((acc, i) => acc + i.cantidad, 0)}</strong>
          </Typography>
          <Typography variant="h5" sx={{ fontWeight: 800, color: "primary.main" }}>
            Total: ${fmt(total)}
          </Typography>
        </Box>
      </Paper>

      <Snackbar
        open={snack.open}
        autoHideDuration={3500}
        onClose={() => setSnack((prev) => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      >
        <Alert
          onClose={() => setSnack((prev) => ({ ...prev, open: false }))}
          severity={snack.severity}
          variant="filled"
          sx={{ width: "100%", borderRadius: 2 }}
        >
          {snack.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};
