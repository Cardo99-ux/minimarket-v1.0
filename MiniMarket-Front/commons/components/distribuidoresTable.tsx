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
import SearchIcon from "@mui/icons-material/Search";
import LocalShippingIcon from "@mui/icons-material/LocalShipping";
import { Distribuidores } from "../mocks";
import { Distribuidor } from "../types/completeList";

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
  const Dist = Distribuidores;
  const [page, setPage] = useState(0);
  const rowsPerPage = 10;
  const [search, setSearch] = useState("");

  React.useEffect(() => {
    setPage(0);
  }, [search]);

  const rows = Dist.map((p: Distribuidor, idx: number) => ({
    id: idx,
    nombre: p.nombre || "",
    cuit: p.cuit || "",
    direccion: p.direccion || "",
    email: p.email || "",
    telefono: p.telefono || 0,
  }));

  const filteredRows = rows.filter(
    (row) =>
      row.nombre?.toLowerCase().includes(search.toLowerCase()) ||
      row.cuit?.toLowerCase().includes(search.toLowerCase())
  );

  const paginatedRows = filteredRows.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage
  );

  const handleChangePage = (event: unknown, newPage: number) => {
    setPage(newPage);
  };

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
          <LocalShippingIcon sx={{ color: "primary.main" }} />
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            Distribuidores
          </Typography>
        </Box>

        <TextField
          placeholder="Buscar distribuidor o CUIT..."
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
        <Table sx={{ minWidth: 650 }} aria-label="tabla de distribuidores">
          <TableHead>
            <TableRow>
              <StyledTableCell>Nombre</StyledTableCell>
              <StyledTableCell align="right">CUIT</StyledTableCell>
              <StyledTableCell align="right">Dirección</StyledTableCell>
              <StyledTableCell align="right">Email</StyledTableCell>
              <StyledTableCell align="right">Teléfono</StyledTableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {paginatedRows.length === 0 ? (
              <TableRow>
                <StyledTableCell colSpan={5} align="center" sx={{ py: 4, color: "text.secondary" }}>
                  No se encontraron distribuidores.
                </StyledTableCell>
              </TableRow>
            ) : (
              paginatedRows.map((row) => (
                <StyledTableRow key={row.id}>
                  <StyledTableCell component="th" scope="row" sx={{ fontWeight: 600 }}>
                    {row.nombre}
                  </StyledTableCell>
                  <StyledTableCell align="right" sx={{ fontFamily: "monospace", color: "text.secondary" }}>
                    {row.cuit}
                  </StyledTableCell>
                  <StyledTableCell align="right" sx={{ color: "text.secondary" }}>
                    {row.direccion}
                  </StyledTableCell>
                  <StyledTableCell align="right" sx={{ color: "text.secondary" }}>
                    {row.email}
                  </StyledTableCell>
                  <StyledTableCell align="right" sx={{ color: "text.secondary" }}>
                    {row.telefono}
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
