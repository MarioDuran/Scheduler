# Horarios y Asignación Docente (ITC / IIS / IMT)

Aplicación web (frontend + backend) para:
- Navegar por **carrera (programa)** y **semestre** (1–8) y ver materias/bloques/módulos.
- Buscar por **profesor** y ver su **horario** y **unidades de carga**.
- Buscar por **clave** (materia/bloque/módulo) y ver qué profesor(es) la imparten.
- Administrar profesores: alta/edición, restricciones (carga máxima, horario permitido) y asignación de unidades.
- Mostrar un **menú de warnings**: empalmes de salones, empalmes de profesor, exceso de carga, fuera de horario, unidades sin profesor, etc.

Este repositorio está listo para subirse a Git y desplegarse en Render.com con PostgreSQL.

## Arquitectura

- **Backend**: Node.js + Express + PostgreSQL (tabla-relacional)  
- **Frontend**: React (Vite)  
- **Datos**: importación desde CSV (el CSV que compartió se coloca en `backend/data/courses.csv`)

## Requisitos locales

- Node.js 20+
- PostgreSQL 14+

## Variables de entorno

Copie los ejemplos y ajuste valores:

Backend:
- `backend/.env.example` → `backend/.env`

Frontend:
- `frontend/.env.example` → `frontend/.env`

## Ejecución local

1) Crear BD y configurar `DATABASE_URL` en `backend/.env`

2) Migrar tablas (idempotente):
```bash
cd backend
npm install
npm run migrate
```

3) Importar CSV (se ejecuta una sola vez; queda marcado como “seeded”):
```bash
# Coloque su CSV en backend/data/courses.csv
npm run seed
```

4) Iniciar backend:
```bash
npm run dev
```

5) Iniciar frontend:
```bash
cd ../frontend
npm install
npm run dev
```

Frontend: http://localhost:5173  
API: http://localhost:3000

## Despliegue en Render.com

Se incluye `render.yaml` (Blueprint) para:
- Un servicio web para la API (Node)
- Un sitio estático para el frontend
- Una instancia PostgreSQL administrada

Flujo recomendado:
1) Suba este repo a GitHub/GitLab.
2) En Render: **New > Blueprint** y seleccione el repositorio.
3) Una vez creado, ejecute una vez el seed:
   - Con Render Shell en el servicio de backend:
     ```bash
     cd backend && npm run seed
     ```

Notas:
- La migración es idempotente y corre al iniciar el backend.
- El seed no se repite si ya existe la marca `app_meta.seeded = true`.

## Convenciones del CSV

El importador espera columnas como las del archivo compartido:
`Semestre,Modelo,Programa,Semestre,Clave,Unidad...,UdCA,Clasificación,...,Día,Hora inicio,Hora fin,Salón`

- `Nómina` se usa como identificador del profesor. Si no existe nombre, se crea con nombre provisional `Profesor <nómina>`.

## Licencia

MIT
