import { playerProfile } from './profiles.js?v=1.27';
import { clubs, roster, formations, clubDefaults } from './roster.js?v=1.27';
import { defaultLineup, availableLineup, slots, playerAvailability, updateRemaining, reserves,
  dismissed, samePlayerGroup, activePlayers, playAddedMinute, matchStats, matchForClub, fitLineup,
  prepareLiveSettings, createLiveMatch, penaltyOutcome, recordAppearances } from './engine.js?v=1.31';
import { readCareers, writeCareers, repairRosterSaves, restorePositions } from './storage.js?v=1.27';
import { createView, clockLabel } from './view.js?v=1.32';

import { createMatchAudio } from './match-audio.js?v=1.23';

const app=document.querySelector('#app');
const collection=readCareers(window);
const sound=createMatchAudio(collection.sound!==false);
let state, page='home', quick=false, homeDialog=null;
let tab='elenco', saved=true, timer, selectedSlot=0, swapFrom=null, deleteCareerId=null, previousScreen='';
let previewClub=null, profilePlayer=null, menuOpen=false, rankingTab='goals';

function save(){
  if(!quick)saved=writeCareers(window,collection);
}
function currentView(){
  return createView(app,{state,collection,tab,saved,selectedSlot,deleteCareerId,profilePlayer,menuOpen,rankingTab,page,quick,homeDialog,previewClub,swapFrom});
}
function goHome(){
  sound.stop();
  clearTimeout(timer);
  state=undefined;
  page='home';
  quick=false;
  previewClub=null;
  profilePlayer=null;

  swapFrom=null;
  menuOpen=false;
  deleteCareerId=null;
  homeDialog=null;
  render();
}
function openHome(){
  if(quick&&(state.rounds.length||state.live)){
    clearTimeout(timer);
    homeDialog='leave';
    render();
  }else goHome();
}
function closeHomeDialog(){
  const dialog=homeDialog;
  homeDialog=null;
  render();
  const action={settings:'settings',pro:'pro',leave:'home'}[dialog];
  app.querySelector('[data-action="'+action+'"]')?.focus({preventScroll:true});
  if(dialog==='leave'||dialog==='settings')scheduleTick();
}
function updateSpeed(speed){
  if(![1,2,4,8].includes(speed))return;
  collection.speed=speed;
  writeCareers(window,collection);
}
function beginMatch(){
  if(page!=='game'||state.live)return;
  const live=createLiveMatch(state,collection.speed);
  if(!live)return;
  swapFrom=null;
  state.live=live;
  sound.play('whistle');
  save();render();scheduleTick();
}
function loadCareer(id){
  const career=collection.careers.find(item=>item.id===id);
  if(!career)return;
  page='game';
  quick=false;
  collection.active=id;
  state=career.state;
  menuOpen=false;rankingTab='goals';
  tab='elenco';selectedSlot=0;swapFrom=null;
  restorePositions(state);save();render();scheduleTick();
}
function preview(club){
  if(!clubs[club]||page!=='clubs')return;
  previewClub=club;
  profilePlayer=null;
  render();
}
function closePreview(){
  const club=previewClub;
  previewClub=null;
  profilePlayer=null;
  render();
  app.querySelector('[data-club="'+club+'"]')?.focus({preventScroll:true});
}
function start(){
  if(previewClub===null||page!=='clubs')return;
  const club=previewClub;
  previewClub=null;
  profilePlayer=null;
  state={club,league:'eight',positionSchema:1,rosterRevision:1,formation:clubDefaults[club].formation,
    tactic:'Equilibrada',lineup:defaultLineup(club),rounds:[]};
  page='game';
  quick=true;
  tab='elenco';selectedSlot=0;swapFrom=null;
  menuOpen=false;rankingTab='goals';
  render();
}
function togglePause(){
  const live=state.live;
  swapFrom=null;
  live.paused=!live.paused;
  if(!live.paused&&live.changed){updateRemaining(state);live.changed=false;}
  save();render();scheduleTick();
  document.querySelector('[data-action="pause"]').focus();
}
function pickSlot(target){
  const live=state.live;
  if(live&&!live.paused&&!live.interval)return;
  const lineup=live?.lineup||availableLineup(state,state.club,state.formation,state.lineup);
  const roles=slots(live?.formation||state.formation);
  const removed=live?dismissed(state.club,live.events.filter(event=>event.minute<=live.minute)):new Set();
  const active=index=>lineup[index]!=null&&!removed.has(lineup[index]);
  const canSwap=swapFrom!==null&&target!==swapFrom&&
    (roles[target]==='GOL')===(roles[swapFrom]==='GOL')&&
    (live?active(target)||active(swapFrom):active(target)&&active(swapFrom));
  if(canSwap){
    if(live){
      [live.lineup[target],live.lineup[swapFrom]]=[live.lineup[swapFrom],live.lineup[target]];
      live.changed=true;
    }else{
      state.roundCovers??={};
      const unavailable=playerAvailability(state.club,state.rounds);
      for(const index of [target,swapFrom]){
        if(unavailable.has(state.lineup[index]))state.roundCovers[state.lineup[index]]=lineup[index];
      }
      [state.lineup[target],state.lineup[swapFrom]]=[state.lineup[swapFrom],state.lineup[target]];
    }
    swapFrom=null;
    save();
  }
  else swapFrom=swapFrom===target?null:target;
  selectedSlot=target;
  render();
  focusPitchMarker();
}
function pickReserve(id){
  if(swapFrom===null)return;
  const index=swapFrom;
  const live=state.live;
  const team=roster[state.club];
  if(live){
    if(!live.paused&&!live.interval)return;
    const outgoing=live.lineup[index];
    const player=team.find(candidate=>candidate.id===outgoing);
    const removed=dismissed(state.club,live.events.filter(event=>event.minute<=live.minute));
    if(removed.has(outgoing)||!reserves(state,live,player).some(candidate=>candidate.id===id))return;
    live.lineup[index]=id;
    live.subbedOut.push(outgoing);
    live.changed=true;
    if(!live.interval)live.stoppage[live.half-1]++;
  }else{
    const lineup=availableLineup(state,state.club,state.formation,state.lineup);
    const player=team.find(candidate=>candidate.id===id);
    const role=slots(state.formation)[index];
    const unavailable=playerAvailability(state.club,state.rounds);
    if(!player||!samePlayerGroup(player,role)||unavailable.has(id)||lineup.includes(id))return;
    const starter=state.lineup[index];
    if(unavailable.has(starter)){
      state.roundCovers??={};
      state.roundCovers[starter]=id;
    }else state.lineup[index]=id;
  }
  swapFrom=null;
  selectedSlot=index;
  save();render();focusPitchMarker();
}
function stopForIncident(rng=Math.random){
  const live=state.live;
  const entry=live.incidents.find(event=>!event.done&&event.minute===live.minute);
  if(!entry)return false;
  entry.done=true;
  const players=activePlayers(state,live);
  const club=entry.club===null?[matchForClub(live.matches,state.club).h,matchForClub(live.matches,state.club).a].find(id=>id!==state.club):state.club;
  if(entry.type==='injury'){
    const eligible=players.filter(player=>reserves(state,live,player).length||player.roles[0]!=='GOL');
    if(!eligible.length)return stopForIncident(rng);
    const player=eligible[Math.floor(rng()*eligible.length)];
    const recoveryRoll=rng();
    const outGames=recoveryRoll<.55?0:recoveryRoll<.82?1:recoveryRoll<.95?2:3;
    const recovery=outGames?' Fica fora por '+outGames+(outGames===1?' rodada.':' rodadas.'):'';
    const forcedOff=!reserves(state,live,player).length;
    live.events.push({minute:live.minute,club,type:'injury',player:player.name,playerId:player.id,outGames,forcedOff,
      action:'se machuca e precisa sair.'+recovery+(forcedOff?' O time fica com um a menos.':'')});
    sound.play('injury');
    live.stoppage[live.half-1]+=2;
    if(forcedOff){
      updateRemaining(state);
      return false;
    }
    live.decision={type:'injury',playerId:player.id};
  }else{
    live.events.push({minute:live.minute,club,type:'penalty',text:'Pênalti marcado!'});
    sound.play('penalty');
    live.stoppage[live.half-1]++;
    if(club!==state.club){
      const lineup=availableLineup(state,club,clubDefaults[club].formation);
      const reds=dismissed(club,live.events.filter(event=>event.minute<=live.minute));
      const taker=roster[club].filter(player=>lineup.includes(player.id)&&!reds.has(player.id)&&player.roles.includes('ATA'))
        .sort((a,b)=>b.level-a.level)[0]||roster[club].find(player=>lineup.includes(player.id)&&!reds.has(player.id));
      takePenalty(taker,club,rng);
      return true;
    }
    live.decision={type:'penalty'};
  }
  save();render();

  return true;
}
function takePenalty(player,club,rng=Math.random){
  const live=state.live;
  const match=matchForClub(live.matches,state.club);
  const opposing=club===match.h?match.a:match.h;
  const lineup=opposing===state.club?live.lineup:availableLineup(state,opposing,clubDefaults[opposing].formation);
  const reds=dismissed(opposing,live.events.filter(event=>event.minute<=live.minute));
  const goalkeeper=roster[opposing].find(candidate=>candidate.roles[0]==='GOL'&&lineup.includes(candidate.id)&&!reds.has(candidate.id));
  const traits={taker:playerProfile(club,player).traits,keeper:goalkeeper&&playerProfile(opposing,goalkeeper).traits};
  live.penaltyDrama={club,playerId:player.id,player:player.name,
    ...penaltyOutcome(player,rng,traits),started:Date.now()};
  delete live.decision;
  save();render();scheduleTick();
}
function advancePenaltyDrama(){
  const live=state.live;
  const drama=live?.penaltyDrama;
  if(!drama)return;
  if(Date.now()-drama.started<3000){render();scheduleTick();return;}
  const {club,player,playerId,goal,outcome}=drama;
  const match=matchForClub(live.matches,state.club);
  live.events.push({minute:live.minute,club,type:goal?'goal':'penalty',goal,player,playerId,
    action:goal?'converte o pênalti!':outcome==='GOLEIRO PEGOU!'?'cobra, mas o goleiro pega!':'manda o pênalti pra fora!'});
  if(goal){
    match[club===match.h?'hg':'ag']++;
    sound.play('goal');
  }
  match.events=live.events;
  delete live.penaltyDrama;
  if(stopForIncident())return;
  save();render();scheduleTick();
}
function resolveDecision(value){
  const live=state.live, decision=live?.decision;
  if(value===''||!decision)return;
  const id=Number(value);
  if(decision.type==='injury'){
    const injured=roster[state.club].find(player=>player.id===decision.playerId);
    if(!reserves(state,live,injured).some(player=>player.id===id))return;
    live.lineup[live.lineup.indexOf(injured.id)]=id;
    live.subbedOut.push(injured.id);
    live.stoppage[live.half-1]++;
    updateRemaining(state);
  }else{
    const player=activePlayers(state,live).find(candidate=>candidate.id===id);
    if(!player)return;
    takePenalty(player,state.club);
    return;
  }
  delete live.decision;
  if(stopForIncident())return;
  save();render();scheduleTick();
  document.querySelector('[data-action="pause"]').focus();
}
function resumeSecondHalf(){
  const live=state.live;
  swapFrom=null;
  live.half=2;
  live.added=0;
  live.interval=false;
  sound.play('whistle');
  live.paused=false;
  if(live.changed){updateRemaining(state);live.changed=false;}
  save();render();scheduleTick();
  document.querySelector('[data-action="pause"]').focus();
}
function scheduleTick(){
  clearTimeout(timer);
  const live=state?.live;
  if(live?.penaltyDrama){
    const elapsed=Math.max(0,Date.now()-live.penaltyDrama.started);
    timer=setTimeout(advancePenaltyDrama,elapsed>=3000?0:1000-elapsed%1000);
  }else if(live&&!live.paused&&!live.interval&&!live.decision)timer=setTimeout(advanceClock,450/live.speed);
}
function advanceClock(){
  const live=state.live;
  if(!live||live.paused||live.interval||live.decision||live.penaltyDrama)return;
  const limit=live.half*45;
  if(live.minute===limit){
    const allowance=(live.half===1?1:2)+live.stoppage[live.half-1];
    if(live.added>=allowance){
      if(live.half===2){finishMatch();return;}
      live.interval=true;
      sound.play('whistle');
      save();render();
      document.querySelector('[data-action="second-half"]').focus();
      return;
    }
    live.added++;
    const eventsBefore=live.events.length;
    playAddedMinute(state,live);
    if(live.events.length>eventsBefore)sound.play('goal');
  }else{
    live.minute++;
    const events=live.events.filter(event=>event.minute===live.minute);
    if(events.some(event=>event.type==='goal'))sound.play('goal');
    if(events.some(event=>event.type==='red')){
      sound.play('red');
      updateRemaining(state);
    }
    if(stopForIncident())return;
  }
  save();
  document.querySelector('#live-minute').textContent=clockLabel(live);
  currentView().updateLiveEvents();
  scheduleTick();
}
function finishMatch(){
  if(!state.live)return;
  sound.play('whistle');
  clearTimeout(timer);
  if(state.live.changed)updateRemaining(state);
  const played=matchForClub(state.live.matches,state.club);
  played.events=state.live.events;
  played.stats=matchStats(state,played,state.live);
  recordAppearances(state,state.live);
  state.rounds.push(state.live.matches);
  state.showResult=true;
  delete state.roundCovers;
  swapFrom=null;
  delete state.live;
  save();render();
  document.querySelector('#final-heading')?.focus({preventScroll:true});
}
function render(){
  const screen=page!=='game'?page:
    state.live?(state.live.interval?'intervalo':state.live.paused?'pausa':'jogo'):
    state.showResult?'resultado':tab;
  if(state?.live)prepareLiveSettings(state,state.live,collection.speed);
  const previewScroll=app.querySelector('.preview-roster')?.scrollTop??0;
  currentView().renderScreen();
  if(screen!==previousScreen){
    previousScreen=screen;
    window.scrollTo(0,0);
  }
  const dialog=app.querySelector(homeDialog?'#home-dialog-title':'.game-modal')?.closest('dialog');
  dialog?.showModal();
  const previewRoster=dialog?.querySelector('.preview-roster');
  if(previewRoster){
    previewRoster.scrollTop=previewScroll;
    app.querySelector('.squad-modal')?.showModal();
  }
}
function focusPitchMarker(){app.querySelector('[data-pitch="'+selectedSlot+'"]')?.focus({preventScroll:true});}
app.addEventListener('click',event=>{
  if(event.target.matches?.('.career-drawer')){
    const {left,right,top,bottom}=event.target.getBoundingClientRect();
    if(event.clientX<left||event.clientX>right||event.clientY<top||event.clientY>bottom)closeMenu();
    return;
  }
  const b=event.target.closest('button'); if(!b)return;
  if(b.dataset.action==='quick'||b.dataset.career!==undefined||['begin','second-half','pause','confirm-incident'].includes(b.dataset.action))sound.unlock();
  if(b.dataset.club!==undefined)preview(Number(b.dataset.club));
  if(b.dataset.action==='close-preview')closePreview();
  if(b.dataset.action==='start-league'){start();app.querySelector('.menu-trigger')?.focus({preventScroll:true});}
  if(b.dataset.career!==undefined)loadCareer(b.dataset.career);
  if(b.dataset.deleteCareer!==undefined){deleteCareerId=b.dataset.deleteCareer;render();}
  if(b.dataset.action==='confirm-incident')resolveDecision(app.querySelector('#incident-choice').value);
  if(b.dataset.action==='cancel-delete'){deleteCareerId=null;render();}
  if(b.dataset.action==='confirm-delete'&&deleteCareerId!==null&&!state){
    collection.careers=collection.careers.filter(career=>career.id!==deleteCareerId);
    deleteCareerId=null;save();render();
  }
  if(b.dataset.action==='home'||b.dataset.action==='switch')openHome();
  if(b.dataset.action==='quick'){page='clubs';render();}
  if(b.dataset.action==='careers'){page='saves';render();}
  if(['settings','pro'].includes(b.dataset.action)){
    if(b.dataset.action==='settings')clearTimeout(timer);
    homeDialog=b.dataset.action;
    render();
  }
  if(b.dataset.action==='close-home-dialog')closeHomeDialog();
  if(b.dataset.action==='leave-quick')goHome();
  if(b.dataset.profile!==undefined){profilePlayer=Number(b.dataset.profile);render();}
  if(b.dataset.action==='close-profile')closeProfile();
  if(b.dataset.action==='open-menu'){menuOpen=true;render();}
  if(b.dataset.action==='close-menu')closeMenu();
  if(b.dataset.tab){tab=b.dataset.tab;closeMenu();}
  if(b.dataset.ranking)selectRanking(b.dataset.ranking);
  if(b.dataset.pitch!==undefined)pickSlot(Number(b.dataset.pitch));
  if(b.dataset.reserve!==undefined)pickReserve(Number(b.dataset.reserve));

  if(b.dataset.action==='begin'){beginMatch();document.querySelector('[data-action="pause"]')?.focus({preventScroll:true});}
  if(b.dataset.action==='pause')togglePause();
  if(b.dataset.action==='next'){state.showResult=false;tab='elenco';save();render();app.querySelector('.menu-trigger')?.focus({preventScroll:true});}
  if(b.dataset.action==='second-half')resumeSecondHalf();
  if(b.dataset.action==='replay'){goHome();page='clubs';render();}
});
function closeMenu(){
  menuOpen=false;
  render();
  app.querySelector('.menu-trigger')?.focus({preventScroll:true});
}
function selectRanking(key){
  rankingTab=key;
  render();
  app.querySelector('[aria-selected="true"]')?.focus({preventScroll:true});
}
app.addEventListener('keydown',event=>{
  if(!event.target.dataset.ranking)return;
  const key={ArrowLeft:rankingTab==='goals'?'assists':'goals',ArrowRight:rankingTab==='goals'?'assists':'goals',
    Home:'goals',End:'assists'}[event.key];
  if(!key)return;
  event.preventDefault();
  selectRanking(key);
});
function closeProfile(){
  const id=profilePlayer;
  profilePlayer=null;
  render();
  app.querySelector('[data-profile="'+id+'"]')?.focus({preventScroll:true});
}
app.addEventListener('cancel',event=>{
  if(event.target.matches('.game-modal')){
    event.preventDefault();
    if(homeDialog){closeHomeDialog();return;}
    if(menuOpen)closeMenu();
    if(profilePlayer!==null){closeProfile();return;}
    if(previewClub!==null){closePreview();return;}
    if(deleteCareerId!==null){deleteCareerId=null;render();}
  }
},true);
app.addEventListener('change',event=>{
  const select=event.target;
  if(select.id==='match-sound'){
    collection.sound=select.checked;
    sound.setEnabled(collection.sound);
    writeCareers(window,collection);
    return;
  }
  if(select.id==='incident-choice'){app.querySelector('[data-action="confirm-incident"]').disabled=select.value==='';return;}
  if(select.dataset.setPiece){
    state.setPieces??={};
    state.setPieces[select.dataset.setPiece]=select.value===''?null:Number(select.value);
    save();return;
  }
  if(select.id==='default-speed'){updateSpeed(Number(select.value));return;}
  if(select.id==='speed'){state.live.speed=Number(select.value);updateSpeed(state.live.speed);save();scheduleTick();return;}
  if(select.id==='live-tactic'||select.id==='live-formation'){
    const live=state.live;
    if(!live||(!live.paused&&!live.interval))return;
    if(select.id==='live-tactic'){
      live.tactic=select.value;
    }else{
      if(!formations[select.value])return;
      swapFrom=null;
      live.formation=select.value;
      const removed=dismissed(state.club,live.events.filter(event=>event.minute<=live.minute));
      const formerLineup=live.lineup;
      const markers=formerLineup.filter(id=>removed.has(id));
      live.lineup=fitLineup(state.club,live.formation,formerLineup.filter(id=>!removed.has(id)));
      live.lineup=live.lineup.map(id=>id??markers.shift()??null);
    }
    swapFrom=null;
    live.changed=true;
    const expanded=app.querySelector('details')?.open;
    save();render();
    if(expanded)app.querySelector('details').open=true;
    focusPitchMarker();
    return;
  }
  if(select.id==='formation'){
    swapFrom=null;
    state.formation=select.value;
    state.lineup=fitLineup(state.club,state.formation,state.lineup);
  }
  if(select.id==='tactic')state.tactic=select.value;
  save();render();
});

const repaired=repairRosterSaves(collection);
if(repaired)save();
render();
