/* Registro de personajes jugables. El motor solo conoce este contrato:

     { id, name, title, blurb, traits[], accent, draw(raster, view, turn, pose, flip) }

   El orden de registro es el orden de las tarjetas en la pantalla de seleccion,
   y el primero es el personaje por defecto. */

export const registry = [];

export function register(def) {
  if (registry.some(c => c.id === def.id)) throw new Error('Personaje duplicado: ' + def.id);
  registry.push(def);
  return def;
}

/** Devuelve el personaje pedido o, si el id no existe, el primero del registro. */
export function byId(id) {
  return registry.find(c => c.id === id) || registry[0];
}
