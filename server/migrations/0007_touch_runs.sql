-- Partida de TOUCH POINT de cada participante. Sustituye a flow_runs: el minijuego del
-- jueves pasa a ser Touch Point y hereda su mismo peso en la clasificación (0 a 100).
-- Solo cuenta la primera partida; `points` se queda en NULL hasta que se entrega.
CREATE TABLE IF NOT EXISTS touch_runs (
  token TEXT PRIMARY KEY REFERENCES participants(token) ON DELETE CASCADE,
  started_at INTEGER NOT NULL,
  points INTEGER,
  hits INTEGER
);
