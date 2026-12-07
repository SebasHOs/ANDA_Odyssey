-- EASTER EGGS · un renglón por secreto encontrado. La clave primaria (token, egg) es la
-- que impide los puntos infinitos: reclamar dos veces el mismo secreto no inserta nada,
-- da igual que lleguen por recarga, por dos pestañas o por dos dispositivos.
-- `day` es la fecha civil de la sede (AAAA-MM-DD) calculada en el servidor, nunca en el
-- navegador: con ella se cuenta el límite de tres descubrimientos diarios.
CREATE TABLE IF NOT EXISTS egg_finds (
  token TEXT NOT NULL REFERENCES participants(token) ON DELETE CASCADE,
  egg TEXT NOT NULL,
  day TEXT NOT NULL,
  found_at INTEGER NOT NULL,
  points INTEGER NOT NULL DEFAULT 25,
  PRIMARY KEY (token, egg)
);
CREATE INDEX IF NOT EXISTS egg_finds_day ON egg_finds(token, day);
