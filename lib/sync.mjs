const seed=[
['Walker Kessler','Los Angeles Lakers','REB',7,20,11.2,-700],['Shai Gilgeous-Alexander','Oklahoma City Thunder','PTS',25,18,32.3,-416],['Luka Dončić','Los Angeles Lakers','PTS',25,18,35.5,-472],['Tari Eason','Houston Rockets','PTS',6,17,10.4,-368],['Jayson Tatum','Boston Celtics','PTS',20,17,26.1,-650],['Kyle Kuzma','Milwaukee Bucks','3PM',1,17,1.8,-495],['Zach LaVine','Sacramento Kings','REB',3,16,3.6,-180],['Austin Reaves','Los Angeles Lakers','3PM',1,18,2.2,-690],['Zach LaVine','Sacramento Kings','PTS',12,17,19.7,-583],['Fred VanVleet','Houston Rockets','3PM',2,19,3,-332],['Luka Dončić','Los Angeles Lakers','AST',5,20,7.8,-523],['Paul George','Boston Celtics','REB',3,19,5,-710],['Kyshawn George','Washington Wizards','PTS',10,19,17.9,-630],['Kevin Durant','Houston Rockets','PTS',15,18,21.2,-547],['Ausar Thompson','Detroit Pistons','REB',5,19,8.3,-780],["Day'Ron Sharpe",'Brooklyn Nets','PTS',6,16,9.8,-445],['Naz Reid','Charlotte Hornets','PTS',12,19,17.9,-720],['Isaiah Hartenstein','Oklahoma City Thunder','REB',8,16,10.9,-670],['Cameron Johnson','Denver Nuggets','PTS',8,17,13.2,-377],['Walker Kessler','Los Angeles Lakers','PTS',10,18,13.2,-231],['Jared McCain','Oklahoma City Thunder','PTS',8,17,13.7,-790],['Nikola Jokić','Denver Nuggets','3PM',1,17,1.2,-285],['Jeremiah Fears','New Orleans Pelicans','AST',4,16,5.8,-382],['Jaime Jaquez Jr.','Milwaukee Bucks','3PM',1,18,1.8,-282],['Austin Reaves','Los Angeles Lakers','PTS',15,19,23.2,-573],['Alperen Şengün','Houston Rockets','REB',7,19,9.3,-383],['Zion Williamson','New Orleans Pelicans','REB',4,19,5.7,-385],['Danny Wolf','Brooklyn Nets','3PM',1,19,1.7,-478]];
const props=seed.map((a,i)=>({id:i,name:a[0],team:a[1],stat:a[2],target:a[3],hits:a[4],avg:a[5],odds:a[6]}));
const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const dateISO=d=>{const a=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(d);const get=k=>a.find(x=>x.type===k).value;return `${get('year')}-${get('month')}-${get('day')}`};

const k=(date,id)=>`${date}|${id}`;
const API='https://site.api.espn.com/apis/site/v2/sports/basketball/nba';
async function api(path){let r=await fetch(API+path,{cache:'no-store',signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error('HTTP '+r.status);return r.json()}
function rosterNames(obj){let out=[];function walk(x){if(!x||typeof x!=='object')return;if(Array.isArray(x)){x.forEach(walk);return}if((x.fullName||x.displayName)&&x.id&&(!x.team||x.position||x.jersey))out.push(x.fullName||x.displayName);for(let key of ['athletes','items','players'])if(x[key])walk(x[key])}walk(obj.athletes||obj);return [...new Set(out.map(norm))]}
function parseValue(raw,stat){if(raw===undefined||raw===null||raw===''||raw==='--'||raw==='-')return null;let x=stat==='3PM'?String(raw).split('-')[0]:raw;return /^\d+$/.test(String(x))?Number(x):null}
function findLabel(labels,stat){let options=stat==='3PM'?['3PT','3PM','3FG','3PTM']:stat==='REB'?['REB','TRB']: [stat];return labels.findIndex(l=>options.includes(String(l).toUpperCase()))}
function importBox(box,date,game,db){let count=0;for(const row of collectPlayerBox(box,date,game)){for(const p of props.filter(p=>norm(p.name)===norm(row.name))){const value=row.stats[p.stat];if(row.status==='played'&&!Number.isInteger(value))continue;db.results[k(date,p.id)]={id:p.id,date,status:row.status,value:row.status==='dnp'?null:value,source:'ESPN final box score',gameId:game.id,team:row.team,opponent:game.name};count++}}return count}

// Collect observed box-score statistics independently of the favorites list.
// A missing stat is null, never an assumed zero.
export function collectPlayerBox(box,date,game){
 const records=new Map();
 for(const team of box?.boxscore?.players||[]){
  for(const block of team.statistics||[]){
   const labels=block.labels||block.names||block.keys||[];
   for(const row of block.athletes||[]){
    const athlete=row.athlete||{},id=String(athlete.id||''),name=athlete.displayName||athlete.fullName;
    if(!id||!name)continue;
    const explicitDnp=row.didNotPlay===true;
    const stats={};
    for(const stat of ['PTS','REB','AST','3PM','STL','BLK']){
     const idx=findLabel(labels,stat);
     stats[stat]=explicitDnp||idx<0?null:parseValue(row.stats?.[idx],stat);
    }
    if(!explicitDnp&&Object.values(stats).every(v=>v===null))continue;
    const previous=records.get(id);const minIndex=labels.findIndex(l=>String(l).toUpperCase()==='MIN');const rawMin=String(row.stats?.[minIndex]??'');const minutes=explicitDnp?null:/^\d+(\.\d+)?$/.test(rawMin)?Number(rawMin):/^\d+:\d{2}$/.test(rawMin)?Number(rawMin.split(':')[0])+Number(rawMin.split(':')[1])/60:null;
    const merged={...previous?.stats,...Object.fromEntries(Object.entries(stats).filter(([,v])=>v!==null))};
    for(const stat of ['PTS','REB','AST','3PM','STL','BLK'])if(!(stat in merged))merged[stat]=null;
    for(const [label,parts] of Object.entries({PR:['PTS','REB'],PA:['PTS','AST'],RA:['REB','AST'],PRA:['PTS','REB','AST']}))merged[label]=parts.every(k=>Number.isInteger(merged[k]))?parts.reduce((sum,k)=>sum+merged[k],0):null;
    const played=Object.values(merged).some(v=>v!==null);
    records.set(id,{playerId:id,name,team:team.team?.displayName||'',teamId:String(team.team?.id||''),date,gameId:game.id,status:played?'played':'dnp',minutes:minutes??previous?.minutes??null,stats:merged,source:'ESPN final box score'});
   }
  }
 }
 return [...records.values()];
}

export async function syncDate(date,{rosters=true}={}){const db={results:{},slates:{}};let score=await api('/scoreboard?dates='+date.replaceAll('-','')+'&limit=100');if(!Array.isArray(score.events))throw Error('Unexpected scoreboard format');let games=score.events.map(e=>{let comp=e.competitions?.[0]||{};return{id:String(e.id),name:e.name||e.shortName||'Game',date:e.date,state:comp.status?.type?.state||e.status?.type?.state||'',final:comp.status?.type?.completed===true||e.status?.type?.completed===true,teams:(comp.competitors||[]).map(c=>({id:String(c.team?.id||''),name:c.team?.displayName||c.team?.name||'',score:c.score,homeAway:c.homeAway||null}))}});let warnings=[],count=0,rosterMap={},playerStats={};for(const g of games.filter(x=>x.final)){try{const box=await api('/summary?event='+encodeURIComponent(g.id));const rows=collectPlayerBox(box,date,g);if(!rows.length)throw Error('No player box scores');playerStats[g.id]=rows;count+=importBox(box,date,g,db)}catch(e){warnings.push('Box score unavailable: '+g.name)}}
if(rosters){const teams=[...new Map(games.filter(g=>g.state==='pre'&&!g.final).flatMap(g=>g.teams).map(t=>[t.id,t])).values()];await Promise.all(teams.filter(t=>t.id).map(async t=>{try{let names=rosterNames(await api('/teams/'+encodeURIComponent(t.id)+'/roster'));if(!names.length)throw Error('Empty roster');rosterMap[t.id]=names}catch(e){warnings.push('Roster unavailable: '+t.name)}}))}
db.slates[date]={games,rosters:rosterMap,warnings,playerStats,at:new Date().toISOString()};db.lastSync=new Date().toISOString();return {date,slate:db.slates[date],results:db.results,count,warnings};}

export {props,dateISO,parseValue,findLabel,importBox};
