import { playerProfile } from './profiles.js?v=1.27';
import { clubs, roster, formations, clubDefaults } from './roster.js?v=1.27';

export function matchForClub(round,club){
  return round.find(match=>match.h===club||match.a===club);
}
const substitutionLimit=5;
const tactics={'Retranca':-2,'Defensiva':-1,'Equilibrada':0,'Ofensiva':1,'Ataque insano':2};
const fixtures = [[[0,1],[2,3]],[[2,0],[1,3]],[[0,3],[1,2]]];
const homeAndAway=firstLeg=>[...firstLeg,...firstLeg.map(round=>round.map(([h,a])=>[a,h]))];
const legacySchedule=homeAndAway(fixtures);
function roundRobin(teams){
  const order=[...teams];
  const rounds=Array.from({length:order.length-1},(_,round)=>{
    const games=Array.from({length:order.length/2},(_,pair)=>{
      const sides=[order[pair],order[order.length-1-pair]];
      return (round+pair)%2?sides.reverse():sides;
    });
    order.splice(1,0,order.pop());
    return games;
  });
  return homeAndAway(rounds);
}
const leagueClubs={six:6,eight:8};
const clubCount=career=>leagueClubs[career.league]??4;
const schedules={4:legacySchedule,6:roundRobin([0,1,2,3,4,5]),8:roundRobin(clubs.map((_,id)=>id))};
const scheduleFor=career=>schedules[clubCount(career)];
function slots(formation){return formations[formation].flat();}
function isRecommended(player,role){return player.roles.includes(role);}
function samePlayerGroup(player,role){return (player.roles[0]==='GOL')===(role==='GOL');}
function positionLevel(player,role){
  if(player.roles[0]===role)return player.level;
  return player.level-(isRecommended(player,role)?2:12);
}
function fitLineup(club,formation,previous){
  const roles=slots(formation);
  const pool=roster[club].filter(player=>!previous||previous.includes(player.id));
  const lineup=Array(roles.length).fill(null);
  for(const filter of [((player,role)=>player.roles[0]===role),isRecommended,samePlayerGroup]){
    roles.forEach((role,index)=>{
      if(lineup[index]!==null)return;
      const candidate=pool.filter(player=>!lineup.includes(player.id)&&filter(player,role))
        .sort((a,b)=>positionLevel(b,role)-positionLevel(a,role))[0];
      if(candidate)lineup[index]=candidate.id;
    });
  }
  return lineup;
}
function defaultLineup(club,formation=clubDefaults[club].formation){
  const preset=clubDefaults[club];
  return formation===preset.formation?preset.names.map(name=>roster[club].find(player=>player.name===name).id):fitLineup(club,formation);
}
function playerAvailability(club,rounds=[]){
  const records=new Map();
  for(const [roundIndex,round] of rounds.entries()){
    const match=round.find(game=>game.h===club||game.a===club);
    if(!match)continue;
    const yellowThisMatch=new Set();
    for(const event of match.events||[]){
      if(event.club!==club||!['yellow','red','injury'].includes(event.type))continue;
      const id=event.playerId??roster[club].find(player=>player.name===event.player)?.id;
      if(id===undefined)continue;
      const record=records.get(id)||{yellows:0,suspended:0,injured:0};
      if(event.type==='yellow'&&!yellowThisMatch.has(id)){
        yellowThisMatch.add(id);
        record.yellows++;
        if(record.yellows===3){record.suspended=roundIndex+2;record.yellows=0;}
      }
      if(event.type==='red')record.suspended=roundIndex+2;
      if(event.type==='injury')record.injured=roundIndex+1+(event.outGames||0);
      records.set(id,record);
    }
  }
  const played=rounds.length;
  return new Map([...records].flatMap(([id,record])=>{
    const reasons=[];
    if(record.suspended>played)reasons.push('Suspenso');
    if(record.injured>played){
      const remaining=record.injured-played;
      reasons.push('Contundido · '+remaining+(remaining===1?' rodada':' rodadas'));
    }
    return reasons.length?[[id,reasons.join(' / ')]]:[];
  }));
}
function availableLineup(state,club,formation,preferred=defaultLineup(club,formation)){
  const unavailable=playerAvailability(club,state?.rounds);
  const lineup=preferred.map(id=>unavailable.has(id)?null:id);
  if(club===state?.club){
    for(const [index,id] of preferred.entries()){
      const cover=state.roundCovers?.[id];
      if(lineup[index]===null&&cover!==undefined&&!unavailable.has(cover)&&!lineup.includes(cover)){
        lineup[index]=cover;
      }
    }
  }
  for(const [index,role] of slots(formation).entries()){
    if(lineup[index]!==null)continue;
    const player=roster[club].filter(candidate=>!unavailable.has(candidate.id)&&
      !lineup.includes(candidate.id)&&samePlayerGroup(candidate,role))
      .sort((a,b)=>positionLevel(b,role)-positionLevel(a,role))[0];
    if(player)lineup[index]=player.id;
  }
  return lineup;
}
function pointsTable(state){
  const rows=clubs.slice(0,clubCount(state)).map((_,id)=>({id,p:0,j:0,v:0,e:0,d:0,gf:0,ga:0}));
  for(const round of state.rounds) for(const m of round){
    for(const [id,gf,ga] of [[m.h,m.hg,m.ag],[m.a,m.ag,m.hg]]){
      const r=rows[id]; r.j++; r.gf+=gf; r.ga+=ga;
      if(gf>ga){r.v++;r.p+=3;} else if(gf===ga){r.e++;r.p++;} else {r.d++;}
    }
  }
  return rows.sort((a,b)=>b.p-a.p||(b.gf-b.ga)-(a.gf-a.ga)||b.gf-a.gf||a.id-b.id);
}
function goals(rate,rng){
  const threshold=Math.exp(-rate);
  let product=1, count=0;
  do {product*=rng();count++;} while(product>threshold && count<10);
  return count-1;
}
function dismissed(club,events){
  return new Set(events.filter(event=>event.club===club&&(event.type==='red'||event.forcedOff)).map(event=>event.playerId));
}
const defenseRoles=['LD','LE','ZAG','VOL'];
const attackRoles=['MEI','PE','PD','ATA','ME','MD'];
const midfieldRoles=['VOL','MC','MEI','ME','MD'];
function sideProfile(state,club,lineup,events,selection=false){
  const ours=!selection&&club===state?.club;
  const formation=ours?(state.live?.formation||state.formation):clubDefaults[club].formation;
  const reds=dismissed(club,events);
  const players=(ours?lineup:selection?defaultLineup(club,formation):availableLineup(state,club,formation)).map((id,index)=>{
    const role=slots(formation)[index];
    if(id===null)return null;
    const player=roster[club].find(player=>player.id===id);
    return {id,role,level:positionLevel(player,role),traits:playerProfile(club,player).traits};
  }).filter(player=>player&&!reds.has(player.id));
  const mean=list=>list.reduce((sum,p)=>sum+p.level,0)/list.length;
  const overall=mean(players);
  const unit=(roles,traits)=>{
    const unitPlayers=players.filter(player=>roles.includes(player.role));
    const specialists=unitPlayers.filter(player=>player.traits.some(trait=>traits.includes(trait))).length;
    return unitPlayers.length?mean(unitPlayers)+3*specialists/unitPlayers.length:overall;
  };
  return {
    overall:overall-(11-players.length)*4,
    attack:unit(attackRoles,['scorer','heading','longShot','pace','dribble'])-(11-players.length)*3,
    defense:unit(['GOL',...defenseRoles],['aerialDefense','interception','tackle','agility','wall','sweeper'])-(11-players.length)*3,
    midfield:unit(midfieldRoles,['longPass','playmaker','distribution','dribble'])-reds.size*2
  };
}
function matchRates(state,h,a,lineup,tactic,events){
  const home=sideProfile(state,h,lineup,events);
  const away=sideProfile(state,a,lineup,events);
  const posture=(club,team,opponent,atHome)=>club===state.club?tactics[tactic]:
    team.overall-opponent.overall>3?1:!atHome&&opponent.overall-team.overall>3?-1:0;
  const hs=posture(h,home,away,true), as=posture(a,away,home,false);
  const rate=(team,opponent,own,other,homeFactor)=>{
    const quality=(team.overall-opponent.overall)*.065;
    const matchups=(team.attack-opponent.defense)*.022+(team.midfield-opponent.midfield)*.012;
    return Math.max(.20,Math.min(3.8,1.22+quality+matchups+homeFactor+own*.24+other*.20));
  };
  return [rate(home,away,hs,as,.24),rate(away,home,as,hs,-.10)];
}
function simulateScore(state,h,a,rng,lineup=availableLineup(state,state.club,state.formation,state.lineup),tactic=state.tactic,elapsed=0,events=[]){
  const [home,away]=matchRates(state,h,a,lineup,tactic,events);
  const remaining=(90-elapsed)/90;
  return {h,a,hg:goals(home*remaining,rng),ag:goals(away*remaining,rng)};
}
function creditAssist(event,player){
  if(player&&event.playerId!==player.id){
    event.assistId=player.id;
    event.assistPlayer=player.name;
  }
}
function openPlayAssist(event,players,rng){
  if(rng()>=.72)return;
  const options=players.filter(player=>player.id!==event.playerId);
  const creators=options.filter(player=>player.roles.some(role=>midfieldRoles.includes(role)||['PE','PD'].includes(role)));
  const pool=creators.length?creators:options;
  const specialists=pool.filter(player=>playerProfile(event.club,player).traits.includes('playmaker'));
  const candidates=specialists.length&&rng()<.45?specialists:pool;
  creditAssist(event,candidates[Math.floor(rng()*candidates.length)]);
}

export function recordAppearances(state,live){
  for(const match of live.matches){
    match.appearances={};
    for(const club of [match.h,match.a]){
      const players=club===state.club?[...live.lineup,...live.subbedOut]:
        availableLineup(state,club,clubDefaults[club].formation);
      match.appearances[club]=[...new Set(players.filter(id=>id!==null))];
    }
  }
}

export function squadStatistics(state){
  const club=state.club;
  const totals=new Map(roster[club].map(player=>[player.id,{games:0,goals:0,assists:0,yellow:0,red:0}]));
  const idsByName=new Map(roster[club].map(player=>[player.name,player.id]));
  let legacyRounds=0;
  for(const round of state.rounds){
    const match=matchForClub(round,club);
    if(!match)continue;
    if(!match.appearances?.[club])legacyRounds++;
    for(const id of match.appearances?.[club]||[]){
      const record=totals.get(id);
      if(record)record.games++;
    }
    for(const event of match.events||[]){
      if(event.club!==club)continue;
      const record=totals.get(event.playerId??idsByName.get(event.player));
      if(record){
        if(event.goal)record.goals++;
        if(event.type==='yellow')record.yellow++;
        if(event.type==='red')record.red++;
      }
      const assister=totals.get(event.assistId);
      if(event.goal&&assister)assister.assists++;
    }
  }
  return {totals,legacyRounds};
}

function makeEvents(state,match,rng,lineup=state.lineup,elapsed=0,prior=[]){
  const events=[];
  const minute=()=>elapsed+1+Math.floor(rng()*(89-elapsed));
  for(const [club,count] of [[match.h,match.hg],[match.a,match.ag]]){
    const formation=club===state.club?(state.live?.formation||state.formation):clubDefaults[club].formation;
    const field=club===state.club?lineup:availableLineup(state,club,formation);
    const reds=dismissed(club,prior);
    const outfield=roster[club].filter(player=>field.includes(player.id)&&player.roles[0]!=='GOL'&&!reds.has(player.id));
    const attackers=outfield.filter(player=>attackRoles.includes(slots(formation)[field.indexOf(player.id)]));
    const add=(players,type,action,at=minute())=>{
      const top=players.reduce((sum,player)=>sum+player.level-55,0);
      let draw=rng()*top;
      const player=players.find(candidate=>(draw-=candidate.level-55)<0)||players.at(-1);
      events.push({minute:at,club,goal:type==='goal',type,playerId:player.id,player:player.name,action});
    };
    const eligible=attackers.length?attackers:outfield;
    const tactical=club===state.club?state.setPieces:{};
    const hasTrait=(player,trait)=>playerProfile(club,player).traits.includes(trait);
    const taker=(key,trait)=>outfield.find(player=>player.id===tactical?.[key])||
      [...outfield].sort((a,b)=>(b.level+10*hasTrait(b,trait))-(a.level+10*hasTrait(a,trait)))[0];
    const freeKick=taker('freeKick','freeKick'), corner=taker('corner','longPass');
    for(let i=0;i<count;i++){
      const draw=rng();
      const at=minute();
      if(freeKick&&draw<(hasTrait(freeKick,'freeKick')?.13:.09))add([freeKick],'goal','marca de falta!',at);
      else if(draw<.28){
        const headers=outfield.filter(player=>player.id!==corner?.id&&(player.roles.includes('ATA')||player.roles.includes('ZAG')||hasTrait(player,'heading')));
        const aerial=headers.filter(player=>hasTrait(player,'heading'));
        add(aerial.length&&rng()<.55?aerial:headers.length?headers:eligible,'goal',corner?'marca de cabeça, após escanteio de '+corner.name+'!':'marca de cabeça!',at);
        if(corner){
          events.at(-1).setPiece='corner';
          creditAssist(events.at(-1),corner);
        }
      }else{
        add(eligible,'goal','marca o gol!',at);
        openPlayAssist(events.at(-1),outfield,rng);
      }
    }
    if(corner&&rng()<.55*(90-elapsed)/90)add([corner],'corner','cobra o escanteio. A defesa afasta.');
    if(freeKick&&rng()<.40*(90-elapsed)/90)add([freeKick],'shot','cobra a falta por cima do gol.');
    if(attackers.length){
      add(attackers,'shot','finaliza, e o goleiro defende.');
      if(elapsed<80)add(attackers,'shot','manda a bola para fora.');
    }
    if(elapsed<80)add(outfield,'yellow','recebe cartão amarelo.');
    const earliest=Math.max(55,elapsed+1);
    if(earliest<=89&&rng()<.18*(90-elapsed)/90){
      const sentOffAt=earliest+Math.floor(rng()*(90-earliest));
      const eligible=outfield.filter(player=>!events.some(event=>event.club===club&&(event.playerId===player.id||event.assistId===player.id)&&event.minute>=sentOffAt));
      if(eligible.length)add(eligible,'red','recebe cartão vermelho.',sentOffAt);
    }
  }
  return events.sort((a,b)=>a.minute-b.minute);
}
function scorers(state){
  const totals=new Map();
  let missing=0;
  for(const match of state.rounds.flat()){
    const goals=(match.events||[]).filter(event=>event.goal&&event.player);
    missing+=match.hg+match.ag-goals.length;
    for(const goal of goals){
      const key=goal.club+':'+(goal.playerId??goal.player);
      const record=totals.get(key)||{club:goal.club,player:goal.player,goals:0};
      record.goals++;
      totals.set(key,record);
    }
  }
  return {missing,rows:[...totals.values()].sort((a,b)=>b.goals-a.goals||a.player.localeCompare(b.player,'pt-BR'))};
}
export function assistLeaders(state){
  const totals=new Map();
  for(const match of state.rounds.flat()){
    for(const event of match.events||[]){
      if(!event.goal||event.assistId==null||event.assistId===event.playerId)continue;
      const player=event.assistPlayer??roster[event.club]?.find(candidate=>candidate.id===event.assistId)?.name;
      if(!player)continue;
      const key=event.club+':'+event.assistId;
      const record=totals.get(key)||{club:event.club,player,assists:0};
      record.assists++;
      totals.set(key,record);
    }
  }
  return [...totals.values()].sort((a,b)=>b.assists-a.assists||a.player.localeCompare(b.player,'pt-BR'));
}
function prepareLiveSettings(state,live,speed){
  live.speed=speed;
  live.lineup??=[...state.lineup];
  live.formation??=state.formation;
  live.tactic??=state.tactic;
  live.subbedOut??=[];
  live.half??=live.minute>=45?2:1;
  live.added??=0;
  live.stoppage??=[0,0];
  live.incidents??=[];
}
function updateRemaining(state,rng=Math.random){
  const live=state.live;
  if(live.minute>=89)return;
  const match=matchForClub(live.matches,state.club);
  const played=live.events.filter(event=>event.minute<=live.minute);
  const rest=simulateScore(state,match.h,match.a,rng,live.lineup,live.tactic,live.minute,played);
  const events=makeEvents(state,rest,rng,live.lineup,live.minute,played);
  live.events=[...played,...events];
  match.events=live.events;
  match.hg=rest.hg+played.filter(event=>event.club===match.h&&event.goal).length;
  match.ag=rest.ag+played.filter(event=>event.club===match.a&&event.goal).length;
}
function reserves(state,live,player){
  if(!player||live.subbedOut.length>=substitutionLimit)return [];
  const role=slots(live.formation||state.formation)[live.lineup.indexOf(player.id)];
  const unavailable=playerAvailability(state.club,state.rounds);
  const removed=dismissed(state.club,live.events.filter(event=>event.minute<=live.minute));
  return roster[state.club].filter(candidate=>samePlayerGroup(candidate,role)&&!unavailable.has(candidate.id)&&
    !live.lineup.includes(candidate.id)&&!live.subbedOut.includes(candidate.id)&&!removed.has(candidate.id));
}
function planIncidents(state,rng){
  const incidents=[];
  if(rng()<.22)incidents.push({type:'injury',minute:12+Math.floor(rng()*70)});
  for(const club of [state.club,null]){
    if(rng()<.40)incidents.push({type:'penalty',club,minute:9+Math.floor(rng()*76)});
  }
  return incidents.sort((a,b)=>a.minute-b.minute);
}
function activePlayers(state,live){
  const reds=dismissed(state.club,live.events.filter(event=>event.minute<=live.minute));
  return roster[state.club].filter(player=>live.lineup.includes(player.id)&&!reds.has(player.id));
}
function playAddedMinute(state,live,rng=Math.random){
  for(const match of live.matches){
    const events=match===matchForClub(live.matches,state.club)?live.events:match.events;
    if(!events)continue;
    const rates=matchRates(state,match.h,match.a,live.lineup,live.tactic,events);
    for(const [index,club] of [match.h,match.a].entries()){
      if(rng()>=rates[index]/90)continue;
      const formation=club===state.club?live.formation:clubDefaults[club].formation;
      const lineup=club===state.club?live.lineup:availableLineup(state,club,formation);
      const reds=dismissed(club,events);
      const players=roster[club].filter(player=>lineup.includes(player.id)&&!reds.has(player.id)&&player.roles[0]!=='GOL');
      const attackers=players.filter(player=>attackRoles.includes(slots(formation)[lineup.indexOf(player.id)]));
      const eligible=attackers.length?attackers:players;
      if(!eligible.length)continue;
      const player=eligible[Math.floor(rng()*eligible.length)];
      events.push({minute:live.minute,added:live.added,club,goal:true,type:'goal',
        playerId:player.id,player:player.name,action:'marca nos acréscimos!'});
      openPlayAssist(events.at(-1),players,rng);
      match[index===0?'hg':'ag']++;
    }
  }
}
function matchStats(state,match,live,rng=Math.random){
  const home=sideProfile(state,match.h,live.lineup,match.events);
  const away=sideProfile(state,match.a,live.lineup,match.events);
  const homePossession=Math.round(Math.max(32,Math.min(68,51+(home.midfield-away.midfield)*1.25+(rng()-.5)*8)));
  const side=(club,scored,possession)=>{
    const events=match.events.filter(event=>event.club===club);
    const yellow=events.filter(event=>event.type==='yellow').length;
    const red=events.filter(event=>event.type==='red').length;
    const saves=events.filter(event=>event.type==='shot'&&event.action.includes('goleiro defende')).length;
    const misses=events.filter(event=>event.type==='shot'&&!event.action.includes('goleiro defende')).length;
    const onTarget=scored+saves+Math.floor(rng()*4);
    return {possession,onTarget,shots:onTarget+misses+2+Math.floor(rng()*6),
      fouls:yellow+red+5+Math.floor(rng()*10),corners:Math.max(events.filter(event=>event.type==='corner'||event.setPiece==='corner').length,1+Math.floor(rng()*7)),yellow,red};
  };
  return [side(match.h,match.hg,homePossession),side(match.a,match.ag,100-homePossession)];
}
function createLiveMatch(state,speed,rng=Math.random){
  if(state.live)return;
  const next=scheduleFor(state)[state.rounds.length];
  if(!next)return;
  const lineup=availableLineup(state,state.club,state.formation,state.lineup);
  if(lineup.includes(null))return;
  const matches=next.map(([h,a])=>simulateScore(state,h,a,rng,lineup));
  for(const match of matches)match.events=makeEvents(state,match,rng,lineup);
  const match=matchForClub(matches,state.club);
  return {matches,events:match.events,minute:0,speed,lineup,tactic:state.tactic,subbedOut:[],half:1,added:0,stoppage:[0,0],incidents:planIncidents(state,rng)};
}

export function penaltyOutcome(player,rng=Math.random,traits={}){
  const goal=rng()<Math.max(.55,Math.min(.91,.75+(player.level-75)/100+
    (traits.taker?.includes('penalty')?.07:0)-(traits.keeper?.includes('penaltySave')?.06:0)));
  return {goal,outcome:goal?'GOOOOL!':rng()<.55?'GOLEIRO PEGOU!':'PRA FORA!'};
}

export { substitutionLimit, tactics, scheduleFor, slots, isRecommended, samePlayerGroup,
  positionLevel, fitLineup, defaultLineup, playerAvailability, availableLineup, pointsTable,
  dismissed, sideProfile, matchRates, simulateScore, makeEvents, scorers, prepareLiveSettings,
  updateRemaining, reserves, activePlayers, playAddedMinute, matchStats, createLiveMatch };
