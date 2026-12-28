import { playerProfile } from './profiles.js?v=1.27';
import { renderSquad, renderSquadPreview, stars, traitIcons, traitLabels } from './squad-view.js?v=1.28';
import { clubs, roster, formations } from './roster.js?v=1.27';
import { substitutionLimit, tactics, slots, isRecommended, positionLevel, playerAvailability,
  samePlayerGroup, dismissed, reserves, scheduleFor, pointsTable, sideProfile, availableLineup,
  scorers, assistLeaders, activePlayers, matchForClub } from './engine.js?v=1.31';

export function clockLabel(live){
  return live.minute+(live.added?'+'+live.added:'')+'′';
}

export function createView(app,{state,collection,tab,saved,selectedSlot,deleteCareerId,profilePlayer,menuOpen,rankingTab,page,quick,homeDialog,previewClub,swapFrom}){
  function escapeText(value){
    return String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  }
  function playerOptions(players,role,active){
    const group=(label,recommended)=>{
      const list=players.filter(player=>isRecommended(player,role)===recommended)
        .sort((a,b)=>positionLevel(b,role)-positionLevel(a,role));
      return list.length?'<optgroup label="'+label+'">'+list.map(player=>
        option(player.id,player.name+' · '+player.roles.join('/')+' · '+positionLevel(player,role),active)
      ).join('')+'</optgroup>':'';
    };
    return group('Recomendados para '+role,true)+group('Fora de posição',false);
  }
  function shortName(player){
    return player?.name||'Sem jogador';
  }
  function pitchField(lineup,expelled=new Set(),formation=state.formation){
    const roles=slots(formation);
    const team=roster[state.club];
    let index=roles.length;
    const field=formations[formation].slice().reverse().map(line=>{
      index-=line.length;
      const markers=line.map((_,i)=>index+i).reverse().map(slot=>{
        const player=team.find(candidate=>candidate.id===lineup[slot]);
        const profile=player&&playerProfile(state.club,player);
        const traits=profile?.traits||[];
        const fit=player&&isRecommended(player,roles[slot]);
        const red=expelled.has(lineup[slot]);
        const injured=state.live?.events.some(event=>event.forcedOff&&event.playerId===lineup[slot]&&event.club===state.club);
        return '<button class="pitch-player'+(red?' blocked':player&&!fit?' out-of-position':'')+'" data-pitch="'+slot+'" aria-pressed="'+(slot===swapFrom)+'"'+(traits.length?' title="'+escapeText(traitLabels(traits))+'"':'')+'>'+
          '<span class="pitch-role">'+roles[slot]+(player&&!fit&&!red?' ⚠':'')+'</span><strong>'+
          shortName(player)+'</strong><small>'+(red?(injured?'Contundido':'🟥 Expulso'):player?positionLevel(player,roles[slot]):'—')+'</small><span class="pitch-profile">'+(profile&&!red?stars(profile.stars)+traitIcons(traits):'')+'</span></button>';
      }).join('');
      return '<div class="pitch-line">'+markers+'</div>';
    }).join('');
    const selected=team.find(player=>player.id===lineup[selectedSlot]);
    const profile=selected&&playerProfile(state.club,selected);
    const caption=profile?.traits.length?'<p class="pitch-attributes"><strong>'+escapeText(selected.name)+'</strong> · '+traitLabels(profile.traits)+'</p>':'';
    const help=expelled.size?'Toque no card vermelho e em um jogador de linha para ocupar a vaga.':'Toque em dois jogadores para trocar as posições. Para usar o banco, selecione um jogador.';
    return '<p class="pitch-help"><small>'+help+'</small></p><div class="pitch" aria-label="Campo de escalação">'+field+'</div>'+caption;
  }
  const benchRoles=['GOL','LD','LE','ZAG','VOL','MC','ME','MD','MEI','PE','PD','ATA'];
  function bench(lineup,formation,live,removed=new Set()){
    const role=swapFrom===null?null:slots(formation)[swapFrom];
    const outgoing=swapFrom===null?null:roster[state.club].find(p=>p.id===lineup[swapFrom]);
    const unavailable=playerAvailability(state.club,state.rounds);
    const pool=roster[state.club].filter(player=>!lineup.includes(player.id)&&!unavailable.has(player.id)&&
      !live?.subbedOut.includes(player.id)&&!removed.has(player.id))
      .sort((a,b)=>benchRoles.indexOf(a.roles[0])-benchRoles.indexOf(b.roles[0])||b.level-a.level||
        a.name.localeCompare(b.name,'pt-BR'));
    const limit=live&&live.subbedOut.length>=substitutionLimit;
    const ready=role&&!limit&&(live?outgoing&&!removed.has(outgoing.id):true);
    const cards=pool.map(player=>{
      const fits=ready&&samePlayerGroup(player,role);
      const recommended=fits&&isRecommended(player,role);
      const profile=playerProfile(state.club,player);
      return '<button class="pitch-player reserve-card'+(recommended?' recommended':'')+'" data-reserve="'+player.id+'"'+
        (!fits?' disabled':'')+' aria-label="'+escapeText(player.name)+' · '+player.roles[0]+' · Overall '+player.level+
        (recommended?' · Recomendado':'')+(profile.traits.length?' · '+escapeText(traitLabels(profile.traits)):'')+'">'+
        '<span class="pitch-role">'+player.roles[0]+'</span><strong>'+escapeText(player.name)+'</strong><small>'+player.level+
        '</small><span class="pitch-profile">'+stars(profile.stars)+traitIcons(profile.traits)+'</span></button>';
    }).join('');
    const help=limit?'Limite de substituições atingido':ready?'Escolha quem entra no lugar de '+escapeText(outgoing?.name||'quem saiu'):
      'Toque em um jogador do campinho para escolher quem sai.';
    return '<div class="bench"><h3>Banco de reservas'+(live?' <small>· '+live.subbedOut.length+'/'+substitutionLimit+' substituições</small>':'')+
      '</h3><p class="bench-help">'+help+'</p><div class="bench-cards">'+cards+'</div></div>';
  }
  function pitchLineup(lineup){
    const team=roster[state.club];
    const unavailable=playerAvailability(state.club,state.rounds);
    const absences=[...unavailable].map(([id,reason])=>'<li><strong>'+team.find(player=>player.id===id).name+
      '</strong> · '+reason+'</li>').join('');
    return pitchField(lineup)+bench(lineup,state.formation)+
      (absences?'<details class="absences"><summary>Desfalques · '+unavailable.size+'</summary><ul>'+absences+'</ul></details>':'');
  }
  function formatOverall(value){return String(Math.round(value));}
  function overallMarkup(club,value,id,rank){
    const label=rank?'<div class="ranked-club"><small aria-label="'+rank+'º na classificação">'+rank+'º</small>'+crest(club)+'<strong>'+clubs[club].name+'</strong></div>':clubLabel(club);
    return label+'<small class="club-overall"'+(id?' id="'+id+'"':'')+'>Overall '+formatOverall(value)+'</small>';
  }
  function renderTacticalPause(live){
    const reds=dismissed(state.club,live.events.filter(event=>event.minute<=live.minute));
    return '<section class="setup-plan"><h2>'+(live.interval?'Intervalo':'Pausa tática')+'</h2>'+
      tacticFields(live.formation,live.tactic,'live-')+'</section>'+
      '<section class="setup-pitch"><h2>Time em campo</h2>'+
      pitchField(live.lineup,reds,live.formation)+bench(live.lineup,live.formation,live,reds)+'</section>';
  }
  function tacticFields(formation,tactic,prefix='',extras=''){
    return '<div class="setup-fields"><div class="row"><label for="'+prefix+'formation">Formação</label><select id="'+prefix+'formation">'+
      Object.keys(formations).map(f=>option(f,f,formation)).join('')+'</select></div>'+
      '<div class="row"><label for="'+prefix+'tactic">Postura</label><select id="'+prefix+'tactic">'+
      Object.keys(tactics).map(t=>option(t,t,tactic)).join('')+'</select></div>'+extras+'</div>';
  }
  function decisionMarkup(live){
    const drama=live.penaltyDrama;
    if(drama){
      const phase=Math.max(0,Math.min(2,Math.floor((Date.now()-drama.started)/1000)));
      const line=[escapeText(drama.player)+' vai pra bola…','Preparou… bateu!',drama.outcome][phase];
      return '<dialog class="game-modal" aria-labelledby="penalty-heading"><h2 id="penalty-heading" tabindex="-1" autofocus>📣 PÊNALTIIII!!</h2><p>'+clubs[drama.club].name+'</p><p class="penalty-moment" data-phase="'+phase+'" role="status">'+line+'</p></dialog>';
    }
    if(!live.decision)return '';
    const injury=live.decision.type==='injury';
    const injured=injury&&roster[state.club].find(player=>player.id===live.decision.playerId);
    const options=injury?reserves(state,live,injured):activePlayers(state,live);
    const label=injury?'Escolha quem entra no lugar de '+injured.name:'Escolha quem cobra o pênalti';
    return '<dialog class="game-modal" aria-labelledby="incident-heading"><h2 id="incident-heading" tabindex="-1" autofocus>'+(injury?'😢 🏥 Jogador contundido':'📣 PÊNALTIIII!!')+'</h2><label for="incident-choice">'+label+'</label>'+
      '<select id="incident-choice" data-decision>'+option('','Selecionar jogador','')+
      (injury?playerOptions(options,slots(live.formation)[live.lineup.indexOf(injured.id)],null):options.map(player=>option(player.id,player.name+' · '+player.level+(playerProfile(state.club,player).traits.includes('penalty')?' · Especialista em pênaltis':''),null)).join(''))+'</select><div class="modal-actions"><button class="primary" data-action="confirm-incident" disabled>'+(injury?'Confirmar substituição':'Cobrar pênalti')+'</button></div></dialog>';
  }
  function renderResult(header,match){
    const ranks=pointsTable(state);
    const position=id=>ranks.findIndex(row=>row.id===id)+1;
    const highlight=(id,side)=>'<div class="summary-team summary-'+side+'">'+
      '<span class="summary-rank" aria-label="'+position(id)+'º na classificação">'+position(id)+'º</span>'+
      '<strong class="summary-name">'+clubs[id].name+'</strong>'+crest(id)+'</div>';
    const summary=id=>{
      const players=new Map();
      for(const event of match.events){
        if(event.club!==id||!(event.goal||event.type==='yellow'||event.type==='red'))continue;
        const name=event.player||'Jogador sem registro';
        const tally=players.get(name)||{goals:0,yellow:0,red:0};
        if(event.goal)tally.goals++;
        if(event.type==='yellow')tally.yellow++;
        if(event.type==='red')tally.red++;
        players.set(name,tally);
      }
      return [...players].sort(([,a],[,b])=>b.goals-a.goals||b.red-a.red||b.yellow-a.yellow)
        .map(([name,tally])=>'<li><strong>'+escapeText(name)+'</strong><span class="event-tally" aria-label="'+
          tally.goals+' gols, '+tally.yellow+' amarelos, '+tally.red+' vermelhos">'+
          '⚽'.repeat(tally.goals)+'🟨'.repeat(tally.yellow)+'🟥'.repeat(tally.red)+'</span></li>').join('')||
          '<li class="summary-empty">Sem gols ou cartões</li>';
    };
    const labels={possession:'Posse de bola',shots:'Finalizações',onTarget:'No alvo',fouls:'Faltas',corners:'Escanteios',yellow:'Amarelos',red:'Vermelhos'};
    const stats=Object.entries(labels).map(([key,label])=>{
      const values=match.stats.map(side=>side[key]+(key==='possession'?'%':''));
      return '<div class="stat-row"><b>'+values[0]+'</b><span>'+label+'</span><b>'+values[1]+'</b></div>';
    }).join('');
    const done=state.rounds.length>=scheduleFor(state).length;
    app.innerHTML=header+'<section class="hero"><h1 id="final-heading" tabindex="-1">Apita o árbitro! Fim de partida</h1>'+
      '<div class="match-row result-teams">'+highlight(match.h,'home')+'<b class="result">'+match.hg+' × '+match.ag+'</b>'+highlight(match.a,'away')+'</div>'+
      '</section><section><h2>Gols e cartões</h2><div class="summary-grid">'+
      [match.h,match.a].map(id=>'<div>'+clubLabel(id)+'<ul>'+summary(id)+'</ul></div>').join('')+'</div></section>'+
      '<section><h2>Estatísticas</h2><div class="stat-row stat-head">'+clubLabel(match.h)+'<span></span>'+clubLabel(match.a)+'</div>'+
      stats+'</section>'+parallelSection(state.rounds.at(-1),true)+'<div class="kickoff"><button class="primary" data-action="next">'+(done?'Ver fim da temporada':'Próxima partida')+'</button></div>';
  }
  function parallelScores(round,finished,minute){
    return round.filter(match=>match!==matchForClub(round,state.club)).map(match=>{
      const score=finished?[match.hg,match.ag]:[match.h,match.a].map(club=>
        (match.events||[]).filter(event=>event.goal&&event.club===club&&event.minute<=minute).length);
      const description=clubs[match.h].name+' '+score[0]+' a '+score[1]+' '+clubs[match.a].name;
      return '<div class="parallel-score" role="group" aria-label="'+description+'">'+crest(match.h)+
        '<b aria-hidden="true">'+score.join(' × ')+'</b>'+crest(match.a)+'</div>';
    }).join('');
  }
  function parallelSection(round,finished,minute){
    if(round.length<2)return '';
    return '<section'+(finished?'':' class="parallel-live-section"')+'><h2>'+(finished?'Resultados da rodada':'Outros jogos da rodada')+'</h2><div class="parallel-scores"'+
      (finished?'':' id="parallel-live" aria-live="polite"')+'>'+parallelScores(round,finished,minute)+'</div></section>';
  }
  function eventLine(event,score){
    const type=event.type||(event.goal?'goal':event.action?.includes('amarelo')?'yellow':'shot');
    const icons={goal:'⚽',yellow:'🟨',red:'🟥',injury:'🩹',penalty:'📣'};
    const icon=icons[type]?'<span class="event-icon" aria-hidden="true">'+icons[type]+'</span> ':'';
    const action=event.action||'';
    let phrase=event.player?'<strong>'+escapeText(event.player)+'</strong> '+escapeText(action):escapeText(event.text||'');
    if(event.goal){
      const intro=event.club===state.club?'GOOOOL!':score.own-score.other>=3?'Sobrou um gol de honra…':'Ih, saiu gol deles.';
      phrase=intro+' '+phrase;
    }else if(type==='red')phrase='Tá na rua! '+phrase;
    else if(type==='shot')phrase=(event.club===state.club?'Olha a chance!':'Lá vêm eles…')+' '+phrase;
    if(event.goal&&event.assistPlayer&&event.setPiece!=='corner')phrase+=' Assistência de '+escapeText(event.assistPlayer)+'.';
    return '<li class="event-'+type+'"><b>'+clockLabel(event)+'</b><span class="event-phrase">'+icon+phrase+'</span>'+crest(event.club).replace('aria-hidden="true"','aria-label="'+clubs[event.club].name+'" role="img"')+'</li>';
  }
  function updateLiveEvents(){
    const {events,minute,matches,half,interval}=state.live;
    const match=matchForClub(matches,state.club);
    const visible=events.filter(event=>event.minute<=minute).sort((a,b)=>a.minute-b.minute||(a.added||0)-(b.added||0));
    for(const club of [match.h,match.a])app.querySelector('#live-overall-'+club).textContent='Overall '+formatOverall(sideProfile(state,club,state.live.lineup,visible).overall);
    const score={own:0,other:0};
    const lines=visible.map(event=>{
      if(event.goal)score[event.club===state.club?'own':'other']++;
      return eventLine(event,score);
    });
    const kickoff='<li>📣 Apitou! A bola está rolando.</li>';
    const breakLine='<li>⏸ Fim do primeiro tempo, professor!</li>';
    if(half===2)lines.splice(visible.filter(event=>event.minute<=45).length,0,breakLine,'<li>📣 Rola a bola de novo!</li>');
    if(interval)lines.push(breakLine);
    app.querySelector('#live-score').textContent=(match.h===state.club?[score.own,score.other]:[score.other,score.own]).join(' × ');
    const feed=app.querySelector('#live-events');
    const markup=lines.reverse().join('')+kickoff;
    if(feed.dataset.markup!==markup){feed.innerHTML=markup;feed.dataset.markup=markup;}
    const parallel=app.querySelector('#parallel-live');
    const scores=parallelScores(matches,false,minute);
    if(parallel&&parallel.dataset.markup!==scores){parallel.innerHTML=scores;parallel.dataset.markup=scores;}
  }
  function renderLive(header){
    const live=state.live;
    const {h,a}=matchForClub(live.matches,state.club);
    const phase=live.interval?'Intervalo':live.half+'º tempo'+(live.paused||live.decision?' · Pausada':'');
    app.innerHTML=header+'<section class="hero live-board" aria-label="Placar da partida">'+
      '<div class="live-match-meta"><small>Rodada '+(state.rounds.length+1)+' · '+phase+'</small>'+
      '<strong id="live-minute">'+clockLabel(live)+'</strong></div>'+
      '<div class="clubs"><div>'+overallMarkup(h,0,'live-overall-'+h)+'</div>'+
      '<b class="score" id="live-score">0 × 0</b><div>'+overallMarkup(a,0,'live-overall-'+a)+'</div></div>'+
      '<div class="match-controls"><label>Velocidade <select id="speed">'+[1,2,4,8].map(speed=>option(speed,speed+'×',state.live.speed)).join('')+
      '</select></label>'+(live.interval?'<button class="primary" data-action="second-half">Começar segundo tempo</button>':
        (live.decision||live.penaltyDrama)?'':'<button class="primary" data-action="pause">'+(live.paused?'Retomar partida':'Pausar partida')+'</button>')+
      '</div></section>'+parallelSection(live.matches,false,live.minute)+decisionMarkup(live)+
      (live.paused||live.interval?renderTacticalPause(live):'')+
      '<section class="live-feed"><h1>Ao vivo</h1><ul class="feed" id="live-events" aria-live="polite"></ul></section>';
    updateLiveEvents();
  }
  const crest=id=>'<span class="badge club-'+id+'" aria-hidden="true">'+clubs[id].short+'</span>';
  const clubLabel=id=>'<span class="club-label">'+crest(id)+'<strong>'+clubs[id].name+'</strong></span>';
  function matchRow(h,a,result){
    return '<div class="match-row">'+clubLabel(h)+'<b class="result">'+
      (result?result.hg+' × '+result.ag:'×')+'</b>'+clubLabel(a)+'</div>';
  }
  const option=(value,label,active)=>'<option value="'+value+'" '+(value===active?'selected':'')+'>'+label+'</option>';
  function standingsTable(rows){
    return '<table><thead><tr><th scope="col">Clube</th><th scope="col">Pts</th><th scope="col">J</th><th scope="col">V</th><th scope="col">E</th><th scope="col">D</th><th scope="col">SG</th></tr></thead><tbody>'+
      rows.map((r,i)=>'<tr class="'+(r.id===state.club?'mine':'')+'"><td><div class="ranking-club"><span>'+(i+1)+'</span>'+clubLabel(r.id)+'</div></td><td><b>'+
      r.p+'</b></td><td>'+r.j+'</td><td>'+r.v+'</td><td>'+r.e+'</td><td>'+r.d+'</td><td>'+(r.gf-r.ga)+'</td></tr>').join('')+'</tbody></table>';
  }
  function seasonSummary(rows){
    const ranking=scorers(state).rows;
    const top=ranking[0]?.goals;
    const scorersText=top?ranking.filter(player=>player.goals===top).map(player=>'<div><strong>'+escapeText(player.player)+'</strong> <small>'+clubs[player.club].short+'</small></div>').join('')+
      '<small>'+top+(top===1?' gol':' gols')+'</small>':'<small>Sem gols registrados</small>';
    return '<section class="hero season-hero"><h1>Fim da temporada</h1><div class="champion"><small>🏆 Campeão</small>'+
      clubLabel(rows[0].id)+'</div><div class="season-honors"><div><small>Vice-campeão</small>'+clubLabel(rows[1].id)+'</div>'+
      '<div><small>Artilharia</small>'+scorersText+'</div></div></section>'+
      '<section><h2>Classificação final</h2>'+standingsTable(rows)+'</section><div class="kickoff"><button class="primary" data-action="replay">Novo Jogo rápido</button></div>';
  }
  function setPieceFields(lineup){
    const live=state.live;
    const reds=dismissed(state.club,live?live.events.filter(event=>event.minute<=live.minute):[]);
    const options=roster[state.club].filter(player=>lineup.includes(player.id)&&player.roles[0]!=='GOL'&&!reds.has(player.id));
    return [['freeKick','Cobrador de faltas'],['corner','Cobrador de escanteios']].map(([key,label])=>{
      const selected=options.find(player=>player.id===state.setPieces?.[key])?.id??'';
      return '<div class="row set-piece"><label for="'+key+'">'+label+'</label><select id="'+key+'" data-set-piece="'+key+'">'+
        option('','Automático',selected)+options.map(player=>option(player.id,player.name,selected)).join('')+'</select></div>';
    }).join('');
  }
  const brand='<span class="brand" aria-label="Futiba">futiba<span class="brand-ball" aria-hidden="true"></span></span>';

  const settingsButton='<button class="settings-trigger" data-action="settings" aria-label="Configurações" aria-haspopup="dialog"><span aria-hidden="true">⚙</span></button>';
  function renderHomeDialog(){
    const close='<button class="secondary" data-action="close-home-dialog">Fechar</button>';
    const dialogs={
      settings:['Configurações','<div class="settings-options"><label class="settings-row" for="default-speed"><span>Velocidade padrão da partida</span><select id="default-speed">'+
        [1,2,4,8].map(speed=>option(speed,speed+'×',collection.speed)).join('')+'</select></label><label class="settings-row sound-setting"><span>Efeitos sonoros</span><input type="checkbox" role="switch" id="match-sound" '+(collection.sound!==false?'checked':'')+'><span class="switch-track" aria-hidden="true"></span></label></div>',close],
      pro:['Modo carreira','<p>Em breve no Futiba Pro. Comande seu clube por várias temporadas, negocie jogadores e monte seu elenco.</p>',close],
      leave:['Sair do Jogo rápido?','<p>O progresso deste campeonato será perdido.</p>',
        '<button autofocus class="secondary" data-action="close-home-dialog">Continuar jogando</button><button class="danger" data-action="leave-quick">Sair do campeonato</button>']
    };
    const [title,body,actions]=dialogs[homeDialog];
    return '<dialog class="game-modal" aria-labelledby="home-dialog-title"><h2 id="home-dialog-title"'+(homeDialog==='settings'?' tabindex="-1" autofocus':'')+'>'+title+'</h2>'+
      body+'<div class="modal-actions">'+actions+'</div></dialog>';
  }

  function renderScreen(){
    if(page==='home'){
      app.innerHTML='<div class="start-screen"><div class="start-top">'+settingsButton+'</div>'+
        '<div class="start-main"><div class="start-brand"><h1>'+brand+'</h1></div>'+
        '<div class="start-modes"><button class="start-mode start-mode-quick" data-action="quick"><span><strong>Jogo rápido</strong><small>Escolha seu clube e dispute o campeonato com 8 times.</small></span><span class="mode-label">Grátis</span></button>'+
        '<button class="start-mode start-mode-career" data-action="pro" aria-haspopup="dialog"><span><strong>Modo carreira</strong><small>Temporadas e transferências. Em breve.</small></span><span class="mode-label">🔒 Pro</span></button></div>'+
        (collection.careers.length?'<button class="start-saves" data-action="careers">Campeonatos salvos</button>':'')+
        '</div><footer>© 2026 Futiba. Todos os direitos reservados.</footer></div>'+
        (homeDialog?renderHomeDialog():'');
      return;
    }
    const showMenu=state&&!state.live&&!state.showResult;
    const menuButton=showMenu?'<button class="menu-trigger" data-action="open-menu" aria-haspopup="dialog" aria-expanded="'+menuOpen+'" aria-label="Abrir menu do campeonato"><span aria-hidden="true">☰</span></button>':'';
    const modal=homeDialog?renderHomeDialog():'';
    const header='<header class="game-header">'+menuButton+brand+'<small>'+(quick||page==='clubs'?'Jogo rápido':'Elencos de 2026')+
      '</small><div class="header-actions"><button class="home-trigger" data-action="home" aria-label="Início"><span aria-hidden="true">🏠</span></button>'+settingsButton+'</div></header>';
    if(page==='saves'){
      const list=collection.careers.map(career=>{
        const name=escapeText(career.name);
        const progress=career.state.rounds.length>=scheduleFor(career.state).length?'Temporada encerrada':career.state.live?
          'Partida em andamento · rodada '+(career.state.rounds.length+1):'Rodada '+(career.state.rounds.length+1);
        return '<div class="career-entry"><button data-career="'+escapeText(career.id)+'"><div>'+clubLabel(career.state.club)+
          '<strong class="career-name">'+name+'</strong></div><small>'+progress+'</small></button>'+
          '<button class="career-delete" data-delete-career="'+escapeText(career.id)+'" aria-label="Excluir '+name+'">🗑</button></div>';
      }).join('');
      const deleting=collection.careers.find(career=>career.id===deleteCareerId);
      app.innerHTML=header+'<section><h1>Campeonatos salvos</h1><div class="picker">'+list+
        '</div></section>'+
        modal+(deleting?'<dialog class="game-modal" aria-labelledby="delete-heading"><h2 id="delete-heading">Excluir carreira?</h2><p>O progresso de <strong>'+escapeText(deleting.name)+'</strong> será apagado.</p><div class="modal-actions"><button autofocus class="secondary" data-action="cancel-delete">Cancelar</button><button class="danger" data-action="confirm-delete">Excluir carreira</button></div></dialog>':'');
      return;
    }
    if(page==='clubs'){
      app.innerHTML=header+'<section aria-label="Clubes"><h1>Escolha seu time, professor</h1><div class="picker">'+clubs.map((c,i)=>({c,i})).sort((a,b)=>a.c.name.localeCompare(b.c.name,'pt-BR')).map(({c,i})=>'<button aria-haspopup="dialog" data-club="'+i+'">'+'<div>'+clubLabel(i)+'<small class="club-overall">Overall '+formatOverall(sideProfile(state,i,null,[],true).overall)+'</small></div><small class="club-location">'+c.stadium+'<br>'+c.city+' – '+c.uf+'</small></button>').join('')+'</div>'+'</section>';
      if(previewClub!==null)app.insertAdjacentHTML('beforeend',
        renderSquadPreview(previewClub,clubs[previewClub].name,profilePlayer,escapeText));
      if(modal)app.insertAdjacentHTML('beforeend',modal);
      return;
    }
    if(state.live){renderLive(header);app.insertAdjacentHTML('beforeend',modal);return;}
    if(state.showResult){
      const match=matchForClub(state.rounds.at(-1),state.club);
      if(match?.stats){renderResult(header,match);app.insertAdjacentHTML('beforeend',modal);return;}
    }
    const rows=pointsTable(state);
    const round=state.rounds.length;
    const schedule=scheduleFor(state);
    const next=schedule[round]?.find(pair=>pair.includes(state.club));
    const nav=menuOpen?'<dialog class="game-modal career-drawer" aria-labelledby="career-menu-heading">'+
      '<div class="drawer-heading"><h2 id="career-menu-heading">Menu do campeonato</h2><button autofocus data-action="close-menu" aria-label="Fechar menu">×</button></div>'+
      '<nav aria-label="Campeonato">'+Object.entries({elenco:'Escalação',plantel:'Elenco',liga:'Classificação',artilharia:'Gols e ass'}).map(([id,label])=>
        '<button data-tab="'+id+'" aria-current="'+(tab===id)+'">'+label+'</button>').join('')+'</nav></dialog>':'';
    let content;
    if(tab==='elenco'&&round>=schedule.length){
      content=seasonSummary(rows);
    }else if(tab==='elenco'){
      const lineup=availableLineup(state,state.club,state.formation,state.lineup);
      const upcoming=next?'<section class="hero live-board upcoming-board"><div class="live-match-meta"><h1>Próxima partida</h1><small>Rodada '+(round+1)+' de '+schedule.length+'</small></div><div class="clubs"><div>'+overallMarkup(next[0],sideProfile(state,next[0],lineup,[]).overall,null,rows.findIndex(row=>row.id===next[0])+1)+'</div><b class="score">×</b><div>'+overallMarkup(next[1],sideProfile(state,next[1],lineup,[]).overall,null,rows.findIndex(row=>row.id===next[1])+1)+'</div></div></section>':'';
      const returnToHome=!round?'<div class="screen-back"><button class="secondary" data-action="switch">Voltar à escolha de clube</button></div>':'';
      content=upcoming+'<section class="setup-plan"><h2>Plano de jogo</h2>'+tacticFields(state.formation,state.tactic,'',setPieceFields(lineup))+'</section><details class="setup-pitch" open><summary><strong>Time que vai a campo</strong> <small>· Overall em campo '+formatOverall(sideProfile(state,state.club,lineup,[]).overall)+'</small></summary>'+pitchLineup(lineup)+'</details><div class="kickoff">'+(next?'<button class="primary" data-action="begin" '+(lineup.includes(null)?'disabled':'')+'>Começar partida</button>':'<button class="primary" data-action="replay">Novo Jogo rápido</button>')+'</div>'+returnToHome;
    }else if(tab==='plantel'){
      content=renderSquad(state,profilePlayer,escapeText);
    }else if(tab==='artilharia'){
      const isAssists=rankingTab==='assists';
      const {rows:goalsRanking,missing}=scorers(state);
      const leaders=isAssists?assistLeaders(state):goalsRanking;
      const column=isAssists?'Assistências':'Gols';
      const ranking=leaders.map((player,i)=>'<tr><td>'+(i+1)+'</td><td><strong>'+escapeText(player.player)+'</strong></td><td>'+clubLabel(player.club)+'</td><td><b>'+player[rankingTab]+'</b></td></tr>').join('');
      const tabs='<div class="ranking-tabs" role="tablist" aria-label="Ranking da temporada">'+
        ['goals','assists'].map((key,i)=>'<button role="tab" id="ranking-'+key+'" aria-controls="ranking-panel" aria-selected="'+(rankingTab===key)+'" tabindex="'+(rankingTab===key?0:-1)+'" data-ranking="'+key+'">'+['Gols','Assistências'][i]+'</button>').join('')+'</div>';
      content='<section><h1>Gols e ass</h1>'+tabs+'<div role="tabpanel" id="ranking-panel" aria-labelledby="ranking-'+rankingTab+'">'+
        (leaders.length?'<table class="scorers"><thead><tr><th scope="col">#</th><th scope="col">Jogador</th><th scope="col">Clube</th><th scope="col">'+column+'</th></tr></thead><tbody>'+ranking+'</tbody></table>':
          '<p>'+(isAssists?'Ainda não há assistências registradas.':'Ainda não há gols com autoria registrada.')+'</p>')+
        (isAssists?'<small>Assistências são registradas a partir da versão 1.13.</small>':missing?'<p>Alguns gols anteriores estão sem autoria no histórico.</p>':'')+'</div></section>';
    }else{
      content='<section><h2>Classificação</h2>'+standingsTable(rows)+'</section><section class="calendar"><h2>Histórico e calendário</h2>'+schedule.map((games,i)=>'<details '+(i===round||i===round-1?'open':'')+'><summary>Rodada '+(i+1)+'</summary>'+games.map(([h,a],j)=>{const m=state.rounds[i]?.[j];return matchRow(h,a,m);}).join('')+'</details>').join('')+'</section>';
    }
    app.innerHTML=header+nav+content+'<p class="notice" role="status">'+(saved?'':'O navegador bloqueou o salvamento local.')+'</p>'+modal;
  }

  return {renderScreen,updateLiveEvents};
}
