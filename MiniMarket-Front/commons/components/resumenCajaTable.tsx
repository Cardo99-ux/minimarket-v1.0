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
import AccountBalanceWalletIcon from "@mui/icons-material/AccountBalanceWallet";
import { CajasHist } from "../mocks";
import { CajaHistorial } from "../types/completeList";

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
  const caja = CajasHist;
  const [page, setPage] = useState(0);
  const rowsPerPage = 10;
  const [search, setSearch] = useState("");

  React.useEffect(() => {
    setPage(0);
  }, [search]);

  const rows = caja.map((p: CajaHistorial, idx: number) => ({
    id: idx,
    fecha_apertura: p.fecha_apertura || "",
    fecha_cierre: p.fecha_cierre || "",
    saldo_inicial: p.saldo_inicial || 0,
    saldo_final: p.saldo_final || 0,
    estado: String(p.estado || ""),
  }));

  const filteredRows = rows.filter(
    (row) =>
      row.fecha_apertura?.toLowerCase().includes(search.toLowerCase()) ||
      row.fecha_cierre?.toLowerCase().includes(search.toLowerCase()) ||
      row.estado?.toLowerCase().includes(search.toLowerCase())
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
          <AccountBalanceWalletIcon sx={{ color: "primary.main" }} />
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            Historial de Cajas
          </Typography>
        </Box>

        <TextField
          placeholder="Buscar por fecha o estado..."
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
        <Table sx={{ minWidth: 650 }} aria-label="tabla de resumen de caja">
          <TableHead>
            <TableRow>
              <StyledTableCell>Estado</StyledTableCell>
              <StyledTableCell align="right">Fecha Apertura</StyledTableCell>
              <StyledTableCell align="right">Fecha Cierre</StyledTableCell>
              <StyledTableCell align="right">Saldo Inicial</StyledTableCell>
              <StyledTableCell align="right">Saldo Final</StyledTableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {paginatedRows.length === 0 ? (
              <TableRow>
                <StyledTableCell colSpan={5} align="center" sx={{ py: 4, color: "text.secondary" }}>
                  No se encontraron registros de caja.
                </StyledTableCell>
              </TableRow>
            ) : (
              paginatedRows.map((row) => (
                <StyledTableRow key={row.id}>
                  <StyledTableCell component="th" scope="row">
                    <Chip
                      label={row.estado || "Cerrada"}
                      size="small"
                      color={row.estado.toLowerCase().includes("abierta") ? "success" : "default"}
                      sx={{ fontWeight: 600 }}
                    />
                  </StyledTableCell>
                  <StyledTableCell align="right" sx={{ color: "text.secondary" }}>
                    {row.fecha_apertura}
                  </StyledTableCell>
                  <StyledTableCell align="right" sx={{ color: "text.secondary" }}>
                    {row.fecha_cierre || "—"}
                  </StyledTableCell>
                  <StyledTableCell align="right" sx={{ fontWeight: 600 }}>
                    ${fmt(row.saldo_inicial)}
                  </StyledTableCell>
                  <StyledTableCell align="right" sx={{ fontWeight: 700, color: "primary.main" }}>
                    ${fmt(row.saldo_final)}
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
