import { expansion2026 } from './expansion-2026.js?v=1.24';
import { profileData } from './profile-data.js';
import { traitAudit } from './trait-audit.js?v=1.19';
import { scoutData } from './scout-data.js?v=1.16';

export const profileSnapshot='2026-07-06';
export const rosterDate='2026-12-25';

export const strengths={
  scorer:['⚽','Homem gol'], heading:['▲','Cabeceio ofensivo'], aerialDefense:['⬒','Bola aérea defensiva'], longShot:['🎯','Finalização de fora da área'],
  longPass:['↗','Lançamento'], freeKick:['🥅','Falta'], penalty:['◎','Pênalti'],
  interception:['✋','Interceptação'], tackle:['🛡','Roubada de bola'], pace:['⚡','Veloz'],
  dribble:['🌀','Driblador'], playmaker:['🧠','Armador'], penaltySave:['◎','Pênalti · defesa'],
  distribution:['↗','Saída de bola com os pés'], agility:['⚡','Ágil'],
  wall:['🧱','Paredão'], sweeper:['🧤','Líbero']
};

// Estrelas e potencial são avaliações independentes dos atributos de scout.
const playerTags=[
  {'Cássio':[1,null], 'Otávio':[0,'prospect'], 'Kaio Jorge':[1,null],
    'Matheus Pereira':[1,null], 'Fabrício Bruno':[0,null],
    'Lucas Romero':[0,null], 'Keny Arroyo':[0,'prospect'], 'Zé Lucas':[0,'prospect'],
    'Gabriel Pec':[0,null], 'Gerson':[0,null]},
  {'Agustín Rossi':[1,null], 'Arrascaeta':[2,null],
    'Pedro':[1,null], 'Bruno Henrique':[0,null],
    'Léo Ortiz':[0,null], 'Jorginho':[0,null],
    'Samuel Lino':[0,null], 'Lucas Paquetá':[1,null]},
  {'Hugo Souza':[1,null], 'Memphis Depay':[1,null],
    'Yuri Alberto':[1,null], 'Rodrigo Garro':[1,null],
    'Raniele':[0,null], 'André':[0,'prospect'], 'Gui Negão':[0,'prospect']},
  {'Carlos Miguel':[0,null], 'Marcelo Lomba':[0,null],
    'Gustavo Gómez':[1,null], 'Flaco López':[1,null],
    'Andreas Pereira':[1,null], 'Vitor Roque':[1,null],
    'Jhon Arias':[1,null],
    'Benedetti':[0,'prospect']},
  {'Mycael':[0,null], 'Santos':[0,null],
    'Felipe Aguirre':[0,null], 'Arthur Dias':[0,'prospect'], 'Bruno Zapelli':[1,null],
    'João Cruz':[0,'prospect'], 'Steven Mendoza':[0,null],
    'Kevin Viveros':[1,null]},
  {'Neymar':[2,null], 'Gabigol':[1,null],
    'Gabriel Brazão':[0,null], 'Rodinei':[0,null],
    'Lucas Veríssimo':[0,null], 'Vini Lira':[0,'prospect'],
    'Gabriel Bontempo':[0,null], 'Gustavinho':[0,null],
    'Everton Cebolinha':[0,null]}
];

export function ageOn(birthDate,date=rosterDate){
  if(!birthDate)return null;
  return Number(date.slice(0,4))-Number(birthDate.slice(0,4))-(date.slice(5)<birthDate.slice(5)?1:0);
}

export function playerProfile(club,player){
  const expansion=expansion2026[club-profileData.length]?.[player.id];
  const [birthDate,height,foot,nationality,marketValue,valueDate,contractEnd,source,marketHistory=[]]=expansion?.profile||profileData[club]?.[player.id]||[];
  const [stars=0,flag]=expansion?[expansion.stars,expansion.prospect?'prospect':null]:playerTags[club]?.[player.name]||[];
  const scout=expansion?.scout||scoutData[club]?.[player.id];
  const assessment=expansion?.assessment||traitAudit[club]?.[player.id];
  const traits=Object.keys(assessment?.confirmed||{});
  const age=ageOn(birthDate);
  // A intenção de se aposentar será comunicada pelo jogador no modo multitemporada.
  const note=flag==='prospect'&&age!==null&&age<=20?'Jovem promessa':null;
  return {birthDate,height,foot,nationality,marketValue,valueDate,contractEnd,source,marketHistory,stars,traits,age,note,scout,assessment,
    status:club===5&&player.name==='Gabigol'?'Empréstimo (no recorte da fonte)':null};
}
