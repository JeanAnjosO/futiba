// Pesos percentuais por função. Notas de bloco entram apenas quando houver scout calibrado.
const weightsByPosition={
  GOL:{progression:15,goalkeeping:80},
  ZAG:{finishing:5,progression:25,defense:65},
  LD:{finishing:5,creation:20,progression:30,defense:40},
  VOL:{finishing:5,creation:15,progression:45,defense:30},
  MC:{finishing:5,creation:25,progression:45,defense:20},
  ME:{finishing:15,creation:30,progression:30,defense:20},
  MEI:{finishing:20,creation:35,progression:30,defense:10},
  PE:{finishing:25,creation:35,progression:30,defense:5},
  ATA:{finishing:45,creation:25,progression:20,defense:5}
};
const aliases={LE:'LD',MD:'ME',PD:'PE'};
const roleGroup=role=>aliases[role]||role;

// Notas provisórias de desempenho do piloto. A calibração ainda não publicou
// notas por bloco, então os valores aprovados são a referência inicial.
export const pilotRatings=[
  {'Kaio Jorge':83,'Matheus Pereira':86,'Fabrício Bruno':82,'Lucas Romero':79,'Otávio':80,'Jonathan Jesus':81},
  {'Pedro':85,'Agustín Rossi':82,'Arrascaeta':85,'Samuel Lino':86},
  {'Yuri Alberto':79},
  {'Flaco López':82,'Andreas Pereira':84,'Joaquín Piquerez':81},
  {'Kevin Viveros':83},
  {'Gabigol':83,'Neymar':86,'Rodinei':81,'Álvaro Barreal':78}
];

export function marketRating(role,age,value,peers){
  if(!Number.isFinite(age)||!(value>0))return null;
  const cohort=peers.filter(peer=>roleGroup(peer.role)===roleGroup(role)&&Math.abs(peer.age-age)<=4&&peer.value>0)
    .map(peer=>peer.value).sort((a,b)=>a-b);
  if(cohort.length<5)return null;
  const mid=Math.floor(cohort.length/2);
  const median=cohort.length%2?cohort[mid]:(cohort[mid-1]+cohort[mid])/2;
  return Math.max(55,Math.min(95,75+5*Math.log2(value/median)));
}

export function calculateOverall(role,blocks,market,baseline){
  const weights=weightsByPosition[roleGroup(role)];
  if(!weights)return baseline;
  const present=Object.entries(weights).filter(([key])=>Number.isFinite(blocks[key]));
  const availableWeight=present.reduce((sum,[,weight])=>sum+weight,0);
  const performance=availableWeight?
    present.reduce((sum,[key,weight])=>sum+blocks[key]*weight,0)/availableWeight:baseline;
  return Math.round(Number.isFinite(market)?performance*.95+market*.05:performance);
}

// Entre 900 e 1.800 minutos, a influência do recorte cresce gradualmente.
// Revisões individuais têm mais peso diante de blocos agregados incompletos.
export function reviewOverall(role,scout,market,baseline,reviewedBaseline=false){
  if(!scout||scout.minutes<900||!Object.keys(scout.blocks).length)return calculateOverall(role,{},market,baseline);
  const weight=Math.min(1,scout.minutes/1800)*(reviewedBaseline?.35:.65);
  const blocks=Object.fromEntries(Object.entries(scout.blocks).map(([key,score])=>
    [key,baseline+Math.max(-5,Math.min(5,(score-baseline)*weight))]));
  return calculateOverall(role,blocks,market,baseline);
}
