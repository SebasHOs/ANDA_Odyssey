-- RETO 01 · "La primera conexión" (comedor). Una fila por participante con las respuestas
-- dadas y los puntos acreditados. `answers` es un JSON {estación: índice elegido}; sólo se
-- guarda la primera respuesta de cada estación, así que recargar o volver a entrar no
-- vuelve a sumar. `badge` marca el logro secreto, que no da puntos.
CREATE TABLE IF NOT EXISTS reto01_runs (
  token TEXT PRIMARY KEY REFERENCES participants(token) ON DELETE CASCADE,
  started_at INTEGER NOT NULL,
  answers TEXT NOT NULL DEFAULT '{}',
  points INTEGER NOT NULL DEFAULT 0,
  badge INTEGER NOT NULL DEFAULT 0,
  finished_at INTEGER
);
