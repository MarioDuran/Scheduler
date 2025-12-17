import React from "react";
import { Link, Route, Routes, useLocation } from "react-router-dom";
import Dashboard from "./pages/Dashboard";
import Programs from "./pages/Programs";
import SemesterOffers from "./pages/SemesterOffers";
import ProfessorSearch from "./pages/ProfessorSearch";
import ProfessorDetail from "./pages/ProfessorDetail";
import CourseSearch from "./pages/CourseSearch";
import CourseDetail from "./pages/CourseDetail";
import ProfessorsAdmin from "./pages/ProfessorsAdmin";

function NavLink({ to, label }: { to: string; label: string }) {
  const loc = useLocation();
  const active = loc.pathname === to || (to !== "/" && loc.pathname.startsWith(to));
  return (
    <Link to={to} style={{ padding: "8px 10px", textDecoration: "none", color: active ? "black" : "#444", fontWeight: active ? 700 : 400 }}>
      {label}
    </Link>
  );
}

export default function App() {
  return (
    <div style={{ fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif" }}>
      <header style={{ padding: 14, borderBottom: "1px solid #eee", display: "flex", gap: 10, alignItems: "center" }}>
        <div style={{ fontWeight: 800 }}>Horarios</div>
        <nav style={{ display: "flex", gap: 6 }}>
          <NavLink to="/" label="Inicio" />
          <NavLink to="/programas" label="Programas" />
          <NavLink to="/profesores" label="Profesores" />
          <NavLink to="/materias" label="Materias/Bloques" />
          <NavLink to="/admin/profesores" label="Administración" />
        </nav>
      </header>

      <main style={{ padding: 16, maxWidth: 1200, margin: "0 auto" }}>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/programas" element={<Programs />} />
          <Route path="/programas/:code/:semester" element={<SemesterOffers />} />
          <Route path="/profesores" element={<ProfessorSearch />} />
          <Route path="/profesores/:id" element={<ProfessorDetail />} />
          <Route path="/materias" element={<CourseSearch />} />
          <Route path="/materias/:baseClave" element={<CourseDetail />} />
          <Route path="/admin/profesores" element={<ProfessorsAdmin />} />
        </Routes>
      </main>
    </div>
  );
}
