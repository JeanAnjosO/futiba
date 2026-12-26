from pathlib import Path
import bisect
import json

import argparse

parser=argparse.ArgumentParser(description="Calibra scouts FotMob de uma competição e gera o módulo do Futiba.")
parser.add_argument("roster",type=Path,help="JSON com os elencos, incluindo os IDs internos e posições")
parser.add_argument("identities",type=Path,help="JSON com [clube interno, jogador interno, ID FotMob]; aceite só vínculos conferidos")
parser.add_argument("metrics",type=Path,help="Diretório de JSONs por métrica, no formato statsData do FotMob")
parser.add_argument("output",type=Path)
parser.add_argument("--season",default="Brasileirão 2026")
parser.add_argument("--individual",type=Path,help="JSON opcional com métricas aferidas individualmente por ID FotMob")
args=parser.parse_args()
raw=json.loads(args.roster.read_text())
stats={file.stem:{row['id']:row for row in json.loads(file.read_text())} for file in args.metrics.glob('*.json')}
minutes=stats['mins_played']
matches={}
used=set()
for club,player_id,provider_id in json.loads(args.identities.read_text()):
    if (club,player_id) in matches or provider_id in used:
        parser.error("O cruzamento contém identidade duplicada.")
    matches[club,player_id]=provider_id
    used.add(provider_id)

def group(role):
    return {'LD':'LAT','LE':'LAT','VOL':'CM','MC':'CM','MD':'W','ME':'W','PE':'W','PD':'W','MEI':'AM'}.get(role,role)

positions={}
for role,slots in {'GOL':[11],'LAT':[32,38,59,62,68,72,78],'ZAG':[33,34,35,36,37],
    'CM':[64,65,66,73,74,75,76,77],'AM':[84,85,86,104],'W':[82,83,87,88,103,107],
    'ATA':[105,106,115]}.items():
    positions.update(dict.fromkeys(slots,role))

# Contagens de gol e assistência são tabelas de ocorrências. Os rankings por 90 podem
# excluir jogadores que não atingiram o corte do provedor, e nesse caso ficam ausentes.
direct_totals={'goals','goal_assist','big_chance_created','total_att_assist','expected_assists','error_lead_to_shot'}
def value(id,key):
    row=stats[key].get(id)
    mins=minutes[id]['statValue']['value']
    if not row:
        return 0 if key in direct_totals else None
    v=row['statValue']['value']
    if key=='goals':
        v-=row['substatValue']['value']
    if key in direct_totals or key=='_goals_prevented':
        v=90*v/mins
    return -v if key=='error_lead_to_shot' else v

roles={'GOL','LAT','ZAG','CM','AM','W','ATA'}
metrics={'goals','expected_assists','big_chance_created','total_att_assist','goal_assist',
    'lbp_total','accurate_long_balls','accurate_pass','won_contest','total_tackle','interception',
    'effective_clearance','outfielder_block','ball_recovery','error_lead_to_shot','_goals_prevented',
    '_save_percentage','total_high_claim','total_keeper_sweeper'}
cohorts={(role,key):sorted(v for id,row in minutes.items() if positions.get(row['position'])==role
    and row['statValue']['value']>=900 and (v:=value(id,key)) is not None) for role in roles for key in metrics}

def percentile(id,role,key):
    population=cohorts[role,key]
    v=value(id,key)
    if role!='GOL' and key=='accurate_pass' and not population:return None
    if v is None or len(population)<8:return None
    return (bisect.bisect_left(population,v)+bisect.bisect_right(population,v))/2/len(population)

base={
 'finishing':{'goals':1},
 'creation':{'expected_assists':.35,'big_chance_created':.25,'total_att_assist':.25,'goal_assist':.15},
 'progression':{'lbp_total':.40,'accurate_long_balls':.25,'accurate_pass':.10,'won_contest':.25},
 'defense':{'total_tackle':.30,'interception':.28,'ball_recovery':.22,'error_lead_to_shot':.20}
}
centerbackDefense={'interception':.30,'effective_clearance':.25,'outfielder_block':.20,'total_tackle':.10,'error_lead_to_shot':.15}
keeper={'goalkeeping':{'_goals_prevented':.65,'_save_percentage':.20,'total_high_claim':.10,'total_keeper_sweeper':.05},
        'progression':{'accurate_pass':.55,'accurate_long_balls':.45}}
thresholds={'scorer':('goals',.80,.30),'playmaker':('expected_assists',.80,.10),'longPass':('accurate_long_balls',.80,1),
            'dribble':('won_contest',.80,.75),'interception':('interception',.80,.5),'tackle':('total_tackle',.80,1)}
# A bola aérea tem confirmação individual, pois o portal não oferece esse ranking em massa.
individual=json.loads(args.individual.read_text()) if args.individual else {}
output=[]
for club,team in enumerate(raw):
    records={}
    for p in team:
        id=matches.get((club,p['id']))
        if id not in minutes:continue
        row=minutes[id]
        mins=row['statValue']['value']
        role=group(p['roles'][0])
        blocks={}
        add=[]
        checked=[]
        if mins>=900:
            for name,weights in (keeper if role=='GOL' else {**base,'defense':centerbackDefense if role=='ZAG' else base['defense']}).items():
                q=[(percentile(id,role,k),w) for k,w in weights.items()]
                weight=sum(w for val,w in q if val is not None)
                if weight>=.55:
                    blocks[name]=round(70+16*sum(val*w for val,w in q if val is not None)/weight,2)
            for trait,(key,cut,minimum) in thresholds.items():
                if role=='GOL' or (trait in ('scorer','dribble') and role in ('ZAG','LAT')) or (trait=='scorer' and role=='CM'):continue
                per=percentile(id,role,key)
                if per is None:continue
                if trait=='dribble':
                    dr=stats['won_contest'].get(id,{})
                    success=dr.get('substatValue',{}).get('value',0)
                    attempts=value(id,key)*mins/90/max(.01,success/100)
                    if attempts<30:continue
                if trait=='longPass' and stats[key].get(id,{}).get('substatValue',{}).get('value',0)<40:continue
                checked.append(trait)
                if per>=cut and value(id,key)>=minimum and (trait!='dribble' or success>=45):
                    add.append(trait)
        detail={}
        for metric,key in [('goals','goals'),('assists','goal_assist'),('chances','total_att_assist'),('interceptions','interception'),
                           ('tackles','total_tackle'),('prevented','_goals_prevented')]:
            match=stats[key].get(id)
            if not match:continue
            if metric in ('interceptions','tackles'):
                detail[metric]=match.get('substatValue',{}).get('value')
            else:detail[metric]=match['statValue']['value']
        detail.update(individual.get(str(id),{}))
        # 'goals' no cartão representa o total oficial do provedor; só o bloco de
        # finalização usa gols sem pênalti.
        records[p['id']]={'sourceId':id,'minutes':mins,'blocks':blocks,'checked':checked,'strengths':add,'stats':detail}
    output.append(records)
print('coverage',sum(map(len,output)), 'scored',sum(bool(v['blocks']) for team in output for v in team.values()))
lines=['// Scouting da Série A 2026, FotMob. Identidade conferida por clube e atleta.',
       '// A ausência de métricas ou de minutos suficientes deixa a revisão pendente.',
       'export const scoutSeason='+json.dumps(args.season,ensure_ascii=False)+';','export const scoutData=[']
for team in output:
    lines.append('  {')
    lines.extend('    '+str(id)+':'+json.dumps(record,ensure_ascii=False,separators=(',',':'))+',' for id,record in team.items())
    lines.append('  },')
lines.append('];')
args.output.write_text('\n'.join(lines)+'\n')
