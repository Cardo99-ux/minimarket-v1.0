import React, { useMemo, useRef, useState } from "react";
import {
  Box,
  Paper,
  TextField,
  Button,
  InputAdornment,
  Table,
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
} from "@mui/material";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import QrCodeScannerIcon from "@mui/icons-material/QrCodeScanner";
import PointOfSaleIcon from "@mui/icons-material/PointOfSale";
import AddIcon from "@mui/icons-material/Add";
import SearchIcon from "@mui/icons-material/Search";
import { useProductos } from "../hooks/useGetProductos";
import { usePostVenta } from "../hooks/usePostVenta";

type ListaProductos = {
  id: number;
  nombre: string;
  codigo_barra: string;
  precio_venta: number;
  stock?: number;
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

export const Index = () => {
  const { objList = [] } = useProductos() as { objList: ListaProductos[]; loading?: boolean };
  const { postVenta, loading: posting } = usePostVenta();
  const barcodeInputRef = useRef<HTMLInputElement>(null);

  const [codeValue, setCodeValue] = useState("");
  const [selectedProduct, setSelectedProduct] = useState<ListaProductos | null>(null);
  const [items, setItems] = useState<ItemVentaLocal[]>([]);
  const [snack, setSnack] = useState<{ open: boolean; message: string; severity: "success" | "error" | "info" }>({
    open: false,
    message: "",
    severity: "info",
  });

  const total = useMemo(() => items.reduce((s, it) => s + it.precio_unitario * it.cantidad, 0), [items]);
  const fmt = (n: number) => n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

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

    setItems((prev) => {
      const exists = prev.find((it) => it.id_producto === product!.id);
      if (exists) return prev.map((it) => (it.id_producto === product!.id ? { ...it, cantidad: it.cantidad + 1 } : it));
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
    if (cantidad < 1) return;
    setItems((prev) => prev.map((it) => (it.id_producto === id_producto ? { ...it, cantidad } : it)));
  };

  const handleRemove = (id_producto: number) => setItems((prev) => prev.filter((it) => it.id_producto !== id_producto));

  const agregarPorNombre = (product: ListaProductos | null) => {
    if (!product) return;

    setItems((prev) => {
      const existe = prev.find((item) => item.id_producto === product.id);
      if (existe) {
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

    const payload: VentaProductoPayload = {
      saldo_inicial: 0,
      total_venta: Number(Number(total).toFixed(2)),
      id_medio_pago: 1,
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
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err: any) {
      setSnack({ open: true, message: err?.message ?? "Error al registrar la venta", severity: "error" });
    }
  };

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

        <Box sx={{ display: "flex", flexDirection: { xs: "column", sm: "row" }, gap: 2 }}>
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
                label="Buscar producto por nombre"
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
            sx={{ minWidth: { sm: 280 }, flex: { sm: 1 } }}
          />

          <Button
            variant="contained"
            color="secondary"
            onClick={handleCheckout}
            startIcon={<CheckCircleIcon />}
            disabled={items.length === 0 || posting}
            sx={{
              minWidth: { sm: 220 },
              height: 56,
              fontSize: "1rem",
              fontWeight: 700,
              background: items.length > 0 ? "linear-gradient(135deg, #10b981 0%, #059669 100%)" : undefined,
              boxShadow: items.length > 0 ? "0 4px 14px rgba(16, 185, 129, 0.35)" : "none",
            }}
          >
            {posting ? "Procesando..." : `Cobrar • $${fmt(total)}`}
          </Button>
        </Box>
      </Paper>

      {/* Main Order Table Card */}
      <Paper elevation={0} sx={{ p: 0, overflow: "hidden" }}>
        <Table size="medium">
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
                    <TextField
                      type="number"
                      inputProps={{ min: 1, style: { textAlign: "center", fontWeight: 600 } }}
                      value={it.cantidad}
                      onChange={(e) => {
                        const q = Math.max(1, Number(e.target.value || 0));
                        handleChangeQty(it.id_producto, q);
                      }}
                      size="small"
                      sx={{ width: 85 }}
                    />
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
