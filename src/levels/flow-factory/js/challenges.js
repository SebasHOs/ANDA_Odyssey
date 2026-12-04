/* Los cinco desafios del nivel, en orden, mas el tutorial inicial. */

import { ManualOverload } from './challenges/c1.js';
import { BuildTheFlow } from './challenges/c2.js';
import { SmartSorting } from './challenges/c3.js';
import { CopilotProtocol } from './challenges/c4.js';
import { SystemOverload } from './challenges/c5.js';

export { Tutorial } from './challenges/tutorial.js';

export function createChallenges(game) {
  const list = [ManualOverload, BuildTheFlow, SmartSorting, CopilotProtocol, SystemOverload].map((C, i) => new C(game, i + 1));
  list.forEach(c => c.setup());
  return list;
}
