import { BANK } from './millionBank.js';
import { ladder, shuffled } from '../src/services/millionRules.js';

export async function millionRound(db,token) {
  const lookup=()=>db.prepare("SELECT deck FROM course_rounds WHERE token=? AND event='millon'").bind(token).first();
  let row=await lookup();
  if (!row) {
    const deck=newDeck();
    await db.prepare("INSERT OR IGNORE INTO course_rounds(token,event,deck) VALUES(?,'millon',?)").bind(token,JSON.stringify(deck)).run();
    row=await lookup();
  }
  let deck=JSON.parse(row.deck);
  if (deck.length!==ladder.length) {
    // La agenda también crea mazos antes de que el jugador inicie el concurso.
    await db.prepare(`UPDATE course_rounds SET deck=? WHERE token=? AND event='millon' AND deck=?
      AND NOT EXISTS (SELECT 1 FROM attempts WHERE token=? AND event='millon')`)
      .bind(JSON.stringify(newDeck()),token,row.deck,token).run();
    deck=JSON.parse((await lookup()).deck);
  }
  return deckQuestions(deck);
}

function newDeck() {
  const candidates=shuffled(BANK.map((_,i)=>i));
  const ids=[0,1,2].flatMap(tier=>candidates.filter(i=>BANK[i].t===tier).slice(0,2));
  const remaining=candidates.filter(i=>!ids.includes(i));
  ids.push(remaining[Math.floor(Math.random()*remaining.length)]);
  return ids.map(id=>[id,shuffled([0,1,2,3])]);
}

function deckQuestions(deck) {
  return deck.map(([i,order])=>{
    const q=BANK[i];
    return [q.q,order.map(j=>q.o[j]),order.indexOf(0),q.w,q.h];
  });
}

export function practiceDeck() { return deckQuestions(newDeck()); }
