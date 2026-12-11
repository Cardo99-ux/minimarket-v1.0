import { Typography, Box } from "@mui/material";
import { Layout, HistorialResumen } from "../../../commons/components";

export default function Caja() {
  return (
    <Layout>
      <Box sx={{ mb: 2 }}>
        <Typography variant="h5" sx={{ fontWeight: 700, color: "text.primary" }}>
          Control de Caja
        </Typography>
        <Typography variant="body2" sx={{ color: "text.secondary" }}>
          Apertura, cierre y estado actual de la caja
        </Typography>
      </Box>
      <HistorialResumen modo="caja" />
    </Layout>
  );
}
