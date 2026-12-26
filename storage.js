import { clubs, roster } from './roster.js?v=1.17';
import { slots, playerAvailability, samePlayerGroup, positionLevel, fitLineup } from './engine.js?v=1.17';

const saveKey='futiba-careers-v2';
const legacySaveKey='futiba-elencos-2026-v1';

export function readCareers(browser){
  let collection={active:null,speed:1,careers:[]};
  try{
    const current=JSON.parse(browser.localStorage.getItem(saveKey));
    if(current&&Array.isArray(current.careers))collection=current;
    else{
      const legacy=JSON.parse(browser.localStorage.getItem(legacySaveKey));
      if(legacy&&clubs[legacy.club]){
        collection={active:'legacy',speed:legacy.live?.speed||1,
          careers:[{id:'legacy',name:'Carreira '+clubs[legacy.club].name,state:legacy}]};
      }
    }
  }catch{}
  return collection;
}

export function writeCareers(browser,collection){
  try{browser.localStorage.setItem(saveKey,JSON.stringify(collection));return true;}
  catch{return false;}
}

export function repairRosterSaves(collection){
  const invalidId=206;
  let changed=false;
  for(const career of collection.careers){
    const savedState=career.state;
    if(savedState.rosterRevision===1)continue;
    savedState.rosterRevision=1;
    changed=true;
    const replaceInLineup=(lineup,formation)=>{
      const index=lineup.indexOf(invalidId);
      if(index<0)return null;
      const role=slots(formation)[index];
      const unavailable=playerAvailability(0,savedState.rounds);
      const cover=savedState.roundCovers?.[invalidId];
      const replacements=roster[0].filter(player=>!lineup.includes(player.id)&&samePlayerGroup(player,role)&&!unavailable.has(player.id));
      const candidate=replacements.find(player=>player.id===cover)||
        replacements.sort((a,b)=>positionLevel(b,role)-positionLevel(a,role))[0];
      lineup[index]=candidate?.id??null;
      return candidate??null;
    };
    if(savedState.club===0)replaceInLineup(savedState.lineup,savedState.formation);
    if(savedState.roundCovers){
      if(savedState.club===0)delete savedState.roundCovers[invalidId];
      if(savedState.club===0)for(const [id,cover] of Object.entries(savedState.roundCovers)){
        if(cover===invalidId)delete savedState.roundCovers[id];
      }
    }
    const live=savedState.live;
    if(!live)continue;
    let replacement=null;
    if(savedState.club===0&&live.lineup){
      replacement=replaceInLineup(live.lineup,live.formation||savedState.formation);
      if(live.decision?.playerId===invalidId){
        if(replacement)live.decision.playerId=replacement.id;
        else delete live.decision;
      }
    }
    const fixEvents=events=>{
      for(const event of events||[]){
        if(event.club!==0||event.playerId!==invalidId||event.minute<=live.minute)continue;
        if(replacement){
          event.playerId=replacement.id;
          event.player=replacement.name;
        }else{
          delete event.playerId;
          delete event.player;
          event.text=event.goal?'Gol do Cruzeiro.':'Lance do Cruzeiro.';
        }
      }
    };
    fixEvents(live.events);
    for(const match of live.matches)fixEvents(match.events);
  }
  return changed;
}
export function restorePositions(state){
  if(!state||state.positionSchema===1)return false;
  state.lineup=fitLineup(state.club,state.formation,state.lineup);
  if(state.live?.lineup)state.live.lineup=fitLineup(state.club,state.formation,state.live.lineup);
  state.positionSchema=1;
  return true;
}
