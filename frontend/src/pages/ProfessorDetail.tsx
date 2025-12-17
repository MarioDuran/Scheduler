import React from "react";
import { useParams } from "react-router-dom";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiGet, apiPut } from "../api/client";

type ProfessorResp = {
  professor: { id: string; name: string };
  constraints: null | {
    professor_id: string;
    max_units: string | null;
    earliest_start: string | null;
    latest_end: string | null;
    allowed_days: number[] | null;
    notes: string | null;
  };
  offerings: Array<{ id: number; term_code: string; clave: string; unit_name: string | null; grupo: string | null; udceq: string | null }>;
  meetings: Array<{ id: number; term_code: string; clave: string; grupo: string | null; day_of_week: number; start_time: string | null; end_time: string | null; salon: string | null }>;
};

function dayName(d: number) {
  return ["", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"][d] ?? String(d);
}

export default function ProfessorDetail() {
  const { id } = useParams();

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["prof", id],
    queryFn: () => apiGet<ProfessorResp>(`/api/professors/${id}`),
    enabled: !!id
  });

  const [maxUnits, setMaxUnits] = React.useState<string>("");
  const [earliest, setEarliest] = React.useState<string>("");
  const [latest, setLatest] = React.useState<string>("");
  const [allowedDays, setAllowedDays] = React.useState<Record<number, boolean>>({ 1:true,2:true,3:true,4:true,5:true });

  React.useEffect(() => {
    if (!data?.constraints) return;
    setMaxUnits(data.constraints.max_units ?? "");
    setEarliest(data.constraints.earliest_start ?? "");
    setLatest(data.constraints.latest_end ?? "");
    const daysArr = data.constraints.allowed_days ?? [1,2,3,4,5];
    const map: Record<number, boolean> = {};
    daysArr.forEach(d => map[d] = true);
    setAllowedDays(map);
  }, [data?.constraints]);

  const mut = useMutation({
    mutationFn: async () => {
      const days = Object.entries(allowedDays).filter(([_, v]) => v).map(([k]) => Number(k));
      return apiPut(`/api/professors/${id}/constraints`, {
        maxUnits: maxUnits ? Number(maxUnits) : null,
        earliestStart: earliest || null,
        latestEnd: latest || null,
        allowedDays: days.length ? days : null,
        notes: null
      });
    },
    onSuccess: async () => { await refetch(); }
  });

  if (isLoading) return <p>Cargando...</p>;
  if (error) return <p style={{ color: "crimson" }}>Error: {(error as Error).message}</p>;
  if (!data) return null;

  const totalUnits = data.offerings.reduce((acc, o) => acc + (o.udceq ? Number(o.udceq) : 0), 0);

  return (
    <div>
      <h1 style={{ margin: "0 0 8px 0" }}>{data.professor.name} <span style={{ color: "#666" }}>({data.professor.id})</span></h1>

      <section style={{ border: "1px solid #eee", borderRadius: 10, padding: 12, marginBottom: 12 }}>
        <div style={{ fontWeight: 800, marginBottom: 8 }}>Restricciones</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10 }}>
          <label>
            Carga máxima (UdCeq)
            <input value={maxUnits} onChange={(e) => setMaxUnits(e.target.value)} style={{ display: "block", padding: 6, width: "100%" }} />
          </label>
          <label>
            Hora mínima (HH:MM)
            <input value={earliest} onChange={(e) => setEarliest(e.target.value)} placeholder="07:00" style={{ display: "block", padding: 6, width: "100%" }} />
          </label>
          <label>
            Hora máxima (HH:MM)
            <input value={latest} onChange={(e) => setLatest(e.target.value)} placeholder="21:00" style={{ display: "block", padding: 6, width: "100%" }} />
          </label>
        </div>

        <div style={{ marginTop: 10 }}>
          <div style={{ fontWeight: 700, marginBottom: 6 }}>Días permitidos</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
            {[1,2,3,4,5,6,7].map(d => (
              <label key={d} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <input
                  type="checkbox"
                  checked={!!allowedDays[d]}
                  onChange={(e) => setAllowedDays(prev => ({ ...prev, [d]: e.target.checked }))}
                />
                {dayName(d)}
              </label>
            ))}
          </div>
        </div>

        <div style={{ marginTop: 10 }}>
          <button onClick={() => mut.mutate()} style={{ padding: "6px 10px" }} disabled={mut.isPending}>
            Guardar restricciones
          </button>
          {mut.isError && <span style={{ color: "crimson", marginLeft: 10 }}>{(mut.error as Error).message}</span>}
          {mut.isSuccess && <span style={{ color: "#0a7", marginLeft: 10 }}>Guardado.</span>}
        </div>

        <div style={{ marginTop: 10, color: "#555" }}>
          Carga actual (UdCeq): <b>{totalUnits}</b>
        </div>
      </section>

      <section style={{ border: "1px solid #eee", borderRadius: 10, padding: 12, marginBottom: 12 }}>
        <div style={{ fontWeight: 800, marginBottom: 8 }}>Horario</div>
        {data.meetings.length === 0 ? (
          <div style={{ color: "#666" }}>Sin sesiones registradas.</div>
        ) : (
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr>
                {["Term", "Día", "Hora", "Clave", "Grupo", "Salón"].map(h => (
                  <th key={h} style={{ textAlign: "left", borderBottom: "1px solid #eee", padding: "8px 6px" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.meetings.map(m => (
                <tr key={m.id}>
                  <td style={{ padding: "8px 6px", borderBottom: "1px solid #f3f3f3" }}>{m.term_code}</td>
                  <td style={{ padding: "8px 6px", borderBottom: "1px solid #f3f3f3" }}>{dayName(m.day_of_week)}</td>
                  <td style={{ padding: "8px 6px", borderBottom: "1px solid #f3f3f3" }}>{m.start_time ? `${m.start_time}-${m.end_time}` : ""}</td>
                  <td style={{ padding: "8px 6px", borderBottom: "1px solid #f3f3f3" }}>{m.clave}</td>
                  <td style={{ padding: "8px 6px", borderBottom: "1px solid #f3f3f3" }}>{m.grupo ?? ""}</td>
                  <td style={{ padding: "8px 6px", borderBottom: "1px solid #f3f3f3" }}>{m.salon ?? ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section style={{ border: "1px solid #eee", borderRadius: 10, padding: 12 }}>
        <div style={{ fontWeight: 800, marginBottom: 8 }}>Unidades asignadas</div>
        {data.offerings.length === 0 ? (
          <div style={{ color: "#666" }}>Sin unidades.</div>
        ) : (
          <ul>
            {data.offerings.map(o => (
              <li key={o.id}>
                {o.term_code} · {o.clave}{o.grupo ? ` G${o.grupo}` : ""} · {o.unit_name ?? ""} {o.udceq ? `· UdCeq: ${o.udceq}` : ""}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
