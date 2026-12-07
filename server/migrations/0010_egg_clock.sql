-- EASTER EGGS · cronómetro de la ventana rápida. Un renglón por jugador y día de la sede
-- con el instante del primer contacto con el sistema ese día: los hallazgos que lleguen
-- dentro de los dos primeros minutos valen 5 puntos y los demás 3.
-- La marca la pone el servidor y no se puede reiniciar recargando: la clave primaria
-- impide que un segundo INSERT la sobrescriba.
CREATE TABLE IF NOT EXISTS egg_days (
  token TEXT NOT NULL REFERENCES participants(token) ON DELETE CASCADE,
  day TEXT NOT NULL,
  started_at INTEGER NOT NULL,
  PRIMARY KEY (token, day)
);
