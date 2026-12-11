import { Typography, Box } from "@mui/material";
import { Layout, HistorialResumen } from "../../../commons/components";

export default function HistCaja() {
  return (
    <Layout>
      <Box sx={{ mb: 2 }}>
        <Typography variant="h5" sx={{ fontWeight: 700, color: "text.primary" }}>
          Historial de cajas
        </Typography>
        <Typography variant="body2" sx={{ color: "text.secondary" }}>
          Control diario, semanal y anual de las sesiones de caja
        </Typography>
      </Box>
      <HistorialResumen modo="historial" />
    </Layout>
  );
}
