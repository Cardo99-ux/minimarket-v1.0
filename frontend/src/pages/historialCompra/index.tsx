import { Typography, Box } from "@mui/material";
import { Layout, Distribuidora } from "../../../commons/components";

export default function HistComp() {
  return (
    <Layout>
      <Box sx={{ mb: 2 }}>
        <Typography variant="h5" sx={{ fontWeight: 700, color: "text.primary" }}>
          Lista distribuidores
        </Typography>
        <Typography variant="body2" sx={{ color: "text.secondary" }}>
          Alta, modificación y eliminación de distribuidores
        </Typography>
      </Box>
      <Distribuidora />
    </Layout>
  );
}
