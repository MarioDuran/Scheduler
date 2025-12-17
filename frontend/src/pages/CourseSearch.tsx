import React from "react";
import { useQuery } from "@tanstack/react-query";
import { apiGet } from "../api/client";
import { Link } from "react-router-dom";

type Offer = {
  id: number;
  term_code: string;
  clave: string;
  base_clave: string | null;
  unit_name: string | null;
  classification: string | null;
  semester_number: number | null;
  grupo: string | null;
  day_raw: string | null;
  start_time: string | null;
  end_time: string | null;
  salon: string | null;
  professor_id: string | null;
  professor_name: string | null;
};

export default function CourseSearch() {
  const [clave, setClave] = React.useState("");
  const [submitted, setSubmitted] = React.useState("");
  const { data, isLoading, error } = useQuery({
    queryKey: ["course-search", submitted],
    queryFn: () => apiGet<Offer[]>(`/api/courses/search?clave=${encodeURIComponent(submitted)}`),
    enabled: !!submitted
  });

  return (
    <div>
      <h1 style={{ margin: "0 0 8px 0" }}>Búsqueda por clave</h1>

      <form onSubmit={(e) => { e.preventDefault(); setSubmitted(clave.trim()); }} style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        <input value={clave} onChange={(e) => setClave(e.target.value)} placeholder="Ej. F1015B o F1015B.1" style={{ padding: 8, width: "min(420px, 100%)" }} />
        <button style={{ padding: "6px 10px" }} type="submit">Buscar</button>
      </form>

      {isLoading && <p>Cargando...</p>}
      {error && <p style={{ color: "crimson" }}>Error: {(error as Error).message}</p>}

      {data && (
        <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 10 }}>
          <thead>
            <tr>
              {["Term", "Clave", "Sem", "Tipo", "Día", "Hora", "Salón", "Profesor"].map(h => (
                <th key={h} style={{ textAlign: "left", borderBottom: "1px solid #eee", padding: "8px 6px" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map(o => (
              <tr key={o.id}>
                <td style={{ padding: "8px 6px", borderBottom: "1px solid #f3f3f3" }}>{o.term_code}</td>
                <td style={{ padding: "8px 6px", borderBottom: "1px solid #f3f3f3" }}>
                  {o.base_clave ? <Link to={`/materias/${o.base_clave}`}>{o.clave}</Link> : o.clave}
                </td>
                <td style={{ padding: "8px 6px", borderBottom: "1px solid #f3f3f3" }}>{o.semester_number ?? ""}</td>
                <td style={{ padding: "8px 6px", borderBottom: "1px solid #f3f3f3" }}>{o.classification ?? ""}</td>
                <td style={{ padding: "8px 6px", borderBottom: "1px solid #f3f3f3" }}>{o.day_raw ?? ""}</td>
                <td style={{ padding: "8px 6px", borderBottom: "1px solid #f3f3f3" }}>{o.start_time ? `${o.start_time}-${o.end_time}` : ""}</td>
                <td style={{ padding: "8px 6px", borderBottom: "1px solid #f3f3f3" }}>{o.salon ?? ""}</td>
                <td style={{ padding: "8px 6px", borderBottom: "1px solid #f3f3f3" }}>
                  {o.professor_id ? <Link to={`/profesores/${o.professor_id}`}>{o.professor_name ?? o.professor_id}</Link> : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
