import { Typography, Box } from "@mui/material";
import { Layout, Ventas } from "../../commons/components";

export default function Home() {
  return (
    <Layout>
      <Box sx={{ mb: 2 }}>
        <Typography variant="h5" sx={{ fontWeight: 700, color: "text.primary" }}>
          Bienvenido a Minimarket Aron
        </Typography>
        <Typography variant="body2" sx={{ color: "text.secondary" }}>
          Gestión de ventas y punto de cobro rápido
        </Typography>
      </Box>
      <Ventas />
    </Layout>
  );
}
