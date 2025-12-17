import React from "react";
import { useQuery } from "@tanstack/react-query";
import { apiGet } from "../api/client";
import { Link } from "react-router-dom";

type Professor = { id: string; name: string };

export default function ProfessorSearch() {
  const [q, setQ] = React.useState("");
  const { data, isLoading, error } = useQuery({
    queryKey: ["prof-search", q],
    queryFn: () => apiGet<Professor[]>(`/api/professors?q=${encodeURIComponent(q)}`),
    enabled: true
  });

  return (
    <div>
      <h1 style={{ margin: "0 0 8px 0" }}>Búsqueda de profesor</h1>
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Buscar por nómina o nombre"
        style={{ padding: 8, width: "min(520px, 100%)" }}
      />
      {isLoading && <p>Cargando...</p>}
      {error && <p style={{ color: "crimson" }}>Error: {(error as Error).message}</p>}

      {data && (
        <ul>
          {data.map(p => (
            <li key={p.id}>
              <Link to={`/profesores/${p.id}`}>{p.name}</Link> <span style={{ color: "#666" }}>({p.id})</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
