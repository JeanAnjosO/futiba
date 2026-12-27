import { expansion2026 } from './expansion-2026.js?v=1.24';
import { playerProfile } from './profiles.js?v=1.24';
import { pilotRatings, marketRating, reviewOverall } from './ratings.js?v=1.16';

const clubs = [
  {name:'Cruzeiro',short:'CRU',city:'Belo Horizonte',uf:'MG',stadium:'Mineirão',level:73},
  {name:'Flamengo',short:'FLA',city:'Rio de Janeiro',uf:'RJ',stadium:'Maracanã',level:73},
  {name:'Corinthians',short:'COR',city:'São Paulo',uf:'SP',stadium:'Neo Química Arena',level:73},
  {name:'Palmeiras',short:'PAL',city:'São Paulo',uf:'SP',stadium:'Nubank Parque',level:73},
  {name:'Athletico-PR',short:'CAP',city:'Curitiba',uf:'PR',stadium:'Arena da Baixada'},
  {name:'Santos',short:'SAN',city:'Santos',uf:'SP',stadium:'Vila Belmiro'},
  {name:'Atlético-MG',short:'CAM',city:'Belo Horizonte',uf:'MG',stadium:'Arena MRV'},
  {name:'Fluminense',short:'FLU',city:'Rio de Janeiro',uf:'RJ',stadium:'Maracanã'}
];
const positions = ['GOL','LD','LE','ZAG','VOL','MC','ME','MD','MEI','PE','PD','ATA'];
// Ordem dos nomes por posição define a escalação inicial e os níveis do simulador.
const squads2026 = [
  // Cruzeiro: súmula contra o Inter e jogadores do elenco indisponíveis no encerramento.
  [
    ['Cássio','Léo Aragão','Vitor Lamounier','Otávio'],
    ['Fabrício Bruno','Lucas Villalba','Vina','Kauã Moraes','Fagner','William','Jonathan Jesus','João Marcelo','Felipe de Morais'],
    ['Matheus Pereira','Gerson','Lucas Romero','Matheus Henrique','Lucas Silva','Zé Lucas'],
    ['Kaio Jorge','Luciano Rodríguez','Gabriel Pec','Keny Arroyo','Luis Sinisterra','Neiser Villarreal','Wanderson','Bruno Rodrigues','Marquinhos','Kaique Kenji','João Costa']
  ],
  // Flamengo: súmula contra a Chapecoense e desfalques confirmados.
  [
    ['Agustín Rossi','Andrew','Dyogo Alves'],
    ['Léo Ortiz','Léo Pereira','Varela','Alex Sandro','Danilo','Emerson Royal','Ayrton Lucas','Vitão'],
    ['Arrascaeta','Jorginho','Erick Pulgar','Lucas Paquetá','Nicolás de la Cruz','Jorge Carrascal','Saúl Ñíguez','Evertton Araújo'],
    ['Pedro','Samuel Lino','Luiz Araújo','Bruno Henrique','Gonzalo Plata','Joaquín Freitas']
  ],
  // Corinthians: súmula contra o Remo e jogadores do elenco que ficaram fora do último jogo.
  [
    ['Hugo Souza','Kauê Camargo'],
    ['Matheuzinho','Gustavo Henrique','André Ramalho','Matheus Bidu','Fabrizio Angileri','Hugo Farias','João Pedro','Pedro Milans'],
    ['Rodrigo Garro','Breno Bidon','Raniele','André','André Carrillo','Allan','Matheus Pereira','Charles','Dieguinho','Alex Santana','Zakaria Labyad'],
    ['Yuri Alberto','Memphis Depay','Kaio César','Vitinho','Jesse Lingard','Pedro Raul','Guilherme','Kayke']
  ],
  // Palmeiras: convocação para a Intercontinental e desfalques registrados pelo clube.
  [
    ['Carlos Miguel','Marcelo Lomba','Bruno Bertinato'],
    ['Gustavo Gómez','Murilo','Agustín Giay','Joaquín Piquerez','Alexander Barboza','Bruno Fuchs','Khellven','Arthur Gabriel','Benedetti','Jefté'],
    ['Marlon Freitas','Lucas Evangelista','Andreas Pereira','Maurício','Felipe Anderson','Emiliano Martínez','Erick Belé','Larson','Luís Pacheco'],
    ['Flaco López','Jhon Arias','Ramón Sosa','Vitor Roque','Paulinho','Fabiano','Heittor']
  ]
];
// Notas de jogo em escala brasileira, na mesma ordem dos elencos por posição.
const ratings2026 = [
  [[78,68,62,66],[81,76,74,72,71,75,73,74,65],[88,82,79,78,74,72],[85,76,78,75,76,72,72,72,70,67,67]],
  [[83,72,68],[83,86,77,76,78,75,75,77],[87,83,81,84,79,79,77,73],[88,86,79,77,77,69]],
  [[81,65],[76,75,74,75,74,71,72,69],[82,80,77,75,75,74,74,71,68,71,69],[82,83,77,73,75,71,68,67]],
  [[83,71,64],[85,81,77,81,82,77,76,74,69,72],[83,80,85,80,77,75,69,68,66],[85,84,81,82,78,67,65]]
];
const roles2026 = [
  [
    ['GOL','GOL','GOL','GOL'],
    ['ZAG','ZAG LE','LE ME','LD MD','LD','LD MD LE','ZAG','ZAG','MD PD MEI MC'],
    ['MEI MC PD','MC MEI VOL','VOL MC','MC VOL','VOL MC','VOL MC'],
    ['ATA','ATA PD','PD MD PE','PD MD PE','PE ME PD','ATA PE','PE ME PD','PE ATA PD','PD MD PE','ATA PE','PE PD ME']
  ],
  [
    ['GOL','GOL','GOL'],
    ['ZAG VOL','ZAG','LD LE','LE ZAG','ZAG LD','LD MD','LE ME','ZAG'],
    ['MEI MC','VOL MC','VOL MC','MEI MC PE','MC VOL MEI','MEI PE ME','MC VOL MEI','VOL MC'],
    ['ATA','PE ME','PD MD PE','PE ATA','PD MD PE','ATA PD']
  ],
  [
    ['GOL','GOL'],
    ['LD MD','ZAG','ZAG','LE ME PE','LE ZAG','LE ME','ZAG','LD MD'],
    ['MEI MC','MC VOL MEI','VOL ZAG','MC VOL','MC MD PD','VOL MC','MC MEI','VOL MC','MC MEI','VOL MC','MEI ME PE'],
    ['ATA','ATA PE MEI','PD MD PE','PE PD ME','MEI PE ATA','ATA','ATA PE PD','PE ATA PD']
  ],
  [
    ['GOL','GOL','GOL'],
    ['ZAG','ZAG','LD MD','LE ME','ZAG','ZAG','LD MD','LE ME','ZAG','LE ME'],
    ['VOL MC','MC VOL','MC MEI VOL','MEI MC PD','MEI PD MD','VOL MC','MEI PD MD','MC VOL','VOL MC'],
    ['ATA','PD MD MEI','PE ME PD','ATA PE','PE ATA','PD PE MD','ATA']
  ]
];
const rosterAdditions=[
  [{name:'Gabriel Rojas',roles:['LE','ME'],level:77},{name:'Wesley',roles:['PE','PD','ME'],level:75},
    {name:'Gustavo Alves',roles:['ZAG'],level:66},{name:'Vitão',roles:['ZAG'],level:64},{name:'João Gabriel',roles:['PE','PD'],level:65}],
  [{name:'Anthony Valencia',roles:['PD','PE','MD'],level:73},{name:'João Victor',roles:['ZAG'],level:67}],
  [{name:'Felipe Longo',roles:['GOL'],level:68},{name:'Gabriel Paulista',roles:['ZAG'],level:75}],
  []
];
const addedClubs2026=[
  [
    {"id":0,"name":"Mycael","roles":["GOL"],"level":79},
    {"id":1,"name":"Santos","roles":["GOL"],"level":76},
    {"id":2,"name":"João Dantas","roles":["ZAG"],"level":74},
    {"id":3,"name":"Felipe Aguirre","roles":["ZAG"],"level":79},
    {"id":4,"name":"Lucas Esquivel","roles":["LE","ME","ZAG"],"level":80},
    {"id":5,"name":"Gastón Benavídez","roles":["LD","MD"],"level":78},
    {"id":6,"name":"Gilberto Moraes","roles":["LD","MD","ZAG"],"level":76},
    {"id":7,"name":"Gilberto Júnior","roles":["LD","MD"],"level":70},
    {"id":8,"name":"Léo","roles":["ZAG","LE"],"level":76},
    {"id":9,"name":"Léo Derik","roles":["LE","ME"],"level":69},
    {"id":10,"name":"Arthur Dias","roles":["ZAG"],"level":73},
    {"id":11,"name":"Carlos Terán","roles":["ZAG"],"level":75},
    {"id":12,"name":"Claudinho","roles":["LD","MD"],"level":73},
    {"id":13,"name":"Jadson","roles":["VOL","MC"],"level":78},
    {"id":14,"name":"Luiz Gustavo","roles":["VOL","MC","ZAG"],"level":78},
    {"id":15,"name":"Juan Portilla","roles":["VOL","MC"],"level":77},
    {"id":16,"name":"João Cruz","roles":["MC","MEI","MD"],"level":76},
    {"id":17,"name":"Felipinho","roles":["VOL","MC"],"level":74},
    {"id":18,"name":"Bruno Zapelli","roles":["MEI","MC"],"level":80},
    {"id":19,"name":"Dudu","roles":["MEI","MC","PD"],"level":72},
    {"id":20,"name":"Diogo Riquelme","roles":["VOL","MC"],"level":69},
    {"id":21,"name":"Steven Mendoza","roles":["PE","ME","ATA"],"level":80},
    {"id":22,"name":"Kerwin Vargas","roles":["PD","MD","PE","ATA"],"level":79},
    {"id":23,"name":"Leozinho","roles":["PD","PE","MD","MEI"],"level":74},
    {"id":24,"name":"Kevin Viveros","roles":["ATA"],"level":86},
    {"id":25,"name":"Jorge Rivaldo","roles":["ATA","PE","PD"],"level":73},
    {"id":26,"name":"Renan Peixoto","roles":["ATA"],"level":70},
    {"id":27,"name":"Felipe Chiqueti","roles":["PE","PD","ME"],"level":69},
    {"id":28,"name":"Bruno Baldini","roles":["ATA","PE"],"level":67},
    {"id":29,"name":"Alemão","roles":["ATA"],"level":69}
  ],
  [
    {"id":0,"name":"Diógenes","roles":["GOL"],"level":76},
    {"id":1,"name":"Gabriel Brazão","roles":["GOL"],"level":81},
    {"id":2,"name":"João Paulo","roles":["GOL"],"level":77},
    {"id":3,"name":"Rodinei","roles":["LD","MD"],"level":81},
    {"id":4,"name":"João Ananias","roles":["ZAG"],"level":70},
    {"id":5,"name":"João Alencar","roles":["ZAG"],"level":74},
    {"id":6,"name":"Lucas Veríssimo","roles":["ZAG"],"level":79},
    {"id":7,"name":"Willian Arão","roles":["VOL","ZAG","MC"],"level":79},
    {"id":8,"name":"Luan Peres","roles":["ZAG","LE"],"level":78},
    {"id":9,"name":"Gonzalo Escobar","roles":["LE","ME"],"level":75},
    {"id":10,"name":"Igor Vinícius","roles":["LD","MD"],"level":74},
    {"id":11,"name":"Vini Lira","roles":["LE","ME"],"level":69},
    {"id":12,"name":"Arthur Melo","roles":["MC","VOL"],"level":81},
    {"id":13,"name":"Gustavinho","roles":["MC","VOL","MEI"],"level":74},
    {"id":14,"name":"Gabriel Menino","roles":["MC","VOL","LD"],"level":76},
    {"id":15,"name":"Gabriel Bontempo","roles":["MC","MEI","PD"],"level":77},
    {"id":16,"name":"Christian Oliva","roles":["VOL","MC"],"level":75},
    {"id":17,"name":"João Schmidt","roles":["VOL","MC"],"level":76},
    {"id":18,"name":"Lima","roles":["MC","MEI","MD"],"level":75},
    {"id":19,"name":"Thaciano","roles":["MC","MEI","ATA"],"level":74},
    {"id":20,"name":"Miguelito","roles":["MEI","PD"],"level":74},
    {"id":21,"name":"Benjamín Rollheiser","roles":["MEI","PD","MD"],"level":77},
    {"id":22,"name":"Álvaro Barreal","roles":["ME","PE","MC","LE"],"level":78},
    {"id":23,"name":"Neymar","roles":["MEI","PE","ATA"],"level":89},
    {"id":24,"name":"Gabigol","roles":["ATA"],"level":84},
    {"id":25,"name":"Everton Cebolinha","roles":["PE","ME","PD"],"level":82},
    {"id":26,"name":"Rony","roles":["ATA","PD","PE"],"level":76},
    {"id":27,"name":"Gustavo Caballero","roles":["PE","PD"],"level":72},
    {"id":28,"name":"Moisés","roles":["PE","ME","ATA"],"level":75},
    {"id":29,"name":"Davi Fernandes","roles":["ATA","PE"],"level":68}
  ]
];
const roster = squads2026.map((squad,club) => squad.flatMap((names,position) =>
  names.map((name,index) => ({
    id:position*100+index,
    roles:roles2026[club][position][index].split(' '),
    name:({Vina:'Matías Viña',Guilherme:'Gui Negão','João Pedro':'João Pedro Tchoca'})[name]||name,
    level:ratings2026[club][position][index]
  }))
).concat(rosterAdditions[club].map((player,index)=>({...player,id:500+index})))).concat(addedClubs2026,expansion2026.map(team=>team.map(({id,name,roles,level})=>({id,name,roles,level}))));
// Vínculos do recorte 2026-12-25, conferidos no registro de atletas por clube.
// Uma súmula com as duas equipes apenas indica participação no jogo. Valide a identidade
// no registro do clube ou em uma fonte de contratação antes de incluir o jogador.
// Inclua o clube de destino apenas quando a mudança já tiver efeito no recorte.
const membershipSources=[
  "https://www.cbf.com.br/futebol-brasileiro/times/campeonato-brasileiro/serie-a/2026/59849",
  "https://www.cbf.com.br/futebol-brasileiro/times/campeonato-brasileiro/serie-a/2026/20016?tab=atletas",
  "https://www.cbf.com.br/futebol-brasileiro/times/campeonato-brasileiro/serie-a/2026/20001",
  "https://www.cbf.com.br/futebol-brasileiro/times/campeonato-brasileiro/serie-a/2026/20002",
  "https://ge.globo.com/futebol/times/cruzeiro/noticia/2026/08/06/cruzeiro-anuncia-joao-costa-ex-corinthians-e-roma.ghtml"
];
membershipSources.push(
  'https://www.cbf.com.br/futebol-brasileiro/times/campeonato-brasileiro/serie-a/2026/20052',
  'https://www.cbf.com.br/futebol-brasileiro/times/campeonato-brasileiro/serie-a/2026/20008',
  'https://atletico.com.br/futebol/masculino/elenco/',
  'https://fluminense.com.br/o-time/futebol/profissional'
);
const rosterMembership=[
  ["CAP",0,"Mycael","Mycael Pontes Moreira",5],
  ["CAP",1,"Santos","Aderbar Melo dos Santos Neto",5],
  ["CAP",2,"João Dantas","Joao Vitor Silva Dantas de Oliveira",5],
  ["CAP",3,"Felipe Aguirre","Juan Felipe Aguirre Tabares",5],
  ["CAP",4,"Lucas Esquivel","Lucas Angel Esquivel",5],
  ["CAP",5,"Gastón Benavídez","Gaston Americo Benavidez",5],
  ["CAP",6,"Gilberto Moraes","Gilberto Moraes Junior",5],
  ["CAP",7,"Gilberto Júnior","Gilberto Junior Leite dos Santos",5],
  ["CAP",8,"Léo","Leonardo Pinheiro da Conceicao",5],
  ["CAP",9,"Léo Derik","Leonardo Derik Dias Goncalves",5],
  ["CAP",10,"Arthur Dias","Arthur dos Santos Barbosa Dias",5],
  ["CAP",11,"Carlos Terán","Carlos Teran Diaz",5],
  ["CAP",12,"Claudinho","Claudio Henrique de Jesus Passos",5],
  ["CAP",13,"Jadson","Jadson Alves dos Santos",5],
  ["CAP",14,"Luiz Gustavo","Luiz Gustavo Dias",5],
  ["CAP",15,"Juan Portilla","Juan Camilo Portilla Orozco",5],
  ["CAP",16,"João Cruz","João Victor Machado Cruz",5],
  ["CAP",17,"Felipinho","Antonio Feliphe Costa Silva",5],
  ["CAP",18,"Bruno Zapelli","Bruno Zapelli",5],
  ["CAP",19,"Dudu","Eduardo Kogitzki Anastacio",5],
  ["CAP",20,"Diogo Riquelme","Diogo Riquelme Rivas do Nascimento",5],
  ["CAP",21,"Steven Mendoza","John Steven Mendoza Valencia",5],
  ["CAP",22,"Kerwin Vargas","Kerwin Andres Calderon Vargas",5],
  ["CAP",23,"Leozinho","Leonardo Caetano Silva",5],
  ["CAP",24,"Kevin Viveros","Kevin Estiben Viveros Rodallega",5],
  ["CAP",25,"Jorge Rivaldo","Jorge Luis Rivaldo Pinto",5],
  ["CAP",26,"Renan Peixoto","Renan Peixoto Nepomuceno",5],
  ["CAP",27,"Felipe Chiqueti","Felipe Chiqueti Bandeira",5],
  ["CAP",28,"Bruno Baldini","Bruno Gonçalves Baldini",5],
  ["CAP",29,"Alemão","Kauan Felipe Klisman Rocha",5],
  ["SAN",0,"Diógenes","Diogenes Vinicius da Silva",6],
  ["SAN",1,"Gabriel Brazão","Gabriel Nascimento Resende Brazao",6],
  ["SAN",2,"João Paulo","Joao Paulo Silva Martins",6],
  ["SAN",3,"Rodinei","Rodinei Marcelo de Almeida",6],
  ["SAN",4,"João Ananias","João Paulo Ananias Bento",6],
  ["SAN",5,"João Alencar","João Alencar Santos Paes da Costa",6],
  ["SAN",6,"Lucas Veríssimo","Lucas Verissimo da Silva",6],
  ["SAN",7,"Willian Arão","Willian Souza Arao da Silva",6],
  ["SAN",8,"Luan Peres","Luan Peres Petroni",6],
  ["SAN",9,"Gonzalo Escobar","Gonzalo Daniel Escobar",6],
  ["SAN",10,"Igor Vinícius","Igor Vinicius de Souza",6],
  ["SAN",11,"Vini Lira","Vinícius Rodrigues Lira",6],
  ["SAN",12,"Arthur Melo","Arthur Henrique Ramos de Oliveira Melo",6],
  ["SAN",13,"Gustavinho","Gustavo Henrique Pereira",6],
  ["SAN",14,"Gabriel Menino","Gabriel Vinicius Menino",6],
  ["SAN",15,"Gabriel Bontempo","Gabriel Morais Silva Bontempo",6],
  ["SAN",16,"Christian Oliva","Christian Gabriel Oliva Gimenez",6],
  ["SAN",17,"João Schmidt","Joao Felipe Schmidt Urbano",6],
  ["SAN",18,"Lima","Vinicius Moreira de Lima",6],
  ["SAN",19,"Thaciano","Thaciano Mickael da Silva",6],
  ["SAN",20,"Miguelito","Miguel Angel Terceros Acuna",6],
  ["SAN",21,"Benjamín Rollheiser","Benjamin Rollheiser",6],
  ["SAN",22,"Álvaro Barreal","Alvaro Martin Barreal",6],
  ["SAN",23,"Neymar","Neymar da Silva Santos Junior",6],
  ["SAN",24,"Gabigol","Gabriel Barbosa Almeida",6],
  ["SAN",25,"Everton Cebolinha","Everton Sousa Soares",6],
  ["SAN",26,"Rony","Ronielson da Silva Barbosa",6],
  ["SAN",27,"Gustavo Caballero","Gustavo Ruben Caballero Gonzalez",6],
  ["SAN",28,"Moisés","Moises Vieira da Veiga",6],
  ["SAN",29,"Davi Fernandes","Davi Fernandes Cavalcante Ribeiro",6],
  ["CRU",0,"Cássio","Cassio Ramos",0],
  ["CRU",1,"Léo Aragão","Leonardo de Aragão Carvalho",0],
  ["CRU",2,"Vitor Lamounier","Vitor Lamounier Rego",0],
  ["CRU",3,"Otávio","Otavio Eleodoro Rezende Costa",0],
  ["CRU",100,"Fabrício Bruno","Fabricio Bruno Soares de Faria",0],
  ["CRU",101,"Lucas Villalba","Lucas Hernan Villalba",0],
  ["CRU",102,"Matías Viña","Matias Nicolas Viña Susperreguy",0],
  ["CRU",103,"Kauã Moraes","Kauã Moraes Silva",0],
  ["CRU",104,"Fagner","Fagner Conserva Lemos",0],
  ["CRU",105,"William","William de Asevedo Furtado",0],
  ["CRU",106,"Jonathan Jesus","Jonathan de Jesus Alves",0],
  ["CRU",107,"João Marcelo","Joao Marcelo Messias Ferreira",0],
  ["CRU",108,"Felipe de Morais","Felipe de Morais Barbosa Penna dos Santos",0],
  ["CRU",200,"Matheus Pereira","Matheus Fellipe Costa Pereira",0],
  ["CRU",201,"Gerson","Gerson Santos da Silva",0],
  ["CRU",202,"Lucas Romero","Lucas Daniel Romero",0],
  ["CRU",203,"Matheus Henrique","Matheus Henrique de Souza",0],
  ["CRU",204,"Lucas Silva","Lucas Silva Borges",0],
  ["CRU",205,"Zé Lucas","Jose Lucas Gomes da Silva",0],
  ["CRU",300,"Kaio Jorge","Kaio Jorge Pinto Ramos",0],
  ["CRU",301,"Luciano Rodríguez","Luciano Rodriguez Rosales",0],
  ["CRU",302,"Gabriel Pec","Gabriel Fortes Chaves",0],
  ["CRU",303,"Keny Arroyo","Keny Alexander Arroyo Alvarado",0],
  ["CRU",304,"Luis Sinisterra","Luis Fernando Sinisterra Lucumi",0],
  ["CRU",305,"Neiser Villarreal","Neiser David Villareal Quinones",0],
  ["CRU",306,"Wanderson","Wanderson Maciel Sousa Campos",0],
  ["CRU",307,"Bruno Rodrigues","Bruno Rafael Rodrigues do Nascimento",0],
  ["CRU",308,"Marquinhos","Marcus Vinicius Oliveira Alencar",0],
  ["CRU",309,"Kaique Kenji","Kaique Kenji Takamura Correa",0],
  ["CRU",310,"João Costa","João Francisco Nóbrega Costa",4],
  ["CRU",500,"Gabriel Rojas","GABRIEL HERNAN ROJAS",0],
  ["CRU",501,"Wesley","Wesley Gassova Ribeiro Teixeira",0],
  ["CRU",502,"Gustavo Alves","Gustavo Alves Inacio",0],
  ["CRU",503,"Vitão","Vitor Hugo de Oliveira Costa",0],
  ["CRU",504,"João Gabriel","João Gabriel E Costa Cesco",0],
  ["FLA",0,"Agustín Rossi","Agustin Daniel Rossi",1],
  ["FLA",1,"Andrew","Andrew Nathan Vasconcelos de Araujo",1],
  ["FLA",2,"Dyogo Alves","Francisco Dyogo Bento Alves",1],
  ["FLA",100,"Léo Ortiz","Leonardo Rech Ortiz",1],
  ["FLA",101,"Léo Pereira","Leonardo Pereira",1],
  ["FLA",102,"Varela","Guillermo Varela Olivera",1],
  ["FLA",103,"Alex Sandro","Alex Sandro Lobo Silva",1],
  ["FLA",104,"Danilo","Danilo Luiz da Silva",1],
  ["FLA",105,"Emerson Royal","Emerson Aparecido Leite de Souza Junior",1],
  ["FLA",106,"Ayrton Lucas","Ayrton Lucas Dantas de Medeiros",1],
  ["FLA",107,"Vitão","Vitor Eduardo da Silva Matos",1],
  ["FLA",200,"Arrascaeta","Giorgian Daniel de Arrascaeta Benedetti",1],
  ["FLA",201,"Jorginho","Jorge Luiz Frello Filho",1],
  ["FLA",202,"Erick Pulgar","Erick Antonio Pulgar Farfan",1],
  ["FLA",203,"Lucas Paquetá","Lucas Tolentino Coelho de Lima",1],
  ["FLA",204,"Nicolás de la Cruz","Diego Nicolas de La Cruz Arcosa",1],
  ["FLA",205,"Jorge Carrascal","Jorge Andres Carrascal Guardo",1],
  ["FLA",206,"Saúl Ñíguez","Saul Niguez Esclapez",1],
  ["FLA",207,"Evertton Araújo","Evertton Gustavo Fernandes Araujo",1],
  ["FLA",300,"Pedro","Pedro Guilherme Abreu dos Santos",1],
  ["FLA",301,"Samuel Lino","Samuel Dias Lino",1],
  ["FLA",302,"Luiz Araújo","Luiz de Araujo Guimaraes Neto",1],
  ["FLA",303,"Bruno Henrique","Bruno Henrique Pinto",1],
  ["FLA",304,"Gonzalo Plata","Gonzalo Jordy Plata Jimenez",1],
  ["FLA",305,"Joaquín Freitas","Joaquin Freitas",1],
  ["FLA",500,"Anthony Valencia","Anthony Lenin Valencia Bajana",1],
  ["FLA",501,"João Victor","João Victor de Souza Cunha",1],
  ["COR",0,"Hugo Souza","Hugo de Souza Nogueira",2],
  ["COR",1,"Kauê Camargo","Kauê Vinicius de Souza Camargo",2],
  ["COR",100,"Matheuzinho","Matheus Franca Silva",2],
  ["COR",101,"Gustavo Henrique","Gustavo Henrique Vernes",2],
  ["COR",102,"André Ramalho","Andre Ramalho Silva",2],
  ["COR",103,"Matheus Bidu","Matheus Lima Beltrao Oliveira",2],
  ["COR",104,"Fabrizio Angileri","Fabrizio German Angileri",2],
  ["COR",105,"Hugo Farias","Hugo Ferreira de Farias",2],
  ["COR",106,"João Pedro Tchoca","Joao Pedro de Sousa Rodrigues",2],
  ["COR",107,"Pedro Milans","Pedro Milans Carambula",2],
  ["COR",200,"Rodrigo Garro","Rodrigo Garro",2],
  ["COR",201,"Breno Bidon","Breno de Souza Bidon",2],
  ["COR",202,"Raniele","Raniele Almeida Melo",2],
  ["COR",203,"André","André Luiz Santos Dias",2],
  ["COR",204,"André Carrillo","Andre Martin Carrillo Diaz",2],
  ["COR",205,"Allan","Allan Rodrigues de Souza",2],
  ["COR",206,"Matheus Pereira","Matheus Pereira da Silva",2],
  ["COR",207,"Charles","Charles Rigon Matos",2],
  ["COR",208,"Dieguinho","Diego da Cruz Lopes",2],
  ["COR",209,"Alex Santana","Alex Paulo Menezes Santana",2],
  ["COR",210,"Zakaria Labyad","Zakaria Labyad",2],
  ["COR",300,"Yuri Alberto","Yuri Alberto Monteiro da Silva",2],
  ["COR",301,"Memphis Depay","Memphis Depay",2],
  ["COR",302,"Kaio César","Kaio Cesar Andrade Lima",2],
  ["COR",303,"Vitinho","Victor Vinicius Coelho Santos",2],
  ["COR",304,"Jesse Lingard","Jesse Ellis Lingard",2],
  ["COR",305,"Pedro Raul","Pedro Raul Garay da Silva",2],
  ["COR",306,"Gui Negão","Guilherme William Silva Inacio",2],
  ["COR",307,"Kayke","Kayke Ferrari Guimaraes",2],
  ["COR",500,"Felipe Longo","Felipe Longo Fernandes da Silva",2],
  ["COR",501,"Gabriel Paulista","Gabriel Armando de Abreu",2],
  ["PAL",0,"Carlos Miguel","Carlos Miguel dos Santos Pereira",3],
  ["PAL",1,"Marcelo Lomba","Marcelo Lomba do Nascimento",3],
  ["PAL",2,"Bruno Bertinato","Bruno Oliveira Bertinato",3],
  ["PAL",100,"Gustavo Gómez","Gustavo Raul Gomez Portillo",3],
  ["PAL",101,"Murilo","Murilo Cerqueira Paim",3],
  ["PAL",102,"Agustín Giay","Agustin Giay",3],
  ["PAL",103,"Joaquín Piquerez","Joaquin Piquerez Moreira",3],
  ["PAL",104,"Alexander Barboza","Alexander Nahuel Barboza Ullua",3],
  ["PAL",105,"Bruno Fuchs","Bruno de Lara Fuchs",3],
  ["PAL",106,"Khellven","Khellven Douglas Silva Oliveira",3],
  ["PAL",107,"Arthur Gabriel","Arthur Gabriel Santana Marcolino",3],
  ["PAL",108,"Benedetti","Luis Gustavo Roncholeta Benedetti",3],
  ["PAL",109,"Jefté","Jefté Vital da Silva Dias",3],
  ["PAL",200,"Marlon Freitas","Marlon Rodrigues Freitas",3],
  ["PAL",201,"Lucas Evangelista","Lucas Evangelista Santana de Oliveira",3],
  ["PAL",202,"Andreas Pereira","Andreas Hugo Hoelgebaum Pereira",3],
  ["PAL",203,"Maurício","Mauricio Magalhaes Prado",3],
  ["PAL",204,"Felipe Anderson","Felipe Anderson Pereira Gomes",3],
  ["PAL",205,"Emiliano Martínez","Emiliano Martinez Toranza",3],
  ["PAL",206,"Erick Belé","Erick Machado Belé",3],
  ["PAL",207,"Larson","Larson Torna Ferreira dos Santos",3],
  ["PAL",208,"Luís Pacheco","Luis Felipe Pacheco da Costa",3],
  ["PAL",300,"Flaco López","Jose Manuel Alberto Lopez",3],
  ["PAL",301,"Jhon Arias","Jhon Adolfo Arias Andrade",3],
  ["PAL",302,"Ramón Sosa","Ramon Sosa Acosta",3],
  ["PAL",303,"Vitor Roque","Vitor Hugo Roque Ferreira",3],
  ["PAL",304,"Paulinho","Paulo Henrique Sampaio Filho",3],
  ["PAL",305,"Fabiano","Fabiano Rodrigues Pereira",3],
  ["PAL",306,"Heittor","Heittor Vinicius da Silva Nunes",3]
];
// Os dois clubes usam IDs Transfermarkt para cruzar biografia e ficha de scout.
const expansionOffset=clubs.length-expansion2026.length;
rosterMembership.push(...expansion2026.flatMap((team,index)=>team.map(player=>
  [clubs[expansionOffset+index].short,player.id,player.name,player.identity,7+index])));
function validateRoster(teams=roster,memberships=rosterMembership){
  const identities=new Set();
  const byClubId=new Map();
  const providerIds=new Map();
  for(const [club,id,name,identity,source] of memberships){
    const key=club+':'+id;
    const person=identity.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim();
    if(!clubs.some(team=>team.short===club)||!Number.isInteger(id)||!name||!person||
       !membershipSources[source]?.startsWith('https://')||byClubId.has(key)||identities.has(person)){
      throw Error('Vínculo inválido ou duplicado: '+club+' / '+name);
    }
    byClubId.set(key,name);
    identities.add(person);
  }
  for(const [index,players] of teams.entries()){
    const club=clubs[index].short;
    for(const player of players){
      const key=club+':'+player.id;
      if(byClubId.get(key)!==player.name){
        throw Error('Jogador sem vínculo confirmado: '+club+' / '+player.name);
      }
      byClubId.delete(key);
      const {source,scout}=playerProfile(index,player);
      const transfermarktId=source?.match(/\/spieler\/(\d+)/)?.[1];
      for(const [provider,id] of [['transfermarkt',transfermarktId],['fotmob',scout?.sourceId]]){
        if(!id)continue;
        const providerKey=provider+':'+id;
        if(providerIds.has(providerKey)&&(index>=expansionOffset||providerIds.get(providerKey)>=expansionOffset)){
          throw Error('Perfil de atleta duplicado: '+club+' / '+player.name);
        }
        providerIds.set(providerKey,index);
      }
    }
  }
  if(teams.length!==clubs.length||byClubId.size)throw Error('Vínculos sem jogador correspondente no elenco.');
}
validateRoster();
const backFour=['LD','ZAG','ZAG','LE'];
const formations={
  '4-4-2':[['GOL'],backFour,['MD','VOL','MC','ME'],['ATA','ATA']],
  '4-3-3':[['GOL'],backFour,['VOL','MC','MEI'],['PD','ATA','PE']],
  '3-5-2':[['GOL'],['ZAG','ZAG','ZAG'],['MD','VOL','MC','MEI','ME'],['ATA','ATA']],
  '4-2-3-1':[['GOL'],backFour,['VOL','VOL'],['PD','MEI','PE'],['ATA']],
  '4-1-4-1':[['GOL'],backFour,['VOL'],['MD','MC','MC','ME'],['ATA']],
  '4-3-1-2':[['GOL'],backFour,['MC','VOL','MC'],['MEI'],['ATA','ATA']],
  '3-4-2-1':[['GOL'],['ZAG','ZAG','ZAG'],['MD','VOL','MC','ME'],['PD','PE'],['ATA']],
  '3-4-3':[['GOL'],['ZAG','ZAG','ZAG'],['MD','VOL','MC','ME'],['PD','ATA','PE']],
  '5-3-2':[['GOL'],['LD','ZAG','ZAG','ZAG','LE'],['VOL','MC','MEI'],['ATA','ATA']],
  '5-4-1':[['GOL'],['LD','ZAG','ZAG','ZAG','LE'],['MD','VOL','MC','ME'],['ATA']]
};
const clubDefaults=[
  {formation:'4-2-3-1',names:['Otávio','William','Fabrício Bruno','Jonathan Jesus','Gabriel Rojas','Lucas Romero','Gerson','Keny Arroyo','Matheus Pereira','Bruno Rodrigues','Kaio Jorge']},
  {formation:'4-2-3-1',names:['Agustín Rossi','Varela','Léo Ortiz','Léo Pereira','Alex Sandro','Erick Pulgar','Jorginho','Jorge Carrascal','Arrascaeta','Samuel Lino','Pedro']},
  {formation:'4-3-3',names:['Hugo Souza','Matheuzinho','João Pedro Tchoca','Gustavo Henrique','Fabrizio Angileri','Raniele','Breno Bidon','Rodrigo Garro','Kaio César','Yuri Alberto','Matheus Bidu']},
  {formation:'3-4-3',names:['Carlos Miguel','Alexander Barboza','Gustavo Gómez','Murilo','Agustín Giay','Marlon Freitas','Lucas Evangelista','Arthur Gabriel','Jhon Arias','Flaco López','Ramón Sosa']},
  {formation:'3-4-2-1',names:['Mycael','João Dantas','Felipe Aguirre','Lucas Esquivel','Gastón Benavídez','Jadson','João Cruz','Steven Mendoza','Kerwin Vargas','Bruno Zapelli','Kevin Viveros']},
  {formation:'4-2-3-1',names:['Diógenes','Rodinei','João Ananias','Willian Arão','Luan Peres','Gustavinho','Arthur Melo','Gabriel Bontempo','Neymar','Everton Cebolinha','Gabigol']},
  {formation:'4-4-2',names:['Everson','Natanael','Ruan Tressoldi','Vitão','Renan Lodi','Igor Gomes','Alan Franco','Fred','Bernard','Tomás Cuello','Thiago Borbas']},
  {formation:'4-2-3-1',names:['Fábio','Guga','Thiago Silva','Ignácio','Renê','Martinelli','Hércules','Agustín Canobbio','Luciano Acosta','Jefferson Savarino','Hulk']}
];
const startingRoles=[
  {},
  {'Jorge Carrascal':'PD','Jorginho':'VOL'},
  {'Matheus Bidu':'PE'},
  {'Lucas Evangelista':'MC'},
  {'Bruno Zapelli':'PE','Steven Mendoza':'ME'},
  {'Gustavinho':'VOL'}
];
for(const [club,roles] of startingRoles.entries()){
  for(const [name,role] of Object.entries(roles)){
    const player=roster[club].find(candidate=>candidate.name===name);
    if(!player.roles.includes(role))player.roles.push(role);
  }
}

const marketPeers=roster.flatMap((team,club)=>team.map(player=>{
  const profile=playerProfile(club,player);
  return {club,role:player.roles[0],age:profile.age??Infinity,value:profile.marketValue};
}));

const legacyMarketPeers=marketPeers.filter(peer=>peer.club<expansionOffset);
for(const [club,team] of roster.entries()){
  for(const player of team){
    const pilot=pilotRatings[club]?.[player.name];
    const profile=playerProfile(club,player);
    if(club<expansionOffset&&pilot===undefined&&(!profile.scout||!Object.keys(profile.scout.blocks).length))continue;
    const role=player.roles[0];
    const market=marketRating(role,profile.age,profile.marketValue,club<expansionOffset?legacyMarketPeers:marketPeers);
    player.level=reviewOverall(role,profile.scout,market,pilot??player.level,pilot!==undefined||club>=expansionOffset);
  }
}

export { clubs, roster, formations, clubDefaults };
