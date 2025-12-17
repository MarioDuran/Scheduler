import React from "react";
import { useParams, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { apiGet } from "../api/client";

type Resp = {
  course: { base_clave: string; title: string };
  programs: string[];
  offerings: Array<{
    id: number;
    term_code: string;
    clave: string;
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
  }>;
};

export default function CourseDetail() {
  const { baseClave } = useParams();
  const { data, isLoading, error } = useQuery({
    queryKey: ["course", baseClave],
    queryFn: () => apiGet<Resp>(`/api/courses/${baseClave}`),
    enabled: !!baseClave
  });

  if (isLoading) return <p>Cargando...</p>;
  if (error) return <p style={{ color: "crimson" }}>Error: {(error as Error).message}</p>;
  if (!data) return null;

  return (
    <div>
      <h1 style={{ margin: "0 0 8px 0" }}>{data.course.base_clave} · {data.course.title}</h1>
      <p style={{ marginTop: 0, color: "#555" }}>Programas asociados: {data.programs.join(", ") || "—"}</p>

      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr>
            {["ID", "Term", "Clave", "Sem", "Tipo", "Día", "Hora", "Salón", "Profesor"].map(h => (
              <th key={h} style={{ textAlign: "left", borderBottom: "1px solid #eee", padding: "8px 6px" }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.offerings.map(o => (
            <tr key={o.id}>
              <td style={{ padding: "8px 6px", borderBottom: "1px solid #f3f3f3" }}>{o.id}</td>
              <td style={{ padding: "8px 6px", borderBottom: "1px solid #f3f3f3" }}>{o.term_code}</td>
              <td style={{ padding: "8px 6px", borderBottom: "1px solid #f3f3f3" }}>{o.clave}</td>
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
    </div>
  );
}
