import { BANK } from './millionBank.js';
import { shuffled } from '../src/services/millionRules.js';

export async function millionRound(db,token) {
  const lookup=()=>db.prepare("SELECT deck FROM course_rounds WHERE token=? AND event='millon'").bind(token).first();
  let row=await lookup();
  if (!row) {
    const deck=newDeck();
    await db.prepare("INSERT OR IGNORE INTO course_rounds(token,event,deck) VALUES(?,'millon',?)").bind(token,JSON.stringify(deck)).run();
    row=await lookup();
  }
  return deckQuestions(JSON.parse(row.deck));
}

function newDeck() {
  return [0,1,2].flatMap(tier=>shuffled(BANK.map((q,i)=>q.t===tier ? i : -1).filter(i=>i>=0)).slice(0,5))
    .map(id=>[id,shuffled([0,1,2,3])]);
}

function deckQuestions(deck) {
  return deck.map(([i,order])=>{
    const q=BANK[i];
    return [q.q,order.map(j=>q.o[j]),order.indexOf(0),q.w,q.h];
  });
}

export function practiceDeck() { return deckQuestions(newDeck()); }
