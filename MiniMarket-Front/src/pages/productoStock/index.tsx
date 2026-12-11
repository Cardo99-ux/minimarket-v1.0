import { Typography, Box } from "@mui/material";
import { Layout, ProductTable } from "../../../commons/components";

export default function ProdStock() {
  return (
    <Layout>
      <Box sx={{ mb: 2 }}>
        <Typography variant="h5" sx={{ fontWeight: 700, color: "text.primary" }}>
          Stock de Productos
        </Typography>
        <Typography variant="body2" sx={{ color: "text.secondary" }}>
          Consulta de disponibilidad, precios y códigos de productos
        </Typography>
      </Box>
      <ProductTable />
    </Layout>
  );
}
