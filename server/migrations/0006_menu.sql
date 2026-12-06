-- Personaje elegido por cada participante. Va en su propia tabla y no como columna de
-- `participants` para que la migración se pueda volver a ejecutar sin error: SQLite no
-- admite ALTER TABLE ... ADD COLUMN IF NOT EXISTS.
-- Sólo guarda el identificador del personaje; el menú y el tablero de posiciones lo usan
-- para dibujar el retrato de cada jugador.
CREATE TABLE IF NOT EXISTS avatars (
  token TEXT PRIMARY KEY REFERENCES participants(token) ON DELETE CASCADE,
  character TEXT NOT NULL
);
