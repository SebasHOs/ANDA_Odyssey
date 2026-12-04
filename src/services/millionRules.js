export const ladder = [1000,5000,25000,100000,250000,500000,1000000];
const originalLadder = [100,200,300,500,1000,2000,4000,8000,16000,32000,64000,125000,250000,500000,1000000];
export const ladderFor = total => total===originalLadder.length ? originalLadder : ladder;
export const safeSteps = total => total===originalLadder.length ? [5,10] : [2,4];
export const prize = amount => '$'+amount.toLocaleString('es-MX');
export function prizeWon(hits,retired,total=ladder.length) {
  const level=retired || hits===total ? hits : safeSteps(total).filter(step=>step<=hits).at(-1);
  return ladderFor(total)[level-1] || 0;
}
export function shuffled(items) {
  const result=[...items];
  for(let i=result.length-1;i>0;i--) {
    const j=Math.floor(Math.random()*(i+1));
    [result[i],result[j]]=[result[j],result[i]];
  }
  return result;
}
export function aidFor(kind,question,previous={},index) {
  const [,options,correct,,hint]=question;
  if(kind==='call') return {index,hint};
  const wrong=shuffled(options.map((_,i)=>i).filter(i=>i!==correct));
  if(kind==='fifty') return {index,hidden:wrong.slice(0,2)};
  const hidden=previous.fifty?.index===index ? previous.fifty.hidden : [];
  const candidates=wrong.filter(i=>!hidden.includes(i));
  const votes=options.map(()=>0);
  const favorite=40+Math.floor(Math.random()*15);
  votes[correct]=favorite;
  votes[candidates[0]]=candidates.length===1 ? 100-favorite : 36;
  if(candidates.length>1) {
    votes[candidates[1]]=Math.floor((64-favorite)/2);
    votes[candidates[2]]=64-favorite-votes[candidates[1]];
  }
  return {index,votes};
}
