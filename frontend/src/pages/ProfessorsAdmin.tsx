import React from "react";
import { useMutation } from "@tanstack/react-query";
import { apiPost } from "../api/client";

export default function ProfessorsAdmin() {
  const [id, setId] = React.useState("");
  const [name, setName] = React.useState("");

  const mut = useMutation({
    mutationFn: () => apiPost("/api/professors", { id: id.trim(), name: name.trim() })
  });

  return (
    <div>
      <h1 style={{ margin: "0 0 8px 0" }}>Administración de profesores</h1>
      <p style={{ marginTop: 0, color: "#555" }}>
        Alta o actualización de nombre por nómina. Las restricciones se editan desde el detalle del profesor.
      </p>

      <form onSubmit={(e) => { e.preventDefault(); mut.mutate(); }} style={{ display: "grid", gap: 10, maxWidth: 520 }}>
        <label>
          Nómina (ID)
          <input value={id} onChange={(e) => setId(e.target.value)} style={{ display: "block", width: "100%", padding: 8 }} />
        </label>
        <label>
          Nombre
          <input value={name} onChange={(e) => setName(e.target.value)} style={{ display: "block", width: "100%", padding: 8 }} />
        </label>
        <button type="submit" style={{ padding: "8px 10px" }} disabled={mut.isPending}>Guardar</button>

        {mut.isError && <div style={{ color: "crimson" }}>Error: {(mut.error as Error).message}</div>}
        {mut.isSuccess && <div style={{ color: "#0a7" }}>Guardado.</div>}
      </form>
    </div>
  );
}
