import { profileData } from './profile-data.js';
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

// Etiquetas editoriais iniciais do Futiba. As estrelas são independentes do overall.
const scouting=[
  {'Cássio':[1,null,'penaltySave','wall'], 'Otávio':[0,'prospect'], 'Kaio Jorge':[1,null,'scorer','pace'],
    'Matheus Pereira':[1,null,'playmaker','freeKick','longPass'], 'Fabrício Bruno':[0,null,'aerialDefense','interception'],
    'Lucas Romero':[0,null,'tackle','interception'], 'Keny Arroyo':[0,'prospect','pace','dribble'], 'Zé Lucas':[0,'prospect'],
    'Gabriel Pec':[0,null,'pace','dribble'], 'Gerson':[0,null,'playmaker','longPass']},
  {'Agustín Rossi':[1,null,'penaltySave','wall'], 'Arrascaeta':[2,null,'playmaker','freeKick','longShot'],
    'Pedro':[1,null,'scorer','penalty'], 'Bruno Henrique':[0,null,'heading','pace'],
    'Léo Ortiz':[0,null,'longPass','interception'], 'Jorginho':[0,null,'penalty','playmaker'],
    'Samuel Lino':[0,null,'pace','dribble'], 'Lucas Paquetá':[1,null,'playmaker','dribble']},
  {'Hugo Souza':[1,null,'penaltySave','agility'], 'Memphis Depay':[1,null,'freeKick','longShot','dribble'],
    'Yuri Alberto':[1,null,'scorer','pace'], 'Rodrigo Garro':[1,null,'playmaker','freeKick','longPass'],
    'Raniele':[0,null,'tackle','interception'], 'André':[0,'prospect'], 'Gui Negão':[0,'prospect','scorer']},
  {'Carlos Miguel':[0,null,'wall','agility'], 'Marcelo Lomba':[0,null,'wall'],
    'Gustavo Gómez':[1,null,'aerialDefense','penalty','interception'], 'Flaco López':[1,null,'scorer','heading'],
    'Andreas Pereira':[1,null,'freeKick','longPass','playmaker'], 'Vitor Roque':[1,null,'scorer','pace'],
    'Jhon Arias':[1,null,'playmaker','dribble'],
    'Benedetti':[0,'prospect','aerialDefense']},
  {'Mycael':[0,null,'agility','sweeper'], 'Santos':[0,null,'wall'],
    'Felipe Aguirre':[0,null,'aerialDefense','interception'], 'Arthur Dias':[0,'prospect'], 'Bruno Zapelli':[1,null,'playmaker','longShot'],
    'João Cruz':[0,'prospect','playmaker'], 'Steven Mendoza':[0,null,'pace','dribble'],
    'Kevin Viveros':[1,null,'scorer']},
  {'Neymar':[2,null,'dribble','playmaker','freeKick','penalty'], 'Gabigol':[1,null,'scorer','penalty'],
    'Gabriel Brazão':[0,null,'agility','wall'], 'Rodinei':[0,null,'pace'],
    'Lucas Veríssimo':[0,null,'aerialDefense','interception'], 'Vini Lira':[0,'prospect','pace'],
    'Gabriel Bontempo':[0,null,'playmaker'], 'Gustavinho':[0,null,'interception'],
    'Everton Cebolinha':[0,null,'dribble','pace','longShot']}
];

export function ageOn(birthDate,date=rosterDate){
  if(!birthDate)return null;
  return Number(date.slice(0,4))-Number(birthDate.slice(0,4))-(date.slice(5)<birthDate.slice(5)?1:0);
}

export function playerProfile(club,player){
  const [birthDate,height,foot,nationality,marketValue,valueDate,contractEnd,source,marketHistory=[]]=profileData[club]?.[player.id]||[];
  const [stars=0,flag,...previousTraits]=scouting[club]?.[player.name]||[];
  const scout=scoutData[club]?.[player.id];
  const traits=scout?[...new Set([...previousTraits.filter(trait=>!scout.checked.includes(trait)),...scout.strengths])]:previousTraits;
  const age=ageOn(birthDate);
  // A intenção de se aposentar será comunicada pelo jogador no modo multitemporada.
  const note=flag==='prospect'&&age!==null&&age<=20?'Jovem promessa':null;
  return {birthDate,height,foot,nationality,marketValue,valueDate,contractEnd,source,marketHistory,stars,traits,age,note,scout,
    status:club===5&&player.name==='Gabigol'?'Empréstimo (no recorte da fonte)':null};
}
