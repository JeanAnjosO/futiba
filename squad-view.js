import { scoutSeason } from './scout-data.js?v=1.16';
import { roster } from './roster.js?v=1.18';
import { positionLevel, squadStatistics } from './engine.js?v=1.18';
import { playerProfile, profileSnapshot, strengths } from './profiles.js?v=1.18';

const groups=[
  ['Goleiros',['GOL']],
  ['Defensores',['LD','LE','ZAG']],
  ['Meio-campistas',['VOL','MC','ME','MD','MEI']],
  ['Atacantes',['PE','PD','ATA']]
];
const levelNames=['','Craque','Muito craque','Super craque'];
const feet={right:'Direito',left:'Esquerdo',both:'Ambidestro'};
const countries={Brazil:'BR',Argentina:'AR',Colombia:'CO',Uruguay:'UY',Paraguay:'PY',
  Ecuador:'EC',Venezuela:'VE',Netherlands:'NL',Spain:'ES',Italy:'IT',France:'FR',
  England:'GB-ENG',Portugal:'PT','United States':'US',Croatia:'HR',Morocco:'MA',
  Chile:'CL',Peru:'PE',Bolivia:'BO'};
const countryNames=new Intl.DisplayNames('pt-BR',{type:'region'});
function flag(nationality){
  const code=countries[nationality];
  if(!code)return '<span aria-label="Sem dado confirmado">—</span>';
  const name=code==='GB-ENG'?'Inglaterra':countryNames.of(code);
  const glyph=code==='GB-ENG'?'🏴󠁧󠁢󠁥󠁮󠁧󠁿':String.fromCodePoint(...Array.from(code,letter=>letter.charCodeAt(0)+127397));
  return '<span class="country-flag" role="img" aria-label="'+name+'" title="'+name+'">'+glyph+'</span>';
}
const euro=new Intl.NumberFormat('pt-BR',{style:'currency',currency:'EUR',maximumFractionDigits:0});
const day=value=>value?.split('-').reverse().join('/');
const unknown='Sem dado confirmado';
export const stars=count=>count?'<span class="squad-stars" aria-label="'+levelNames[count]+'">'+
  '<span aria-hidden="true">'+('★'.repeat(count))+'</span></span>':'';
export const traitLabels=traits=>traits.map(key=>strengths[key][1]).join(', ');
export const traitIcons=traits=>traits.length?'<span class="trait-icons" aria-label="'+traitLabels(traits)+'">'+
  traits.slice(0,2).map(key=>'<span aria-hidden="true">'+strengths[key][0]+'</span>').join('')+
  (traits.length>2?'<small aria-hidden="true">+'+(traits.length-2)+'</small>':'')+'</span>':'';

function playerDialog(player,profile,stats,legacyRounds,escapeText){
  const {age,height,foot,nationality,marketValue,valueDate,contractEnd,source,traits,note,status,scout,assessment}=profile;
  const rows=entries=>entries.map(([label,value])=>'<div><dt>'+label+'</dt><dd>'+
    escapeText(value??unknown)+'</dd></div>').join('');
  const valuation=marketValue?euro.format(marketValue):null;
  const scoutFields={goals:'Gols',assists:'Assistências',chances:'Chances criadas',tackles:'Desarmes',
    interceptions:'Interceptações',prevented:'Gols evitados',aerialWon:'Duelos aéreos ganhos',aerialRate:'Aproveitamento aéreo'};
  const numbers=new Intl.NumberFormat('pt-BR',{maximumFractionDigits:2});
  const scoutRows=scout?Object.entries(scoutFields).flatMap(([key,label])=>
    scout.stats[key]==null?[]:[[label,numbers.format(scout.stats[key])+(key==='aerialRate'?'%':'')]]):[];
  const scoutText=scout&&Object.keys(scout.blocks).length?'Overall revisado com o scout da competição.':
    'Amostra disponível insuficiente para recalcular o overall nesta revisão.';
  const traitEvidence=traits.map(key=>{
    const url=assessment.sources[key]||(assessment.sourceId?'https://www.fotmob.com/pt-BR/players/'+assessment.sourceId:null);
    return '<li><strong>'+strengths[key][0]+' '+strengths[key][1]+'</strong><br><small>'+
      escapeText(assessment.confirmed[key])+(url?' · <a href="'+escapeText(url)+'" target="_blank" rel="noopener noreferrer">Fonte</a>':'')+'</small></li>';
  }).join('');
  const limit=assessment?.eligible||0;
  const evaluated=assessment?.checked.length||0;
  const auditText=evaluated?'Amostra suficiente para '+evaluated+' de '+limit+
    ' atributos. Os demais seguem em avaliação.':'Amostra insuficiente para confirmar pontos fortes neste recorte.';
  return '<dialog class="game-modal squad-modal" aria-labelledby="player-heading">'+
    '<h2 id="player-heading" tabindex="-1" autofocus>'+escapeText(player.name)+' '+stars(profile.stars)+'</h2>'+
    '<div class="squad-modal-body" tabindex="0"><p class="squad-positions">'+player.roles.map(role=>role+' · '+positionLevel(player,role)).join(' / ')+'</p>'+
    (note?'<p class="squad-note">'+note+'</p>':'')+
    '<dl class="squad-fields">'+rows([['Idade',age===null?null:age+' anos'],['Altura',height?height+' cm':null],
    ['Pé dominante',feet[foot]],
    ['Valor de mercado',valuation],['Fim de contrato',day(contractEnd)],['Situação no clube',status]])+'<div><dt>Nacionalidade</dt><dd>'+flag(nationality)+'</dd></div></dl>'+
    (source?'<small>Transfermarkt · recorte de '+day(profileSnapshot)+
      (valueDate?' · avaliação de '+day(valueDate):'')+'</small>':'')+
    '<h3>Pontos fortes</h3>'+
    (traitEvidence?'<ul class="squad-traits">'+traitEvidence+'</ul>':'')+
    '<p><small>'+auditText+'</small></p>'+
    '<h3>Scout real</h3><small>FotMob · '+scoutSeason+'</small>'+
    (scout?'<dl class="squad-fields">'+rows([['Minutos',numbers.format(scout.minutes)],...scoutRows])+'</dl>':'')+
    '<p><small>'+scoutText+'</small></p>'+
    '<h3>Na carreira</h3><dl class="squad-fields squad-totals">'+rows([
      ['Jogos',legacyRounds&&stats.games===0?'—':stats.games],
      ['Gols',stats.goals],['Assistências',legacyRounds&&stats.assists===0?'—':stats.assists],
      ['Amarelos',stats.yellow],['Vermelhos',stats.red]])+'</dl>'+
    (legacyRounds?'<small>Jogos e assistências são contabilizados a partir da versão 1.13. Gols e cartões incluem os registros anteriores disponíveis.</small>':'')+
    '</div><div class="modal-actions"><button class="secondary" data-action="close-profile">Fechar</button></div></dialog>';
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
        traitIcons(traits)+'<b aria-label="Overall '+player.level+'">'+player.level+'</b></button></li>';
    }).join('')+'</ul>';
  }).join('')+'</section>'+
  (selected?playerDialog(selected,profile(selected),totals.get(selected.id),legacyRounds,escapeText):'');
}
