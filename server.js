const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const rooms = new Map();
const ipl = require("./ipl");
// Sample player pools, not official current rosters or ratings.
const pools = {
 IPL: [['Virat Kohli','Batter',96],['Jasprit Bumrah','Bowler',96],['Rohit Sharma','Batter',92],['MS Dhoni','Wicketkeeper',90],['Rashid Khan','Bowler',94],['Hardik Pandya','All-rounder',92],['Shubman Gill','Batter',92],['Travis Head','Batter',93],['Suryakumar Yadav','Batter',94],['Rishabh Pant','Wicketkeeper',91],['Pat Cummins','Bowler',92],['Andre Russell','All-rounder',91],['Jos Buttler','Wicketkeeper',93],['Sunil Narine','All-rounder',93],['Ravindra Jadeja','All-rounder',92],['Yashasvi Jaiswal','Batter',91],['Kuldeep Yadav','Bowler',90],['Mitchell Starc','Bowler',92],['Glenn Maxwell','All-rounder',89],['KL Rahul','Wicketkeeper',90],['Axar Patel','All-rounder',89],['Mohammed Shami','Bowler',90],['Sanju Samson','Wicketkeeper',91],['Nicholas Pooran','Wicketkeeper',93],['David Miller','Batter',88],['Arshdeep Singh','Bowler',89],['Heinrich Klaasen','Wicketkeeper',93],['Rinku Singh','Batter',87],['Trent Boult','Bowler',91],['Marcus Stoinis','All-rounder',88]],
 WCL: [['Yuvraj Singh','All-rounder',95],['AB de Villiers','Wicketkeeper',97],['Shahid Afridi','All-rounder',94],['Chris Gayle','Batter',96],['Brett Lee','Bowler',94],['Suresh Raina','Batter',92],['Dwayne Bravo','All-rounder',92],['Harbhajan Singh','Bowler',91],['Kevin Pietersen','Batter',94],['Dale Steyn','Bowler',96],['Jacques Kallis','All-rounder',97],['Shane Watson','All-rounder',93],['Misbah-ul-Haq','Batter',89],['Robin Uthappa','Wicketkeeper',88],['Irfan Pathan','All-rounder',90],['Yusuf Pathan','All-rounder',90],['Shoaib Malik','All-rounder',91],['Imran Tahir','Bowler',91],['Tillakaratne Dilshan','Batter',92],['Kumar Sangakkara','Wicketkeeper',96],['Mahela Jayawardene','Batter',95],['Martin Guptill','Batter',90],['Ross Taylor','Batter',92],['Lasith Malinga','Bowler',95],['Eoin Morgan','Batter',91],['Aaron Finch','Batter',92],['Brendon McCullum','Wicketkeeper',94],['Hashim Amla','Batter',94],['Morne Morkel','Bowler',90],['Muttiah Muralitharan','Bowler',97]]
};
const ROUND_MS=20000, MAX_SQUAD=25, START_BUDGET=130;
function startAuction(r){
 const teams=r.league==='IPL'?ipl.teams.map(t=>{const owner=r.players.find(p=>p.team===t.id);return {...t,token:owner?.token||'ai-'+t.id,owner:owner?.name||null,bot:!owner&&r.fillAI,active:!!owner||r.fillAI,budget:START_BUDGET,squad:[]};}):r.players.map(p=>({id:p.name,name:p.name,token:p.token,owner:p.name,active:true,bot:false,budget:120,squad:[]}));
 const pool=r.league==='IPL'?ipl.players.map(p=>({...p})):pools.WCL.map(([name,role,rating])=>({name,role,rating,base:2}));
 for(let i=pool.length-1;i>0;i--){const j=crypto.randomInt(i+1);[pool[i],pool[j]]=[pool[j],pool[i]];}
 r.auction={teams,pool,index:0,price:0,leader:null,passed:[],deadline:Date.now()+ROUND_MS,botAt:Date.now()+1500,history:[],done:false};
}
function nextLot(r){const a=r.auction;if(!a||a.done)return;const lot=a.pool[a.index];const winner=a.teams.find(p=>p.token===a.leader);if(winner){winner.budget=Math.round((winner.budget-a.price)*10)/10;winner.squad.push({...lot,price:a.price});}a.history.push({player:lot.name,winner:winner?.id||null,price:winner?a.price:0});a.index++;a.leader=null;a.price=0;a.passed=[];a.deadline=Date.now()+ROUND_MS;a.botAt=Date.now()+1500;if(a.index>=a.pool.length||a.teams.filter(t=>t.active).every(p=>p.squad.length>=MAX_SQUAD||p.budget<0.5))a.done=true;}
function eligible(a){const min=a.leader?a.price+0.5:a.pool[a.index].base;return a.teams.filter(p=>p.active&&p.token!==a.leader&&!a.passed.includes(p.token)&&p.squad.length<MAX_SQUAD&&p.budget>=min);}
function advance(r){const a=r.auction;if(!a||a.done)return;if(Date.now()>=a.deadline||!eligible(a).length){nextLot(r);return;}if(Date.now()>=a.botAt){const bots=eligible(a).filter(t=>t.bot);a.botAt=Date.now()+1500; if(bots.length){const price=a.leader?a.price+0.5:a.pool[a.index].base;const t=bots[crypto.randomInt(bots.length)];const reserve=Math.max(0,11-t.squad.length-1)*0.5;const cap=a.pool[a.index].base===2?7:3; if(price<=Math.min(cap,t.budget-reserve)&&crypto.randomInt(100)<42){a.price=price;a.leader=t.token;a.deadline=Date.now()+ROUND_MS;}else a.passed.push(t.token);}}if(!eligible(a).length)nextLot(r);}
function auctionView(r,token){const a=r.auction;if(!a)return null;return {index:a.index,total:a.pool.length,lot:a.done?null:a.pool[a.index],price:a.price,nextBid:a.done?0:a.leader?a.price+0.5:a.pool[a.index].base,leader:a.teams.find(p=>p.token===a.leader)?.id||null,youLead:a.leader===token,youPassed:a.passed.includes(token),remaining:Math.max(0,Math.ceil((a.deadline-Date.now())/1000)),done:a.done,history:a.history.slice(-6),maxSquad:MAX_SQUAD,teams:a.teams.map(p=>({id:p.id,name:p.name,owner:p.owner,bot:p.bot,active:p.active,you:p.token===token,budget:p.budget,squad:p.squad}))};}

const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const code = () => Array.from({length:6},()=>alphabet[crypto.randomInt(alphabet.length)]).join('');
const clean = (v,n) => typeof v === 'string' ? v.trim().slice(0,n) : '';
const view = (r, token) => ({code:r.code,name:r.name,league:r.league,visibility:r.visibility,max:r.max,started:r.started,auction:auctionView(r,token),host:r.host===token,fillAI:r.fillAI,teams:r.league==='IPL'?ipl.teams.map(t=>({...t,budget:130,owner:r.players.find(p=>p.team===t.id)?.name||null,you:r.players.some(p=>p.team===t.id&&p.token===token)})):[],players:r.players.map(p=>({name:p.name,team:p.team,ready:p.ready,host:p.token===r.host,you:p.token===token}))});
function remove(r,token){r.players=r.players.filter(p=>p.token!==token);if(!r.players.length){rooms.delete(r.code);return;}if(r.host===token)r.host=r.players[0].token;const t=r.auction?.teams.find(t=>t.token===token);if(t){t.owner=null;t.bot=!!r.fillAI;t.active=t.bot;if(!t.active&&r.auction.leader===token){r.auction.leader=null;r.auction.price=0;r.auction.deadline=Date.now()+ROUND_MS;}advance(r);}}
const prune=()=>{const now=Date.now();for(const r of rooms.values())for(const p of [...r.players])if(now-p.seen>120000)remove(r,p.token);};
setInterval(prune,30000).unref();setInterval(()=>{for(const r of rooms.values())advance(r);},1000).unref();
const server=http.createServer(async(req,res)=>{
 const send=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data));};
 const fail=(message,status=400)=>send(status,{error:message});
 try{
 const url=new URL(req.url,'http://localhost');
 if(!url.pathname.startsWith('/api/')){const files={'/':'index.html','/style.css':'style.css','/app.js':'app.js'};const file=files[url.pathname];if(!file){res.writeHead(404);return res.end('Not found');}res.writeHead(200,{'Content-Type':file.endsWith('.css')?'text/css':file.endsWith('.js')?'text/javascript':'text/html; charset=utf-8'});return res.end(fs.readFileSync(path.join(__dirname,'public',file)));}
 prune();
 if(req.method==='GET'&&url.pathname==='/api/rooms')return send(200,[...rooms.values()].filter(r=>r.visibility==='public'&&!r.started&&r.players.length<r.max).map(r=>({code:r.code,name:r.name,league:r.league,max:r.max,count:r.players.length})));
 if(req.method!=='POST')return fail('Unknown endpoint',404);
 let raw='';for await(const chunk of req){raw+=chunk;if(raw.length>8192)return fail('Request too large',413);}let b;try{b=JSON.parse(raw||'{}');}catch{return fail('Invalid request');}if(!b||typeof b!=='object')return fail('Invalid request');
 const action=url.pathname.slice(5), name=clean(b.player,24), roomCode=clean(b.code,6).toUpperCase();
 if(action==='create'||action==='join'){
  if(!name)return fail('Enter a display name.');
  let r;
  if(action==='create'){
   if(rooms.size>=500)return fail('Server is full. Try again later.',503);
   if(!['IPL','WCL'].includes(b.league)||!['public','private'].includes(b.visibility)||!Number.isInteger(b.max)||b.max<2||b.max>10)return fail('Invalid room settings.');
   let c;do{c=code();}while(rooms.has(c));r={code:c,name:clean(b.name,40)||`${name}'s room`,league:b.league,visibility:b.visibility,max:b.max,started:false,host:null,fillAI:b.league==='IPL'&&b.fillAI===true,players:[]};rooms.set(c,r);
  }else{r=rooms.get(roomCode);if(!r||r.started||r.players.length>=r.max)return fail('Room not found, full, or already started.',404);}
  const token=crypto.randomUUID();if(!r.host)r.host=token;r.players.push({token,name,team:null,ready:false,seen:Date.now()});return send(200,{token,room:view(r,token)});
 }
 const r=rooms.get(roomCode), p=r?.players.find(p=>p.token===b.token);if(!p)return fail('Your room session has expired.',404);p.seen=Date.now();
 if(action==='leave'){remove(r,p.token);return send(200,{ok:true});}
 if(action==='team'){if(r.started||r.league!=='IPL')return fail('Team selection closed.');if(!ipl.teams.some(t=>t.id===b.team))return fail('Choose an IPL team.');if(r.players.some(x=>x!==p&&x.team===b.team))return fail('This team has already been taken.',409);p.team=b.team;p.ready=false;}
 else if(action==='ready'){if(r.started)return fail('Auction already started.');if(r.league==='IPL'&&!p.team)return fail('Choose an IPL team first.');p.ready=!p.ready;}
 else if(action==='start'){if(r.host!==p.token)return fail('Only the host can start.',403);if(r.started)return fail('Already started.');if(r.players.length<2||!r.players.every(x=>x.ready))return fail('At least two players must join and everyone must be ready.');r.started=true;startAuction(r);}
 else if(action==='bid'||action==='pass'){
  const a=r.auction;if(!a||a.done)return fail('Auction not active.');advance(r);if(a.done||b.lot!==a.index)return fail('This lot has ended. Try the next player.',409);
  const t=a.teams.find(t=>t.token===p.token);if(!t||!t.active)return fail('Team unavailable.');if(a.leader===p.token||a.passed.includes(p.token))return fail('You cannot act on this lot.');
  if(action==='pass'){a.passed.push(p.token);}else {const price=a.leader?a.price+0.5:a.pool[a.index].base;if(t.budget<price||t.squad.length>=MAX_SQUAD)return fail('Not enough budget or squad slots.');if(b.price!==price)return fail('Bid changed. Check the new price.',409);a.price=price;a.leader=p.token;a.deadline=Date.now()+ROUND_MS;}
  advance(r);
 }else if(action==='state'){advance(r);}else return fail('Unknown action',404);
 return send(200,{room:view(r,p.token)});
 }catch(e){console.error(e);return fail('Server error',500);}
});
server.on('error',e=>{console.error('Could not start:',e.message);process.exit(1)});server.listen(process.env.PORT===undefined?3000:Number(process.env.PORT),'0.0.0.0',()=>{const url='http://127.0.0.1:'+server.address().port;console.log('EZAM is running at '+url);if(process.env.EZAM_OPEN==='1'&&process.platform==='win32'){require('node:child_process').exec('start "" "'+url+'"',{shell:'cmd.exe'},e=>{if(e)console.log('Open the displayed address manually.');});}});
