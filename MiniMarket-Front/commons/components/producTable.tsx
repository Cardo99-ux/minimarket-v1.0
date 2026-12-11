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
import { useProductos } from "../hooks/useGetProductos";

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
  const { objList, loading, error } = useProductos();

  const [page, setPage] = useState(0);
  const rowsPerPage = 10;
  const [search, setSearch] = useState("");

  React.useEffect(() => {
    setPage(0);
  }, [search]);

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

  if (!objList || objList.length === 0)
    return (
      <Box sx={{ p: 4, textAlign: "center" }}>
        <Typography color="text.secondary">No hay productos registrados.</Typography>
      </Box>
    );

  const rows = objList.map((p) => ({
    id: p?.id,
    nombre: p?.nombre,
    producto: p?.tipo_producto,
    precio: p?.precio_venta,
    codigo_barra: p?.codigo_barra,
    stock: p?.stock,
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
            </TableRow>
          </TableHead>
          <TableBody>
            {paginatedRows.length === 0 ? (
              <TableRow>
                <StyledTableCell colSpan={5} align="center" sx={{ py: 4, color: "text.secondary" }}>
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
  );
};
