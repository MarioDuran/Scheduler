import React from "react";
import { useQuery } from "@tanstack/react-query";
import { apiGet } from "../api/client";
import { Link } from "react-router-dom";

type Program = { code: string; name?: string };

export default function Programs() {
  const { data: programs, isLoading, error } = useQuery({
    queryKey: ["programs"],
    queryFn: () => apiGet<Program[]>("/api/programs")
  });

  const { data: terms } = useQuery({
    queryKey: ["terms"],
    queryFn: () => apiGet<string[]>("/api/programs/terms")
  });

  const [term, setTerm] = React.useState<string>("");

  return (
    <div>
      <h1 style={{ margin: "0 0 8px 0" }}>Programas y semestres</h1>

      <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 12 }}>
        <label>Term:</label>
        <select value={term} onChange={(e) => setTerm(e.target.value)} style={{ padding: 6 }}>
          <option value="">Todos</option>
          {(terms ?? []).map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <span style={{ color: "#666" }}>El filtro de term se aplica en la vista de semestres.</span>
      </div>

      {isLoading && <p>Cargando...</p>}
      {error && <p style={{ color: "crimson" }}>Error: {(error as Error).message}</p>}

      {programs && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 10 }}>
          {programs.map(p => (
            <ProgramCard key={p.code} program={p} term={term} />
          ))}
        </div>
      )}
    </div>
  );
}

function ProgramCard({ program, term }: { program: Program; term: string }) {
  const { data: semesters } = useQuery({
    queryKey: ["program-semesters", program.code],
    queryFn: () => apiGet<number[]>(`/api/programs/${program.code}/semesters`)
  });

  return (
    <div style={{ border: "1px solid #eee", borderRadius: 10, padding: 12 }}>
      <div style={{ fontWeight: 800 }}>{program.code}</div>
      <div style={{ color: "#666", marginBottom: 8 }}>{program.name ?? ""}</div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
        {(semesters ?? []).map(s => (
          <Link key={s} to={`/programas/${program.code}/${s}${term ? `?term=${encodeURIComponent(term)}` : ""}`}
                style={{ padding: "4px 8px", border: "1px solid #ddd", borderRadius: 999, textDecoration: "none", color: "#222" }}>
            Sem {s}
          </Link>
        ))}
      </div>
    </div>
  );
}
