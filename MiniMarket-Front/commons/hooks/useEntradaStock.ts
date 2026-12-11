import { useCallback, useState } from "react";
import { api } from "../../lib/api";

export const useEntradaStock = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const registrarEntrada = useCallback(async (idProducto: number, cantidad: number) => {
    setLoading(true);
    setError(null);

    try {
      return await api.post("/api/productos/entrada-stock", {
        id_producto: idProducto,
        cantidad,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Error desconocido";
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return { registrarEntrada, loading, error };
};
