import React from "react";
import { useQuery } from "@tanstack/react-query";
import { apiGet } from "../api/client";
import { Link } from "react-router-dom";

type Warning = {
  type: string;
  severity: "error" | "warning" | "info";
  message: string;
  entity?: any;
};

export default function Dashboard() {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["warnings"],
    queryFn: () => apiGet<Warning[]>("/api/warnings?limit=80")
  });

  const counts = React.useMemo(() => {
    const c: Record<string, number> = {};
    (data ?? []).forEach(w => { c[w.type] = (c[w.type] ?? 0) + 1; });
    return c;
  }, [data]);

  return (
    <div>
      <h1 style={{ margin: "0 0 8px 0" }}>Resumen y warnings</h1>
      <p style={{ marginTop: 0, color: "#555" }}>
        Esta vista muestra inconsistencias detectadas automáticamente (empalmes, exceso de carga, fuera de horario, etc.).
      </p>

      <button onClick={() => refetch()} style={{ padding: "6px 10px" }}>Actualizar</button>

      {isLoading && <p>Cargando...</p>}
      {error && <p style={{ color: "crimson" }}>Error: {(error as Error).message}</p>}

      {data && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 10, marginTop: 12 }}>
          {Object.entries(counts).map(([k, v]) => (
            <div key={k} style={{ border: "1px solid #eee", borderRadius: 10, padding: 12 }}>
              <div style={{ fontWeight: 700 }}>{k}</div>
              <div style={{ fontSize: 28, fontWeight: 800 }}>{v}</div>
            </div>
          ))}
          {Object.keys(counts).length === 0 && (
            <div style={{ border: "1px solid #eee", borderRadius: 10, padding: 12 }}>
              <div style={{ fontWeight: 700 }}>Sin warnings</div>
              <div style={{ color: "#555" }}>No se detectaron inconsistencias.</div>
            </div>
          )}
        </div>
      )}

      {data && data.length > 0 && (
        <>
          <h2 style={{ marginTop: 18 }}>Detalle (primeros {data.length})</h2>
          <ul>
            {data.map((w, idx) => (
              <li key={idx} style={{ marginBottom: 8 }}>
                <span style={{ fontWeight: 700 }}>{w.severity.toUpperCase()}</span>{" "}
                {w.message}
                {w.entity?.professorId && (
                  <>
                    {" "}·{" "}
                    <Link to={`/profesores/${w.entity.professorId}`}>Ver profesor</Link>
                  </>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
