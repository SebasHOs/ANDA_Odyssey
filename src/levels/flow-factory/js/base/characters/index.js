/* API publica de los personajes. Para anadir uno nuevo:
     1. crea su modulo en ./roster/ (exporta la definicion por defecto)
     2. importalo aqui y anadelo a la lista
   El motor, la pantalla de seleccion y la cinematica no necesitan cambios. */

import { register } from './registry.js';
import iris from './roster/iris.js';
import nova from './roster/nova.js';
import atlas from './roster/atlas.js';
import dante from './roster/dante.js';
import lyra from './roster/lyra.js';
import magnus from './roster/magnus.js';

[iris, nova, atlas, dante, lyra, magnus].forEach(register);

export { registry, byId } from './registry.js';
export { SPR_W, SPR_H, CX, GROUND, Raster, ANIMS, getPose } from './rig/index.js';
