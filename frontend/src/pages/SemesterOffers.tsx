import React from "react";
import { useQuery } from "@tanstack/react-query";
import { apiGet, apiPost } from "../api/client";
import { Link, useParams, useSearchParams } from "react-router-dom";

type Offer = {
  id: number;
  term_code: string;
  clave: string;
  base_clave: string | null;
  unit_name: string | null;
  classification: string | null;
  grupo: string | null;
  modalidad: string | null;
  idioma: string | null;
  departamento: string | null;
  pronostico: number | null;
  udca: number | null;
  udceq: number | null;
  periodo: string | null;
  day_raw: string | null;
  start_time: string | null;
  end_time: string | null;
  salon: string | null;
  professor_id: string | null;
  professor_name: string | null;
};

export default function SemesterOffers() {
  const { code, semester } = useParams();
  const [sp] = useSearchParams();
  const term = sp.get("term") ?? "";

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["offers", code, semester, term],
    queryFn: () => apiGet<Offer[]>(`/api/programs/${code}/semesters/${semester}/offers${term ? `?term=${encodeURIComponent(term)}` : ""}`)
  });

  const [assignProfessorId, setAssignProfessorId] = React.useState("");
  const [assignOfferingId, setAssignOfferingId] = React.useState<number | null>(null);
  const [msg, setMsg] = React.useState<string>("");

  async function assign() {
    if (!assignOfferingId) return;
    setMsg("");
    try {
      await apiPost("/api/professors/assign", {
        offeringId: assignOfferingId,
        professorId: assignProfessorId.trim() || null
      });
      setMsg("Asignación actualizada.");
      await refetch();
    } catch (e) {
      setMsg((e as Error).message);
    }
  }

  return (
    <div>
      <h1 style={{ margin: "0 0 8px 0" }}>
        {code} · Semestre {semester}
      </h1>
      {term && <p style={{ marginTop: 0, color: "#555" }}>Term: {term}</p>}

      <div style={{ border: "1px solid #eee", borderRadius: 10, padding: 12, marginBottom: 12 }}>
        <div style={{ fontWeight: 800, marginBottom: 6 }}>Asignar profesor (rápido)</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
          <label>Offering ID:</label>
          <input type="number" value={assignOfferingId ?? ""} onChange={(e) => setAssignOfferingId(e.target.value ? Number(e.target.value) : null)} style={{ padding: 6, width: 110 }} />
          <label>Nómina:</label>
          <input value={assignProfessorId} onChange={(e) => setAssignProfessorId(e.target.value)} placeholder="Ej. 5829 (vacío = quitar)" style={{ padding: 6 }} />
          <button onClick={assign} style={{ padding: "6px 10px" }}>Aplicar</button>
          {msg && <span style={{ color: msg.includes("Error") ? "crimson" : "#0a7" }}>{msg}</span>}
        </div>
        <div style={{ color: "#666", marginTop: 6 }}>
          Puede usar la vista de profesor para administrar restricciones y revisar warnings.
        </div>
      </div>

      {isLoading && <p>Cargando...</p>}
      {error && <p style={{ color: "crimson" }}>Error: {(error as Error).message}</p>}

      {data && (
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr>
              {["ID", "Term", "Clave", "Grupo", "Tipo", "Unidad", "Día", "Hora", "Salón", "Profesor"].map(h => (
                <th key={h} style={{ textAlign: "left", borderBottom: "1px solid #eee", padding: "8px 6px" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map(o => (
              <tr key={o.id}>
                <td style={{ padding: "8px 6px", borderBottom: "1px solid #f3f3f3" }}>{o.id}</td>
                <td style={{ padding: "8px 6px", borderBottom: "1px solid #f3f3f3" }}>{o.term_code}</td>
                <td style={{ padding: "8px 6px", borderBottom: "1px solid #f3f3f3" }}>
                  {o.base_clave ? <Link to={`/materias/${o.base_clave}`}>{o.clave}</Link> : o.clave}
                </td>
                <td style={{ padding: "8px 6px", borderBottom: "1px solid #f3f3f3" }}>{o.grupo ?? ""}</td>
                <td style={{ padding: "8px 6px", borderBottom: "1px solid #f3f3f3" }}>{o.classification ?? ""}</td>
                <td style={{ padding: "8px 6px", borderBottom: "1px solid #f3f3f3" }}>{o.unit_name ?? ""}</td>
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
