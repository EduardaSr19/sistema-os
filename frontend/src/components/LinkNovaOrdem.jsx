import { Link } from "react-router-dom";
import { Plus } from "lucide-react";

// Atalho para abrir uma OS, usado no topo das telas e nos estados vazios.
export function LinkNovaOrdem() {
  return (
    <Link to="/ordens/nova" className="btn-primary">
      <Plus className="h-4 w-4" aria-hidden="true" />
      Nova ordem
    </Link>
  );
}
