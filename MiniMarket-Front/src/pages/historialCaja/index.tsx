import { Typography, Box } from "@mui/material";
import { Layout, HistorialResumen } from "../../../commons/components";

export default function HistCaja() {
  return (
    <Layout>
      <Box sx={{ mb: 2 }}>
        <Typography variant="h5" sx={{ fontWeight: 700, color: "text.primary" }}>
          Historial de Cajas
        </Typography>
        <Typography variant="body2" sx={{ color: "text.secondary" }}>
          Registro histórico de turnos, aperturas y cierres de caja
        </Typography>
      </Box>
      <HistorialResumen />
    </Layout>
  );
}
