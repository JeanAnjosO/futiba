import { roster } from './roster.js';
import { positionLevel, squadStatistics } from './engine.js';
import { playerProfile, profileSnapshot, strengths } from './profiles.js';

const groups=[
  ['Goleiros',['GOL']],
  ['Defensores',['LD','LE','ZAG']],
  ['Meio-campistas',['VOL','MC','ME','MD','MEI']],
  ['Atacantes',['PE','PD','ATA']]
];
const levelNames=['','Craque','Muito craque','Super craque'];
const feet={right:'Direito',left:'Esquerdo',both:'Ambidestro'};
const countries={Brazil:'Brasil',Argentina:'Argentina',Colombia:'Colômbia',Uruguay:'Uruguai',
  Paraguay:'Paraguai',Ecuador:'Equador',Venezuela:'Venezuela',Netherlands:'Países Baixos',
  Spain:'Espanha',Italy:'Itália',France:'França',England:'Inglaterra',Portugal:'Portugal',
  'United States':'Estados Unidos',Croatia:'Croácia',Morocco:'Marrocos'};
const euro=new Intl.NumberFormat('pt-BR',{style:'currency',currency:'EUR',maximumFractionDigits:0});
const day=value=>value?.split('-').reverse().join('/');
const unknown='Sem dado confirmado';
const stars=count=>count?'<span class="squad-stars" aria-label="'+levelNames[count]+'">'+
  '<span aria-hidden="true">'+('★'.repeat(count))+'</span></span>':'';
const labels=traits=>traits.map(key=>strengths[key][1]).join(', ');
const icons=traits=>traits.length?'<span class="trait-icons" aria-label="'+labels(traits)+'">'+
  traits.slice(0,2).map(key=>'<span aria-hidden="true">'+strengths[key][0]+'</span>').join('')+
  (traits.length>2?'<small aria-hidden="true">+'+(traits.length-2)+'</small>':'')+'</span>':'';

function playerDialog(player,profile,stats,legacyRounds,escapeText){
  const {age,height,foot,nationality,marketValue,valueDate,contractEnd,source,marketHistory,traits,note,status}=profile;
  const rows=entries=>entries.map(([label,value])=>'<div><dt>'+label+'</dt><dd>'+
    escapeText(value??unknown)+'</dd></div>').join('');
  const valuation=marketValue?euro.format(marketValue):null;
  return '<dialog class="game-modal squad-modal" aria-labelledby="player-heading">'+
    '<h2 id="player-heading" tabindex="-1" autofocus>'+escapeText(player.name)+' '+stars(profile.stars)+'</h2>'+
    '<p class="squad-positions">'+player.roles.map(role=>role+' · '+positionLevel(player,role)).join(' / ')+'</p>'+
    (note?'<p class="squad-note">'+note+'</p>':'')+
    '<dl class="squad-fields">'+rows([['Idade',age===null?null:age+' anos'],['Altura',height?height+' cm':null],
    ['Pé dominante',feet[foot]],['Nacionalidade',countries[nationality]||nationality],
    ['Valor de mercado',valuation],['Fim de contrato',day(contractEnd)],['Situação no clube',status]])+'</dl>'+
    (source?'<small>Transfermarkt · recorte de '+day(profileSnapshot)+
      (valueDate?' · avaliação de '+day(valueDate):'')+'</small>':'')+
    (marketHistory.length>1?'<details class="squad-history"><summary>Histórico de valor</summary><dl class="squad-fields">'+
      rows(marketHistory.map(([date,value])=>[day(date),euro.format(value)]))+'</dl></details>':'')+
    '<h3>Pontos fortes</h3>'+(traits.length?'<ul class="squad-traits">'+traits.map(key=>'<li><span aria-hidden="true">'+
    strengths[key][0]+'</span> '+strengths[key][1]+'</li>').join('')+'</ul>':'<p>Sem pontos fortes destacados.</p>')+
    '<h3>Na carreira</h3><dl class="squad-fields squad-totals">'+rows([
      ['Jogos',legacyRounds&&stats.games===0?'—':stats.games],
      ['Gols',stats.goals],['Assistências',legacyRounds&&stats.assists===0?'—':stats.assists],
      ['Amarelos',stats.yellow],['Vermelhos',stats.red]])+'</dl>'+
    (legacyRounds?'<small>Jogos e assistências são contabilizados a partir da versão 1.13. Gols e cartões incluem os registros anteriores disponíveis.</small>':'')+
    '<div class="modal-actions"><button class="secondary" data-action="close-profile">Fechar</button></div></dialog>';
}

export function renderSquad(state,profilePlayer,escapeText){
  const players=roster[state.club];
  const {totals,legacyRounds}=squadStatistics(state);
  const profile=player=>playerProfile(state.club,player);
  const selected=players.find(player=>player.id===profilePlayer);
  return '<section class="squad"><h1>Elenco</h1>'+groups.map(([label,roles])=>{
    const group=players.filter(player=>roles.includes(player.roles[0]))
      .sort((a,b)=>b.level-a.level||a.name.localeCompare(b.name,'pt-BR'));
    return '<h2>'+label+'</h2><ul class="squad-list">'+group.map(player=>{
      const {stars:rating,traits}=profile(player);
      return '<li><button class="squad-player" data-profile="'+player.id+'" title="'+escapeText(player.name)+'">'+
        '<span class="squad-name"><small>'+player.roles[0]+'</small><strong>'+escapeText(player.name)+'</strong>'+stars(rating)+'</span>'+
        icons(traits)+'<b aria-label="Overall '+player.level+'">'+player.level+'</b></button></li>';
    }).join('')+'</ul>';
  }).join('')+'</section>'+
  (selected?playerDialog(selected,profile(selected),totals.get(selected.id),legacyRounds,escapeText):'');
}
