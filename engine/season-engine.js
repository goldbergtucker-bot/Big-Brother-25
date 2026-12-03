/*
 * BIG BROTHER 25 CUSTOM SIMULATOR — SEASON ENGINE
 *
 * Follows the 14-week structure of the BB25 (US) wiki page:
 *   Week 1  Premiere night: sixteen houseguests in four nomination competitions
 *           (2 all-female + 2 all-male groups by default), then the surprise
 *           17th houseguest is revealed, the 13 non-nominees play HOH, the HOH
 *           saves two of four nominees, Veto, one of the original sixteen is
 *           expelled after the Veto ceremony, then the live eviction.
 *   Week 2  Nether Region chain (runner-up -> safe houseguest -> Veto-ineligible).
 *   Week 3  Snot-a-Winner (HOH) and Cock-a-Doodle Zoom (Veto winner) punishments.
 *   Week 4  BB Power of Invincibility (Power Path); usable on the Week 4 or 5 evictee.
 *   Week 6  Humili-Week.   Week 7-8 Scary Week Double Eviction & BB Zombies.
 *   Week 7  Classic Jury of Seven.   Week 11 BB Comic-Week (secret HOH, two Vetoes, luxury).
 *   Week 12 Double eviction.  Week 13 Final 5 luxury.  Week 14 Final 4 then 3-part Final HOH.
 * There is no Week 15.
 *
 * Simplifications: the Nether Region chain is applied as runner-up -> A (safe) -> B
 * (Veto-ineligible); Do or Die's failure case hands the return to the other Zombie.
 */
(function(){
  const C=()=>window.Competitions;
  const R=()=>window.RelEngine;
  const CFG=()=>window.BB25_CONFIG;

  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const living=s=>s.houseguests.filter(h=>h.active);
  const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
  const pick=a=>a&&a.length?a[Math.floor(Math.random()*a.length)]:null;
  const hg=(s,id)=>s.houseguests.find(h=>h.id===id)||null;
  const displayName=h=>{const n=`${h?.firstName||""} ${h?.lastName||""}`.trim();return n||`Houseguest ${h?.slot||""}`;};
  const ordinal=n=>{const v=n%100;const suf=v>=11&&v<=13?"th":({1:"st",2:"nd",3:"rd"}[n%10]||"th");return `${n}${suf}`;};

  function snapshot(s){return {
    phase:s.phase,week:s.week,currentHOH:s.currentHOH,originalHOH:s.originalHOH||null,
    nominees:(s.nominees||[]).slice(),intendedTarget:s.intendedTarget||null,backdoorTargetId:s.backdoorTargetId||null,targetHistory:(s.targetHistory||[]).slice(),
    povPlayers:(s.povPlayers||[]).slice(),vetoWinners:(s.vetoWinners||[]).slice(),evictionVotes:(s.evictionVotes||[]).slice(),evicted:(s.evicted||[]).slice(),jury:(s.jury||[]).slice(),
    premiereGroups:JSON.parse(JSON.stringify(s.premiereGroups||[])),
    netherRegion:JSON.parse(JSON.stringify(s.netherRegion||{history:[]})),
    invincibility:s.invincibility?JSON.parse(JSON.stringify(s.invincibility)):null,
    zombies:s.zombies?JSON.parse(JSON.stringify(s.zombies)):null,
    comicWeek:s.comicWeek?JSON.parse(JSON.stringify(s.comicWeek)):null,
    houseguests:s.houseguests.map(h=>({id:h.id,slot:h.slot,firstName:h.firstName,lastName:h.lastName,portraitUrl:h.portraitUrl,gender:h.gender||"",active:h.active,safe:h.safe,nominated:h.nominated,juryMember:h.juryMember,evicted:h.evicted,placement:h.placement,zombie:!!h.zombie,expelled:!!h.expelled,unrevealed:!!h.unrevealed,seventeenth:!!h.seventeenth})),
    finale:s.finale?JSON.parse(JSON.stringify(s.finale)):null
  };}

  function eventData(s,e){
    const ids=a=>Array.isArray(a)?a.slice():[];
    const d={...(e.data||{})};
    d.competition=e.competition?JSON.parse(JSON.stringify(e.competition)):d.competition||null;
    d.participants=ids(e.participants||d.participants);d.nomineeIds=ids(e.nomineeIds||d.nomineeIds||s.nominees);d.povPlayers=ids(e.povPlayers||d.povPlayers||s.povPlayers);
    d.winnerId=e.winnerId||d.winnerId||null;d.hohId=e.hohId||d.hohId||s.currentHOH||null;d.evictedId=e.evictedId||d.evictedId||null;
    if(e.type==="veto-ceremony"){d.vetoUsed=!!(e.vetoUsed ?? d.vetoUsed);d.finalNomineeIds=ids(e.finalNomineeIds||d.finalNomineeIds||e.nomineeIds||d.nomineeIds||s.nominees);}
    if(e.type==="eviction-voting")d.votes=(s.evictionVotes||[]).map(v=>({...v})),d.voterIds=d.votes.map(v=>v.voterId);
    if(e.type==="eviction"){
      d.voteCounts={...(e.voteCounts||d.voteCounts||{})};
      d.tieBreakVoteId=e.tieBreakVoteId||d.tieBreakVoteId||null;
      d.evictedVoteCount=Number(e.evictedVoteCount ?? d.evictedVoteCount ?? 0);
      d.stayVoteCount=Number(e.stayVoteCount ?? d.stayVoteCount ?? 0);
    }
    if(["premiere-nomination","house-save","seventeenth-houseguest"].includes(e.type)) d.premiereGroups=JSON.parse(JSON.stringify(s.premiereGroups));
    if(e.type==="nether-region") d.netherRegion=JSON.parse(JSON.stringify(s.netherRegion));
    if(e.type==="invincibility"||e.type==="invincibility-save") d.invincibility=JSON.parse(JSON.stringify(s.invincibility||{}));
    if(e.type==="zombie-eviction"||e.type==="resurrection-rumble"||e.type==="do-or-die") d.zombies=JSON.parse(JSON.stringify(s.zombies||{}));
    if(e.type==="jury-vote")d.votes=(s._juryVotes||[]).map(v=>({...v})),d.voterIds=d.votes.map(v=>v.voterId),d.finalistIds=living(s).map(h=>h.id);
    if(e.type==="final-decision")d.finalistIds=living(s).map(h=>h.id);
    if(e.type==="winner"){d.runnerUpId=e.runnerUpId||d.runnerUpId||s.finale?.runnerUpId||null;d.afpId=e.afpId||d.afpId||s.finale?.americasFavoriteId||null;d.afpVotes=e.afpVotes||d.afpVotes||s.finale?.americasFavoriteVotes||{};d.thirdPlaceId=e.thirdPlaceId||d.thirdPlaceId||s.finale?.thirdPlaceId||null;}
    return d;
  }
  function log(s,e){const r={id:s.history.length+1,...e};r.snapshot=snapshot(s);r.data=eventData(s,r);s.history.push(r);}

  function ensureState(s){
    s.evicted=Array.isArray(s.evicted)?s.evicted:[];s.jury=Array.isArray(s.jury)?s.jury:[];
    s.nominees=s.nominees||[];s.povPlayers=s.povPlayers||[];s.vetoWinners=s.vetoWinners||[];s.evictionVotes=s.evictionVotes||[];
    s.teams=Array.isArray(s.teams)?s.teams:[];s.history=s.history||[];
    s.premiereGroups=Array.isArray(s.premiereGroups)?s.premiereGroups:[];
    s.netherRegion=s.netherRegion&&typeof s.netherRegion==="object"?s.netherRegion:{history:[]};
    s.invincibility=s.invincibility||null;s.zombies=s.zombies||null;s.comicWeek=s.comicWeek||null;
    s.grudges=Array.isArray(s.grudges)?s.grudges:[];s.backdoorPlan=s.backdoorPlan||null;s._cycle=s._cycle||null;
    s.houseguests.forEach(h=>{h.gender=h.gender||"";h.allianceIds=h.allianceIds||[];h.ratings=h.ratings||{general:50,physical:50,mental:50,social:50,strategic:50};});
  }

  function relationshipScore(s,a,b){const r=s.relationships?.[a.id]?.[b.id]||{friendship:50,trust:50,loyalty:50,respect:50,attraction:0,rivalry:0};return (r.friendship||0)*.30+(r.trust||0)*.25+(r.loyalty||0)*.15+(r.respect||0)*.20+(r.attraction||0)*.10-(r.rivalry||0)*.35;}
  function randomizeRelationships(s){if(s.season.relationshipsRandomized||s.season.relationshipsCustomized)return;s.houseguests.forEach(a=>s.houseguests.forEach(b=>{if(a.id===b.id)return;const r=s.relationships[a.id][b.id];const n=()=>Math.round(Math.random()*40-20);r.friendship=clamp(r.friendship+n(),15,85);r.trust=clamp(r.trust+n(),15,85);r.loyalty=clamp(r.loyalty+n(),15,85);r.respect=clamp(r.respect+n(),15,85);r.rivalry=Math.round(Math.random()*25);r.attraction=Math.round(Math.random()*30);}));s.season.relationshipsRandomized=true;}

  /* ---------------------------- NOMINATIONS / POV (shared) ---------------------------- */
  function planTarget(s,hoh,noms){
    const ranked=noms.map(p=>({p,score:relationshipScore(s,hoh,p)})).sort((a,b)=>a.score-b.score);
    const target=ranked[0]?.p;
    return {text:target?displayName(target):null,id:target?.id||null};
  }
  function chooseNominees(s,hoh,pool){
    const candidates=pool.filter(p=>p.id!==hoh.id&&!p.safe);
    let noms;
    if(R()?.pickNominees){try{noms=R().pickNominees(s,hoh,candidates,Math.min(2,candidates.length));}catch(e){noms=shuffle(candidates).slice(0,2);}}
    else noms=shuffle(candidates).slice(0,2);
    if(noms.length<2){
      const extra=(pool.length?pool:living(s)).filter(p=>p.id!==hoh.id&&!noms.some(n=>n.id===p.id));
      if(extra.length)noms.push(pick(extra));
    }
    return noms;
  }
  function logNominations(s,week,hoh,noms,title,strat){
    noms.forEach(n=>n.nominated=true);
    s.nominees=noms.map(n=>n.id);
    const backdoor=strat?.type==="backdoor"?strat:null;
    const plan=planTarget(s,hoh,noms);
    s.backdoorTargetId=backdoor?backdoor.targetId:null;
    s.backdoorPlan=backdoor?{hohId:hoh.id,targetId:backdoor.targetId,pawnIds:noms.map(n=>n.id),informedIds:(backdoor.informedIds||[]).slice(),reason:backdoor.reason}:null;
    const intendedId=backdoor?backdoor.targetId:(strat?.type==="revenge"?strat.targetId:plan.id);
    const targetName=intendedId?displayName(hg(s,intendedId)):plan.text;
    s._cycle={week,hohId:hoh.id,intendedTargetId:intendedId,backdoor:!!backdoor,nominatedIds:noms.map(n=>n.id),savedByVeto:[]};
    s.intendedTarget=targetName;s.targetHistory=[{text:targetName,reason:backdoor?`Backdoor plan (${backdoor.reason})`:strat?.type==="revenge"?"Revenge":"Initial target"}];
    const lines=[`${displayName(hoh)} nominates ${noms.map(displayName).join(" and ")} for eviction.`];
    if(strat?.line)lines.push(strat.line);
    if(strat?.extra)lines.push(strat.extra);
    log(s,{week,phase:s.phase,type:"nominations",hohId:hoh.id,nomineeIds:s.nominees,intendedTarget:s.intendedTarget,targetHistory:s.targetHistory,backdoorTargetId:s.backdoorTargetId,strategy:strat?.type||null,strategyReason:strat?.reason||null,strategyTargetId:strat?.type==="revenge"?strat.targetId:null,grudgeWeek:strat?.grudgeWeek||null,title:title||"Nomination Ceremony",lines});
  }

  /* ------------- STRATEGIC NOMINATIONS: BACKDOORS & OBVIOUS DUOS -------------
   * Both are OPTIONAL tools that only a strategic HOH will occasionally reach for.
   * Most weeks the HOH simply nominates the way they always did.
   *  - Backdoor: nominate two pawns and hope the Veto is used so the real target goes up as the
   *    replacement. Used against strong competitors (a nominee is guaranteed a Veto spot and
   *    would likely win it and save themselves; a non-nominee only has a random chance to even
   *    play), opposing strategic players and personal rivals.
   *  - Duo: nominate two obviously bonded houseguests (showmance / bromance / best friends)
   *    to split them up or force one to turn on the other.
   */
  const N=v=>Number.isFinite(Number(v))?Number(v):50;
  const relOf=(s,a,b)=>s.relationships?.[a]?.[b]||{};
  // Formal alliance members, or houseguests who are genuinely close (the sim forms few formal alliances).
  function isCloseAlly(s,a,b){
    if(R().isAllyOf&&R().isAllyOf(s,a,b))return true;
    const ab=relOf(s,a,b),ba=relOf(s,b,a);
    const bond=R().bondScore?R().bondScore(s,a,b):50;
    return bond>=54&&N(ab.trust)>=54&&N(ba.trust)>=52;
  }
  function planBackdoor(s,hoh,pool,forcedTargetId=null){
    const hs=N(hoh.ratings?.strategic);
    const elig=pool.filter(p=>p.id!==hoh.id&&!p.safe);
    if(living(s).length<6||elig.length<4)return null;
    const isAlly=(a,b)=>isCloseAlly(s,a,b);
    const bondOf=(a,b)=>R().bondScore?R().bondScore(s,a,b):50;
    let best;
    if(forcedTargetId){
      const t=elig.find(p=>p.id===forcedTargetId);if(!t)return null;
      best={t,reason:"payback for targeting them earlier"};
    }else{
      const ranked=elig.map(t=>{
        const r=relOf(s,hoh.id,t.id);
        const ally=isAlly(hoh.id,t.id);
        const comp=(N(t.ratings?.physical)+N(t.ratings?.mental))/2;
        const strat=N(t.ratings?.strategic);
        const rivalry=N(r.rivalry||0);
        const score=comp*.42+strat*.30+rivalry*.30-bondOf(hoh.id,t.id)*.22+(ally?-40:12);
        let reason="a major game threat";
        if(!ally&&comp>=68)reason="a competition threat who would likely win the Veto if nominated";
        else if(!ally&&strat>=70)reason="an opposing strategic threat";
        else if(rivalry>=45)reason="a personal rival";
        return{t,score,reason,ally,comp,strat,rivalry};
      }).filter(x=>!x.ally&&(x.comp>=68||x.strat>=70||x.rivalry>=45)).sort((a,b)=>b.score-a.score);
      if(!ranked.length)return null;
      best=ranked[0];
      // Only strategic HOHs go for it, and even then only some of the time.
      const chance=clamp(0.015+Math.max(0,hs-40)/100*0.55+Math.max(0,best.score-55)/100*0.15,0,0.5);
      if(Math.random()>=chance)return null;
    }
    // Pawns: low-threat houseguests who are not the target (and not the HOH's closest allies when avoidable).
    const rest=elig.filter(p=>p.id!==best.t.id);
    const pawns=rest.map(p=>{
      const threat=(N(p.ratings?.physical)+N(p.ratings?.mental)+N(p.ratings?.strategic))/3;
      return{p,score:(100-threat)*.55-bondOf(hoh.id,p.id)*.20-(isAlly(hoh.id,p.id)?25:0)+Math.random()*14};
    }).sort((a,b)=>b.score-a.score).slice(0,2).map(x=>x.p);
    if(pawns.length<2)return null;
    const t=best.t;
    // The HOH quietly tells trusted allies so one of them uses the Veto if they win it.
    const confidants=living(s).filter(p=>p.id!==hoh.id&&p.id!==t.id&&!pawns.some(x=>x.id===p.id))
      .map(p=>({p,bond:bondOf(hoh.id,p.id)})).sort((a,b)=>b.bond-a.bond);
    const informed=confidants.filter((x,idx)=>{
      const ally=isAlly(hoh.id,x.p.id);
      if(idx===0&&x.bond>=52)return Math.random()<0.75;           // the HOH almost always tells their closest person
      const pr=ally?(0.55+hs/200):(x.bond>=62&&N(relOf(s,hoh.id,x.p.id).trust)>=58?0.35:0);
      return Math.random()<pr;
    }).map(x=>x.p);
    return{type:"backdoor",targetId:t.id,noms:pawns,reason:best.reason,informedIds:informed.map(p=>p.id),
      line:`Strategy: ${displayName(hoh)} is planning to backdoor ${displayName(t)}, ${best.reason}, by putting up pawns and hoping the Veto is used.${informed.length?` ${informed.map(displayName).join(" and ")} ${informed.length>1?"are":"is"} in on the plan and would use the Veto if they win it.`:" Nobody else has been told."} A non-nominee has only a random chance of even playing in the Veto.`};
  }
  function planDuoNomination(s,hoh,pool){
    const hs=N(hoh.ratings?.strategic);
    if(hs<=40||living(s).length<5)return null;
    const elig=pool.filter(p=>p.id!==hoh.id&&!p.safe);
    const isAlly=(a,b)=>isCloseAlly(s,a,b);
    let best=null;
    for(let i=0;i<elig.length;i++)for(let j=i+1;j<elig.length;j++){
      const a=elig[i],b=elig[j];
      if(isAlly(hoh.id,a.id)||isAlly(hoh.id,b.id))continue;
      const ab=relOf(s,a.id,b.id),ba=relOf(s,b.id,a.id);
      const friend=(N(ab.friendship)+N(ba.friendship))/2,trust=(N(ab.trust)+N(ba.trust))/2;
      const attraction=Math.min(N(ab.attraction||0),N(ba.attraction||0));
      const showmance=attraction>=60&&friend>=55;
      const strength=showmance?Math.max(80,(friend+trust)/2):(friend*.55+trust*.45);
      const allied=isAlly(a.id,b.id);
      if(!(showmance||(friend>=72&&trust>=65)))continue;
      const bothMale=a.gender==="male"&&b.gender==="male";
      const kind=showmance?"showmance":bothMale?"bromance":"best friends";
      const pairThreat=(N(a.ratings?.strategic)+N(b.ratings?.strategic)+N(a.ratings?.physical)+N(b.ratings?.physical)+N(a.ratings?.mental)+N(b.ratings?.mental))/6;
      const score=strength+pairThreat*.25+(allied?6:0);
      if(!best||score>best.score)best={a,b,kind,strength,score,pairThreat};
    }
    if(!best)return null;
    const chance=clamp(Math.max(0,hs-40)/100*0.5*(best.strength/80)+Math.max(0,best.pairThreat-60)/100*0.05,0,0.35);
    if(Math.random()>=chance)return null;
    const why=best.kind==="showmance"?"to split up the showmance and force one to turn on the other":best.kind==="bromance"?"to break up the bromance and see which one the house sends home":"to split up the best friends and test their loyalty";
    return{type:"duo",noms:[best.a,best.b],reason:best.kind,
      line:`Strategy: ${displayName(hoh)} nominates the obvious ${best.kind} duo ${why}.`};
  }
  /* ------------------------------ CONTINUITY: GRUDGES ------------------------------
   * A houseguest who was the HOH's real target and survives the block (Veto, or the vote) learns
   * they were targeted and views the HOH differently. Later, as HOH, they may go after that
   * person — unless they have bigger plans.
   */
  const threatOf=p=>(N(p.ratings?.physical)+N(p.ratings?.mental))/4+N(p.ratings?.strategic)/2;
  function resolveTargeting(s,week,evicted){
    const c=s._cycle;s._cycle=null;
    if(!c||!c.intendedTargetId)return;
    const T=hg(s,c.intendedTargetId),H=hg(s,c.hohId);
    if(!T||!H||!T.active||T.id===H.id||(evicted&&evicted.id===T.id))return;
    const wasNominated=c.nominatedIds.includes(T.id);
    let knows=wasNominated;
    if(!knows&&c.backdoor)knows=Math.random()<0.35+N(T.ratings?.strategic)/250;   // a failed backdoor can go unnoticed
    if(!knows)return;
    const finalNominee=wasNominated&&!c.savedByVeto.includes(T.id);
    const strength=(c.backdoor?1.25:1)*(finalNominee?1.15:0.9);
    const r=s.relationships?.[T.id]?.[H.id];
    if(r){ // one-directional: it is the targeted houseguest's view of the HOH that changes
      r.rivalry=clamp((r.rivalry||0)+Math.round(14*strength),0,100);
      r.trust=clamp((r.trust||50)-Math.round(13*strength),0,100);
      r.friendship=clamp((r.friendship||50)-Math.round(9*strength),0,100);
      r.loyalty=clamp((r.loyalty||50)-Math.round(5*strength),0,100);
    }
    const back=s.relationships?.[H.id]?.[T.id];
    if(back){back.rivalry=clamp((back.rivalry||0)+3,0,100);back.trust=clamp((back.trust||50)-2,0,100);}
    const existing=(s.grudges||[]).find(g=>g.holderId===T.id&&g.targetId===H.id);
    if(existing){existing.strength=Math.min(2,existing.strength+strength*.6);existing.status="active";existing.week=week;}
    else (s.grudges=s.grudges||[]).push({holderId:T.id,targetId:H.id,week,strength,status:"active",kind:c.backdoor?"backdoor":"nomination"});
    if(c.backdoor||finalNominee)log(s,{week,phase:s.phase,type:"multiverse-note",label:"THE GAME EVOLVES",winnerId:T.id,participants:[T.id,H.id],title:"Targeted — and Still Here",lines:[`${displayName(T)} survived the block and knows ${displayName(H)} was ${c.backdoor?"backdooring":"targeting"} them this week.`,`${displayName(T)}'s trust in ${displayName(H)} drops and the rivalry grows.`]});
  }
  function decayGrudges(s){
    s.grudges=(s.grudges||[]).filter(g=>{
      const a=hg(s,g.holderId),b=hg(s,g.targetId);
      if(!a?.active||!b?.active||g.status!=="active")return false;
      g.strength*=0.93;return g.strength>=0.35;
    });
  }
  function planRevenge(s,hoh,pool,week){
    const gs=(s.grudges||[]).filter(g=>g.holderId===hoh.id&&g.status==="active");
    if(!gs.length)return null;
    const elig=pool.filter(p=>p.id!==hoh.id&&!p.safe);
    const cands=gs.map(g=>({g,t:elig.find(p=>p.id===g.targetId)})).filter(x=>x.t).sort((a,b)=>b.g.strength-a.g.strength);
    if(!cands.length)return null;
    const {g,t}=cands[0];
    const hs=N(hoh.ratings?.strategic);
    const isAlly=(a,b)=>isCloseAlly(s,a,b);
    const ally=isAlly(hoh.id,t.id);
    // A strategic HOH with a bigger fish to fry may set the grudge aside.
    const bigger=elig.filter(p=>p.id!==t.id&&!isAlly(hoh.id,p.id)&&threatOf(p)>=threatOf(t)+12).sort((a,b)=>threatOf(b)-threatOf(a))[0];
    if(bigger&&hs>=55&&Math.random()<0.35+(hs-55)/100){
      g.strength*=0.8;
      return{type:null,extra:`${displayName(hoh)} still has a score to settle with ${displayName(t)} but has bigger plans this week.`};
    }
    const p=clamp(0.25+0.35*g.strength+N(relOf(s,hoh.id,t.id).rivalry||0)/250-(ally?0.25:0),0.1,0.9);
    if(Math.random()>=p)return null;
    g.status="acted";
    const intro=`${displayName(hoh)} is going after ${displayName(t)}, who targeted them in Week ${g.week}.`;
    if(living(s).length>=6&&hs>=60&&threatOf(t)>=55&&Math.random()<0.4){
      const bd=planBackdoor(s,hoh,pool,t.id);
      if(bd)return{...bd,type:"backdoor",grudgeWeek:g.week,line:`Strategy: ${intro} ${bd.line.replace(/^Strategy: /,"")}`};
    }
    const rest=elig.filter(x=>x.id!==t.id);
    let second=null;
    if(rest.length){try{second=R().pickNominees(s,hoh,rest,1)[0];}catch(e){second=pick(rest);}}
    if(!second)return null;
    return{type:"revenge",targetId:t.id,noms:[t,second],reason:`revenge for Week ${g.week}`,grudgeWeek:g.week,line:`Strategy: ${intro}`};
  }
  // Standard nomination choice with the optional strategic plays layered on top.
  function chooseNominationPlan(s,hoh,pool,week,allowStrategy=true){
    let extra=null;
    if(allowStrategy&&week>=2){
      decayGrudges(s);
      const rv=planRevenge(s,hoh,pool,week);
      if(rv?.noms)return rv;
      if(rv?.extra)extra=rv.extra;
      const bd=planBackdoor(s,hoh,pool);
      if(bd)return extra?{...bd,extra}:bd;
      const duo=planDuoNomination(s,hoh,pool);
      if(duo)return extra?{...duo,extra}:duo;
    }
    return{type:null,noms:chooseNominees(s,hoh,pool),extra};
  }
  function nominateWithStrategy(s,week,hoh,pool,title,allowStrategy=true){
    const plan=chooseNominationPlan(s,hoh,pool,week,allowStrategy);
    logNominations(s,week,hoh,plan.noms,title,(plan.type||plan.extra)?plan:null);
    return plan;
  }

  function selectPOVPlayers(s,week,pool,type,opts={}){
    const noms=s.nominees.map(id=>hg(s,id)).filter(Boolean),hoh=hg(s,s.currentHOH);
    const base=pool||living(s);
    let players;
    if(opts.field==="all"){
      players=base.slice();
    }else if(Array.isArray(opts.field)){
      players=opts.field.slice();
    }else{
      const remaining=shuffle(base.filter(p=>!noms.some(n=>n.id===p.id)&&p.id!==hoh.id));
      players=[hoh,...noms,...remaining.slice(0,Math.max(0,6-1-noms.length))];
    }
    s.povPlayers=players.map(p=>p.id);
    const line=opts.line||`${displayName(hoh)} and the nominees are automatically selected; the remaining slots are randomly drawn.`;
    log(s,{week,phase:s.phase,type:opts.eventType||"pov-players",hohId:hoh.id,nomineeIds:s.nominees,povPlayers:s.povPlayers,participants:s.povPlayers,title:opts.title||"POV Picked Players",lines:[line]});
    return players;
  }
  function runPOVCompetition(s,week,pool,type){
    const comp=C().runCompetition(pool,{week,type:type||"pov"}),winner=comp.winner;s.vetoWinners=[winner.id];
    log(s,{week,phase:s.phase,type:"veto",winnerId:winner.id,participants:pool.map(p=>p.id),competition:comp,title:`Power of Veto — ${comp.label}`,lines:[`${displayName(winner)} wins the Power of Veto.`]});
    if(week===3&&(type||"pov")==="pov"){
      log(s,{week,phase:s.phase,type:"multiverse-note",label:"COCK-A-DOODLE ZOOM",winnerId:winner.id,participants:[winner.id],title:"Cock-a-Doodle Zoom",lines:[`${displayName(winner)} must wear a superhero chicken costume for the week.`]});
    }
    return {pool,winner};
  }
  // Veto decision with strategy layered on top of the relationship-based default.
  function strategicVetoDecision(s,winner,hoh,noms,pool){
    const base=R().decideVetoUse(s,winner,hoh,noms);
    if(base.final4SoleVoter)return base;
    const plan=s.backdoorPlan;
    if(!plan||plan.hohId!==hoh.id||winner.id===hoh.id)return base;
    const isNominee=noms.some(n=>n.id===winner.id);
    const ws=N(winner.ratings?.strategic);
    const bond=(a,b)=>R().bondScore?R().bondScore(s,a,b):50;
    const targetNominated=noms.some(n=>n.id===plan.targetId);
    const targetAvailable=pool.some(p=>p.id===plan.targetId);
    if(winner.id===plan.targetId){
      // The real target holding the Veto often smells a backdoor and refuses to play along.
      if(!isNominee&&ws>=50&&Math.random()<0.75)return{use:false,suspectsBackdoor:true};
      return base;
    }
    if(plan.informedIds.includes(winner.id)&&!isNominee){
      if(targetNominated)return{use:false};   // the plan already worked; don't undo it
      if(targetAvailable){
        const pawn=noms.slice().sort((a,b)=>bond(winner.id,b.id)-bond(winner.id,a.id))[0];
        if(pawn&&Math.random()<0.9)return{use:true,saveId:pawn.id,inOnPlan:true};
      }
      return base;
    }
    // A strategic friend of the target who senses a backdoor may refuse to use the Veto.
    if(!isNominee&&base.use&&bond(winner.id,plan.targetId)>=62&&ws>=60&&Math.random()<0.4)return{use:false,protectsTarget:true};
    return base;
  }

  /* One Veto ceremony, however many Vetoes are held. `vetoes` is in DECISION order: with the
   * Power of Multiplicity the second Veto's holder decides first and the first Veto's holder
   * (who sat out the second competition) decides last, reacting to what happened. */
  function applyVetoes(s,week,vetoes,eligiblePool){
    const hoh=hg(s,s.currentHOH);
    const holders=vetoes.map(v=>v.winner),holderIds=holders.map(h=>h.id);
    const multi=vetoes.length>1;
    const savedIds=[],lines=[];
    let anyUsed=false;
    vetoes.forEach((v,idx)=>{
      const winner=v.winner;
      const noms=s.nominees.map(id=>hg(s,id)).filter(Boolean);
      const tag=multi?`${idx===0?"Second":"First"} Veto: `:"";
      // Replacement pool: never the HOH, a safe houseguest, a current nominee, anyone the Veto was
      // used on this ceremony, or any Veto holder.
      const base=eligiblePool||living(s);
      const pool=base.filter(p=>p.active&&p.id!==hoh.id&&!p.safe&&!noms.some(n=>n.id===p.id)&&!savedIds.includes(p.id)&&!holderIds.includes(p.id));
      let decision=strategicVetoDecision(s,winner,hoh,noms,pool);
      let noReplacement=false;
      // With no eligible replacement a nominee cannot be removed (e.g. the Final 4 picked player).
      if(decision.use&&!pool.length){decision={use:false};noReplacement=true;}
      if(!decision.use||!noms.length){
        lines.push(noReplacement?`${tag}${displayName(winner)} cannot use the Power of Veto because there is no one eligible to go up as a replacement.`
          :decision.suspectsBackdoor?`${tag}${displayName(winner)} suspects a backdoor and decides not to use the Power of Veto.`
          :decision.protectsTarget?`${tag}${displayName(winner)} senses a backdoor and decides not to use the Power of Veto.`
          :`${tag}${displayName(winner)} does not use the Power of Veto.`);
        return;
      }
      const saved=noms.find(n=>n.id===decision.saveId)||noms[0];
      saved.nominated=false;savedIds.push(saved.id);anyUsed=true;
      if(s._cycle)s._cycle.savedByVeto.push(saved.id);
      let replacement=null;
      const bdTarget=s.backdoorTargetId?pool.find(p=>p.id===s.backdoorTargetId):null;
      if(bdTarget)replacement=bdTarget;   // planned backdoor: the real target goes up
      else replacement=R().pickReplacement?R().pickReplacement(s,hoh,pool,noms.map(n=>n.id)):pick(pool);
      const finalNoms=noms.filter(n=>n.id!==saved.id);
      if(replacement){replacement.nominated=true;finalNoms.push(replacement);if(s._cycle)s._cycle.nominatedIds.push(replacement.id);}
      s.nominees=finalNoms.map(n=>n.id);
      lines.push(`${tag}${decision.inOnPlan?`As planned with ${displayName(hoh)}, `:""}${displayName(winner)} uses the Power of Veto on ${displayName(saved)}${replacement?`; ${displayName(hoh)} names ${displayName(replacement)} as the replacement nominee.`:"."}`);
    });
    const bdId=s.backdoorTargetId;
    if(bdId){
      lines.push(s.nominees.includes(bdId)?`The backdoor plan works: ${displayName(hg(s,bdId))} was the HOH's real target all along.`:`The backdoor plan fizzles: ${displayName(hg(s,bdId))} stays safe.`);
    }
    log(s,{week,phase:s.phase,type:"veto-ceremony",hohId:hoh.id,winnerId:holderIds[0],nomineeIds:s.nominees,finalNomineeIds:s.nominees,vetoUsed:anyUsed,data:{holderIds},title:`Veto Ceremony — ${anyUsed?"Used":"Not Used"}${multi?" (Two Vetoes)":""}`,lines});
  }
  function runVetoCycle(s,week,pool,type,opts={}){
    const povPool=selectPOVPlayers(s,week,pool,type,opts);
    const veto=runPOVCompetition(s,week,povPool,type);
    applyVetoes(s,week,[veto],living(s));
    return veto;
  }

  function evictionCycle(s,week,voterPool=null){
    let noms=s.nominees.map(id=>hg(s,id)).filter(Boolean);
    if(!noms.length)return null;
    const hoh=hg(s,s.currentHOH);
    const nomineeIds=new Set(noms.map(n=>n.id));
    const basePool=voterPool||living(s);
    const voters=basePool.filter(p=>p.id!==hoh.id&&!nomineeIds.has(p.id));
    const counts={};noms.forEach(n=>counts[n.id]=0);
    s.evictionVotes=[];
    voters.forEach(v=>{
      let out=R().decideVote(s,v,noms[0],noms[1]||noms[0],hoh);
      if(!(out in counts))out=noms[0].id;
      counts[out]++;s.evictionVotes.push({voterId:v.id,targetId:out});
    });
    const maxVotes=Math.max(...Object.values(counts));
    const topIds=Object.keys(counts).filter(id=>counts[id]===maxVotes);
    let evictedId,tieBreakVoteId=null;
    if(topIds.length>1||voters.length===0){
      // The HOH breaks the tie and that vote COUNTS (e.g. 1-1 becomes 2-1).
      const tied=topIds.length>1?topIds.map(id=>hg(s,id)):noms;
      if(tied.length===2&&R()?.decideTieBreak){evictedId=R().decideTieBreak(s,hoh,tied[0],tied[1]);}
      else{
        const scored=tied.map(p=>({p,score:relationshipScore(s,hoh,p)+Math.random()*6-3})).sort((a,b)=>a.score-b.score);
        evictedId=scored[0].p.id;
      }
      tieBreakVoteId=evictedId;
      counts[evictedId]=(counts[evictedId]||0)+1;
      s.evictionVotes.push({voterId:hoh.id,targetId:evictedId,tieBreak:true});
    }else{
      evictedId=topIds[0];
    }
    const evicted=hg(s,evictedId);
    const others=noms.filter(n=>n.id!==evictedId);
    const regular=s.evictionVotes.filter(v=>!v.tieBreak);
    log(s,{week,phase:s.phase,type:"eviction-voting",nomineeIds:noms.map(n=>n.id),voterIds:voters.map(v=>v.id),votes:s.evictionVotes,tieBreakVoteId,title:"Eviction Vote",lines:[...regular.map(v=>`${displayName(hg(s,v.voterId))} votes to evict ${displayName(hg(s,v.targetId))}.`),...(tieBreakVoteId?[`The vote is tied. ${displayName(hoh)} breaks the tie and votes to evict ${displayName(hg(s,tieBreakVoteId))}.`]:[])]});
    evicted.active=false;evicted.evicted=true;s.season.evictionCount++;evicted.placement=s.season.castSize-s.season.evictionCount+1;
    const juryThreshold=CFG().juryThresholdPlacement||9;
    if(evicted.placement<=juryThreshold&&!s.jury.includes(evicted.id)){evicted.juryMember=true;s.jury.push(evicted.id);evicted.juryOrder=s.jury.length;}
    s.evicted.push(evicted.id);
    s._departureOrder.push(evicted.id);
    const evictedVoteCount=counts[evictedId];
    const stayVoteCount=others.length===1?counts[others[0].id]:0;
    log(s,{week,phase:s.phase,type:"eviction",evictedId:evicted.id,voteCounts:counts,evictedVoteCount,stayVoteCount,tieBreakVoteId,nomineeIds:noms.map(n=>n.id),title:"Eviction",lines:[`By a vote of ${evictedVoteCount}-${stayVoteCount}, ${displayName(evicted)}, you have been evicted.`,...(tieBreakVoteId?[`${displayName(hoh)} broke the tie and voted to evict ${displayName(evicted)}.`]:[]),evicted.juryMember?`${displayName(evicted)} joins the jury.`:`${displayName(evicted)} finishes in ${ordinal(evicted.placement)} place.`]});
    s.nominees=[];s.povPlayers=[];s.vetoWinners=[];s.evictionVotes=[];s.backdoorTargetId=null;s.backdoorPlan=null;
    resolveTargeting(s,week,evicted);
    return evicted;
  }

  function undoEviction(evicted,s){
    evicted.active=true;evicted.evicted=false;evicted.juryMember=false;evicted.placement=null;evicted.zombie=false;
    s._departureOrder=s._departureOrder.filter(id=>id!==evicted.id);
    s.evicted=s.evicted.filter(id=>id!==evicted.id);
    s.jury=s.jury.filter(id=>id!==evicted.id);
    s.season.evictionCount--;
  }

  /* ------------------------------- PREMIERE (WEEK 1) ------------------------------- */
  function buildPremiereGroups(sixteen){
    let chunks;
    if(CFG().premiereGroupMode==="mixed"){
      const sh=shuffle(sixteen);chunks=[0,1,2,3].map(i=>sh.slice(i*4,i*4+4));
    }else{
      // 2 all-female + 2 all-male groups when the cast has 8 men and 8 women among Houseguests 1-16.
      const m=shuffle(sixteen.filter(h=>h.gender==="male")),f=shuffle(sixteen.filter(h=>h.gender==="female")),o=shuffle(sixteen.filter(h=>h.gender!=="male"&&h.gender!=="female"));
      const ordered=[...m,...f,...o];chunks=[0,1,2,3].map(i=>ordered.slice(i*4,i*4+4));
    }
    return shuffle(chunks); // random verse for each group
  }
  const groupGender=g=>g.every(h=>h.gender==="male")?"male":g.every(h=>h.gender==="female")?"female":"mixed";

  function runExpulsion(s,week,sixteenIds){
    const hoh=hg(s,s.currentHOH),nominees=new Set(s.nominees);
    // One of the original sixteen: never the 17th houseguest, never the HOH, never a final nominee.
    const candidates=living(s).filter(h=>sixteenIds.has(h.id)&&!h.seventeenth&&h.id!==hoh.id&&!nominees.has(h.id));
    if(!candidates.length)return null;
    const out=pick(candidates);
    out.active=false;out.expelled=true;out.nominated=false;
    s._departureOrder.push(out.id);s.season.evictionCount++;
    out.placement=s.season.castSize-s.season.evictionCount+1;
    log(s,{week,phase:s.phase,type:"expulsion",evictedId:out.id,participants:[out.id],title:"Expulsion",lines:[`${displayName(out)} has violated the Big Brother code of conduct and has been removed from the house.`,`The game goes on, and the live vote and eviction will continue as scheduled.`,`An expelled houseguest is not evicted and does not join the jury.`]});
    return out;
  }

  function runPremiereWeek(s){
    s.week=1;s.phase="premiere";
    randomizeRelationships(s);
    s.houseguests.forEach(h=>{h.active=true;h.safe=false;h.nominated=false;h.expelled=false;h.unrevealed=false;h.seventeenth=false;});
    const slot17=CFG().seventeenthHouseguestSlot||17;
    const seventeenth=s.houseguests.find(h=>Number(h.slot)===slot17)||s.houseguests[s.houseguests.length-1];
    // The 17th houseguest is NOT in the house until revealed after the premiere competitions.
    seventeenth.seventeenth=true;seventeenth.unrevealed=true;seventeenth.active=false;
    const sixteen=s.houseguests.filter(h=>h.id!==seventeenth.id);
    const sixteenIds=new Set(sixteen.map(h=>h.id));
    const groups=buildPremiereGroups(sixteen);
    const universeTypes=["premiere-nom-scramble","premiere-nom-humili","premiere-nom-comic","premiere-nom-scary"];
    const universeNames=["Scramble-verse","Humili-verse","Comic-verse","Scary-verse"];
    s.premiereGroups=groups.map((g,i)=>({id:`group-${i+1}`,universe:universeNames[i],memberIds:g.map(p=>p.id),gender:groupGender(g)}));
    const preNominees=[];
    groups.forEach((group,i)=>{
      const comp=C().runCompetition(group,{week:1,type:universeTypes[i]});
      const loser=[...comp.ranking].sort((a,b)=>a.score-b.score)[0];
      const loserHg=hg(s,loser.id);
      loserHg.nominated=true;
      preNominees.push(loserHg);
      const gg=groupGender(group);
      const lines=[...(gg!=="mixed"?[`This group is all ${gg}.`]:[]),`${displayName(comp.winner)} wins the ${universeNames[i]} competition.`,`${displayName(loserHg)} finishes last and is automatically nominated for eviction — before an HOH is even crowned.`];
      if(universeNames[i]==="Scary-verse"){
        lines.push(`${displayName(loserHg)} is also dragged into the Nether Region for an unknown amount of time.`);
        s.netherRegion.history.push({week:1,sentId:loserHg.id,senderId:null});
      }
      log(s,{week:1,phase:"premiere",type:"premiere-nomination",winnerId:comp.winner.id,evictedId:loserHg.id,participants:group.map(p=>p.id),competition:comp,title:`${universeNames[i]} Nomination Competition — ${comp.label}`,data:{groupGender:gg},lines});
    });

    // Reveal the 17th houseguest AFTER the premiere night competitions.
    seventeenth.unrevealed=false;seventeenth.active=true;
    log(s,{week:1,phase:"premiere",type:"seventeenth-houseguest",winnerId:seventeenth.id,participants:[seventeenth.id],title:"The Seventeenth Houseguest",lines:[`Following the conclusion of the premiere night competitions, a surprise seventeenth houseguest is revealed: ${displayName(seventeenth)}.`,`${displayName(seventeenth)} joins the game and will compete in the first Head of Household competition. They were not part of the nomination competitions, so they cannot be one of the four nominees.`]});

    // HOH: everyone except the four nominees (12 of the original sixteen + the 17th = 13 players).
    const hohPool=living(s).filter(p=>!preNominees.some(n=>n.id===p.id));
    const comp=C().runCompetition(hohPool,{week:1,type:"hoh"});
    const hoh=comp.winner;
    s.currentHOH=hoh.id;s._priorHohIds=[hoh.id];
    log(s,{week:1,phase:"premiere",type:"hoh",winnerId:hoh.id,participants:hohPool.map(p=>p.id),competition:comp,title:`Head of Household — ${comp.label}`,lines:[`${displayName(hoh)} wins the Week 1 HOH and must decide which two of the four premiere nominees to save.`]});
    const scored=preNominees.map(p=>({p,score:relationshipScore(s,hoh,p)+Math.random()*15})).sort((a,b)=>b.score-a.score);
    const saved=scored.slice(0,2).map(x=>x.p);
    const remain=scored.slice(2).map(x=>x.p);
    saved.forEach(p=>p.nominated=false);
    log(s,{week:1,phase:"premiere",type:"house-save",hohId:hoh.id,winnerId:hoh.id,participants:preNominees.map(p=>p.id),title:"HOH Save",lines:[`${displayName(hoh)} saves ${saved.map(displayName).join(" and ")} from the block.`,`${remain.map(displayName).join(" and ")} remain nominated for eviction.`]});
    s.nominees=remain.map(p=>p.id);
    const plan=planTarget(s,hoh,remain);
    s._cycle={week:1,hohId:hoh.id,intendedTargetId:plan.id,backdoor:false,nominatedIds:remain.map(p=>p.id),savedByVeto:[]};s.backdoorPlan=null;
    s.intendedTarget=plan.text;s.targetHistory=[{text:plan.text,reason:"Initial target"}];
    log(s,{week:1,phase:"premiere",type:"nominations",hohId:hoh.id,nomineeIds:s.nominees,intendedTarget:s.intendedTarget,targetHistory:s.targetHistory,title:"Nomination Ceremony — After the HOH Save",lines:[`With ${saved.map(displayName).join(" and ")} saved, ${remain.map(displayName).join(" and ")} are the Week 1 nominees.`]});

    runVetoCycle(s,1,living(s),"pov");
    runExpulsion(s,1,sixteenIds);   // after the Veto ceremony, before the live eviction
    evictionCycle(s,1);
  }

  /* ------------------------------- NETHER REGION (WEEK 2) ------------------------------- */
  // Runner-up is trapped, then sends A (safe for the week); A then sends B (ineligible for the Veto).
  function netherPhaseOne(s,week,hohComp,hoh){
    const ranking=[...(hohComp.ranking||[])].sort((a,b)=>b.score-a.score);
    const entry=ranking.find(r=>r.id!==hoh.id);
    if(!entry)return null;
    const runnerUp=hg(s,entry.id);
    if(!runnerUp||!runnerUp.active)return null;
    const pool=living(s).filter(p=>p.id!==hoh.id&&p.id!==runnerUp.id);
    if(!pool.length)return null;
    const safe=pool.map(p=>({p,score:relationshipScore(s,runnerUp,p)+Math.random()*15})).sort((a,b)=>b.score-a.score)[0].p;
    safe.safe=true;
    s.netherRegion.history.push({week,senderId:runnerUp.id,sentId:safe.id,role:"safe"});
    log(s,{week,phase:s.phase,type:"nether-region",winnerId:safe.id,hohId:hoh.id,participants:[runnerUp.id,safe.id],data:{labels:["TRAPPED — SENDS","SENT — SAFE"]},title:"The Nether Region",lines:[`${displayName(runnerUp)} finishes second in the HOH competition and is trapped in the Nether Region.`,`On returning, ${displayName(runnerUp)} must send another houseguest: ${displayName(safe)} is sent to the Nether Region and is safe for the week.`]});
    return {runnerUp,safe};
  }
  function netherPhaseTwo(s,week,hoh,ctx){
    if(!ctx)return;
    const noms=new Set(s.nominees);
    // The HOH and nominees are immune from being sent because they are already in the Veto.
    const pool=living(s).filter(p=>p.id!==hoh.id&&!noms.has(p.id)&&p.id!==ctx.safe.id&&p.id!==ctx.runnerUp.id);
    if(!pool.length)return;
    const last=pool.map(p=>({p,score:relationshipScore(s,ctx.safe,p)+Math.random()*15})).sort((a,b)=>b.score-a.score)[0].p;
    last.netherRegionIneligiblePOV=true;
    s.netherRegion.history.push({week,senderId:ctx.safe.id,sentId:last.id,role:"no-veto"});
    log(s,{week,phase:s.phase,type:"nether-region",winnerId:last.id,hohId:hoh.id,participants:[ctx.safe.id,last.id],data:{labels:["SENDS","SENT — NO VETO"]},title:"The Nether Region",lines:[`When ${displayName(ctx.safe)} returns, they must send one more houseguest.`,`${displayName(last)} is sent to the Nether Region and is ineligible to play in the Power of Veto.`]});
  }

  /* --------------------------------- STANDARD WEEK --------------------------------- */
  function buildHohPool(s){
    const excluded=new Set(s._priorHohIds||[]);
    let pool=living(s).filter(p=>!excluded.has(p.id));
    if(pool.length<2)pool=living(s);
    return pool;
  }
  function runLuxury(s,week){
    const players=living(s);
    const comp=C().runCompetition(players,{week,type:"luxury"});
    if(!comp)return;
    const prize=comp.prize?` $${Number(comp.prize).toLocaleString("en-US")}`:"";
    log(s,{week,phase:s.phase,type:"luxury",winnerId:comp.winner.id,participants:players.map(p=>p.id),competition:comp,title:`Luxury Competition — ${comp.label}`,lines:[`${displayName(comp.winner)} wins the luxury competition${prize?` and${prize}`:""}. It has no effect on nominations or eviction.`]});
  }
  function runStandardWeek(s,week){
    s.week=week;s.phase="standard";
    s.houseguests.forEach(h=>{h.safe=false;h.nominated=false;h.netherRegionIneligiblePOV=false;});
    const pool=buildHohPool(s);
    const comp=C().runCompetition(pool,{week,type:"hoh"});
    const hoh=comp.winner;
    s.currentHOH=hoh.id;s._priorHohIds=[hoh.id];
    log(s,{week,phase:"standard",type:"hoh",winnerId:hoh.id,participants:pool.map(p=>p.id),competition:comp,title:`Head of Household — ${comp.label}`,lines:[`${displayName(hoh)} wins HOH.`]});
    if(week===3){
      const buddy=pick(living(s).filter(p=>p.id!==hoh.id));
      log(s,{week,phase:"standard",type:"multiverse-note",label:"SNOT-A-WINNER",winnerId:hoh.id,participants:[hoh.id,buddy?.id].filter(Boolean),title:"Snot-a-Winner",lines:[`${displayName(hoh)} will be \"snotted\" at random intervals for the next 24 hours.`,`Each time, ${displayName(hoh)} must choose another houseguest to take the punishment with them${buddy?` — starting with ${displayName(buddy)}`:""}.`]});
    }
    if(week===6){
      log(s,{week,phase:"standard",type:"multiverse-note",label:"HUMILI-WEEK",winnerId:hoh.id,participants:[hoh.id],title:"Humili-Week",lines:[`Everyone except ${displayName(hoh)} is a Have-Not this week, taking turns sleeping in the Have-Not Room.`,`Houseguests must announce whenever they use the bathroom. If the Stink-o-meter ever hits 10/10, everyone wears gas masks until the air is no longer stinky.`,`At the nomination ceremony the HOH names the safe houseguests by pieing them in the face.`]});
    }
    const nether=CFG().netherRegionWeeks.includes(week)?netherPhaseOne(s,week,comp,hoh):null;
    nominateWithStrategy(s,week,hoh,living(s),week===6?"Nomination Ceremony — Pie in the Face":"Nomination Ceremony");
    netherPhaseTwo(s,week,hoh,nether);
    const povPool=living(s).filter(p=>!p.netherRegionIneligiblePOV||p.id===hoh.id||s.nominees.includes(p.id));
    runVetoCycle(s,week,povPool,"pov");
    if(week===13)runLuxury(s,week);
    if(week===CFG().invincibilityWeek)runInvincibilityComp(s,week);
    const evictee=evictionCycle(s,week);
    if(s.invincibility&&!s.invincibility.used&&s.invincibility.chancesLeft>0)maybeUseInvincibility(s,week,evictee);
    return evictee;
  }

  /* ------------------------------ POWER OF INVINCIBILITY ------------------------------ */
  function runInvincibilityComp(s,week){
    const pool=shuffle(living(s)).slice(0,4);
    if(pool.length<2)return;
    const comp=C().runCompetition(pool,{week,type:"invincibility"});
    const winner=comp.winner;
    s.invincibility={holderId:winner.id,used:false,chancesLeft:2,savedId:null};
    log(s,{week,phase:s.phase,type:"invincibility",winnerId:winner.id,participants:pool.map(p=>p.id),competition:comp,title:`BB Power of Invincibility — ${comp.label}`,lines:[`Four fan-chosen houseguests secretly compete for the BB Power of Invincibility.`,`${displayName(winner)} wins the power and can use it to bring back one of the next two evictees — including themselves.`]});
  }
  function maybeUseInvincibility(s,week,evictee){
    const inv=s.invincibility;
    if(!inv||inv.used||inv.chancesLeft<=0||!evictee)return false;
    inv.chancesLeft--;
    const holder=hg(s,inv.holderId);
    if(!holder)return false;
    const isSelf=evictee.id===holder.id;
    const bond=isSelf?100:relationshipScore(s,holder,evictee);
    // Only two evictions are eligible. To keep the wiki's 14-week structure the power is used by the
    // second eviction at the latest (set invincibilityMustBeUsed:false in the config to allow it to expire).
    const mustUse=CFG().invincibilityMustBeUsed!==false&&inv.chancesLeft<=0;
    const willUse=isSelf||mustUse||bond>46;
    if(!willUse){
      if(inv.chancesLeft<=0){
        log(s,{week,phase:s.phase,type:"invincibility",winnerId:holder.id,participants:[holder.id],title:"BB Power of Invincibility — Expires",lines:[`${displayName(holder)} lets the BB Power of Invincibility expire without using it.`]});
      }
      return false;
    }
    inv.used=true;inv.savedId=evictee.id;
    const outgoingHohId=s.currentHOH;
    undoEviction(evictee,s);
    s._priorHohIds=[];
    log(s,{week,phase:s.phase,type:"invincibility-save",winnerId:holder.id,evictedId:evictee.id,participants:[holder.id,evictee.id],title:"BB Power of Invincibility — Used",lines:[`${displayName(holder)} uses the BB Power of Invincibility to immediately bring ${isSelf?"themselves":displayName(evictee)} back into the game.`,`Because both of this week's nominees are staying in the game, ${displayName(hg(s,outgoingHohId))} is allowed to compete in the next HOH.`]});
    return true;
  }

  /* --------------------------- SCARY WEEK DOUBLE EVICTION & ZOMBIES --------------------------- */
  function runZombieDoubleEviction(s,week){
    s.week=week;s.phase="double-eviction";
    s.houseguests.forEach(h=>{h.safe=false;h.nominated=false;h.netherRegionIneligiblePOV=false;});
    const pool1=buildHohPool(s);
    const comp1=C().runCompetition(pool1,{week,type:"hoh"});
    const hoh1=comp1.winner;
    s.currentHOH=hoh1.id;
    log(s,{week,phase:"double-eviction",type:"hoh",winnerId:hoh1.id,participants:pool1.map(p=>p.id),competition:comp1,title:`Head of Household — ${comp1.label}`,lines:[`${displayName(hoh1)} wins the first HOH of Scary Week.`]});
    const noms1=chooseNominees(s,hoh1,living(s));
    logNominations(s,week,hoh1,noms1);
    runVetoCycle(s,week,living(s),"pov");
    const evictee1=evictionCycle(s,week);
    if(evictee1){evictee1.zombie=true;}

    const pool2=living(s).filter(p=>p.id!==hoh1.id);
    const comp2=C().runCompetition(pool2,{week,type:"hoh-round2"});
    const hoh2=comp2.winner;
    s.currentHOH=hoh2.id;
    log(s,{week,phase:"double-eviction",type:"hoh-round2",winnerId:hoh2.id,participants:pool2.map(p=>p.id),competition:comp2,title:`Head of Household (Round 2) — ${comp2.label}`,lines:[`${displayName(hoh2)} wins the second HOH of the night.`]});
    const noms2=chooseNominees(s,hoh2,living(s));
    logNominations(s,week,hoh2,noms2);
    runVetoCycle(s,week,living(s),"pov-round2");
    const evictee2=evictionCycle(s,week);
    if(evictee2){evictee2.zombie=true;}

    s.zombies={week,zombieIds:[evictee1?.id,evictee2?.id].filter(Boolean),advantageWinnerId:null,returnedId:null,eliminatedId:null};
    s._priorHohIds=[hoh2.id];
    log(s,{week,phase:"double-eviction",type:"zombie-eviction",participants:s.zombies.zombieIds,title:"Big Brother Zombies",lines:[`${(s.zombies.zombieIds.map(id=>displayName(hg(s,id)))).join(" and ")} both become Big Brother Zombies and move back into the house tonight.`,`There will be no HOH or Veto competition next week. The Zombies will compete for the right to return to the game; the other is out for good.`]});
  }
  function runZombieResolutionWeek(s,week){
    s.week=week;s.phase="zombie-resolution";
    const zombies=(s.zombies?.zombieIds||[]).map(id=>hg(s,id)).filter(Boolean);
    if(zombies.length<2){
      if(zombies.length===1){undoEviction(zombies[0],s);s.zombies.returnedId=zombies[0].id;}
      s._priorHohIds=[];
      return;
    }
    const rumble=C().runCompetition(zombies,{week,type:"resurrection-rumble"});
    const adv=rumble.winner,other=zombies.find(p=>p.id!==adv.id);
    s.zombies.advantageWinnerId=adv.id;
    const skill=h=>(h.ratings?.physical||50)*.5+(h.ratings?.general||50)*.3+(h.ratings?.mental||50)*.2;
    const selfAttempt=skill(adv)>=skill(other)-5;
    const attempter=selfAttempt?adv:other;
    log(s,{week,phase:"zombie-resolution",type:"resurrection-rumble",winnerId:adv.id,participants:zombies.map(p=>p.id),competition:rumble,title:`Resurrection Rumble — ${rumble.label}`,lines:[`With no HOH or Veto this week, the two Zombies compete in a three-round points competition.`,`${displayName(adv)} wins the advantage and chooses ${selfAttempt?"to attempt the final task themselves":`to force ${displayName(other)} to attempt the final task`}.`]});
    // Do or Die: the attempter must complete the task in the time limit.
    const succeed=Math.random()<clamp(skill(attempter)/100*.85+.1,.15,.92);
    const winner=succeed?attempter:zombies.find(p=>p.id!==attempter.id);
    const loser=zombies.find(p=>p.id!==winner.id);
    const dod=C().runCompetition([attempter],{week,type:"do-or-die"});
    dod.winner=winner;
    s.zombies.returnedId=winner.id;s.zombies.eliminatedId=loser.id;
    undoEviction(winner,s);
    loser.zombie=false;
    log(s,{week,phase:"zombie-resolution",type:"do-or-die",winnerId:winner.id,evictedId:loser.id,participants:zombies.map(p=>p.id),competition:dod,title:`Do or Die — ${dod.label}`,lines:[`${displayName(attempter)} attempts the final task ${succeed?"and completes it within the time limit":"but fails to complete it in time"}.`,`${displayName(winner)} returns to the game as if never evicted; ${displayName(loser)} is out of the house for good.`,`Because there were no competitions this week, the outgoing HOH is allowed to compete again next week.`]});
    s._priorHohIds=[];
  }

  /* --------------------------- ORDINARY DOUBLE EVICTION (WEEK 12) --------------------------- */
  function runOrdinaryDoubleEviction(s,week){
    s.week=week;s.phase="double-eviction";
    s.houseguests.forEach(h=>{h.safe=false;h.nominated=false;h.netherRegionIneligiblePOV=false;});
    const pool1=buildHohPool(s);
    const comp1=C().runCompetition(pool1,{week,type:"hoh"});
    const hoh1=comp1.winner;
    s.currentHOH=hoh1.id;
    log(s,{week,phase:"double-eviction",type:"hoh",winnerId:hoh1.id,participants:pool1.map(p=>p.id),competition:comp1,title:`Head of Household — ${comp1.label}`,lines:[`${displayName(hoh1)} wins the first HOH of the week.`]});
    const noms1=chooseNominees(s,hoh1,living(s));
    logNominations(s,week,hoh1,noms1);
    runVetoCycle(s,week,living(s),"pov");
    evictionCycle(s,week);

    const pool2=living(s).filter(p=>p.id!==hoh1.id);
    const comp2=C().runCompetition(pool2,{week,type:"hoh-round2"});
    const hoh2=comp2.winner;
    s.currentHOH=hoh2.id;
    log(s,{week,phase:"double-eviction",type:"hoh-round2",winnerId:hoh2.id,participants:pool2.map(p=>p.id),competition:comp2,title:`Head of Household (Round 2) — ${comp2.label}`,lines:[`${displayName(hoh2)} wins the second HOH of tonight's Double Eviction.`]});
    const noms2=chooseNominees(s,hoh2,living(s));
    logNominations(s,week,hoh2,noms2);
    runVetoCycle(s,week,living(s),"pov-round2");
    evictionCycle(s,week);
    s._priorHohIds=[hoh2.id];
  }

  /* --------------------------------- BB COMIC-WEEK --------------------------------- */
  function runComicWeek(s,week){
    s.week=week;s.phase="standard";
    s.houseguests.forEach(h=>{h.safe=false;h.nominated=false;h.netherRegionIneligiblePOV=false;});
    const pool=buildHohPool(s);
    const comp=C().runCompetition(pool,{week,type:"hoh"});
    const hoh=comp.winner;
    s.currentHOH=hoh.id;
    s.comicWeek={week,invisibleHohId:hoh.id};
    log(s,{week,phase:"standard",type:"hoh",winnerId:hoh.id,participants:pool.map(p=>p.id),competition:comp,title:`Head of Household — ${comp.label}`,lines:[`${displayName(hoh)} wins HOH.`]});
    log(s,{week,phase:"standard",type:"multiverse-note",label:"POWER OF INVISIBILITY",winnerId:hoh.id,participants:[hoh.id],title:"BB Power of Invisibility",lines:[`Under the Power of Invisibility, ${displayName(hoh)} completes their reign in secret.`,`Because of this, ${displayName(hoh)} is allowed to compete in next week's HOH despite normally sitting out.`]});
    nominateWithStrategy(s,week,hoh,living(s),"Nomination Ceremony");
    // Veto #1: the entire house plays.
    const pool1=selectPOVPlayers(s,week,living(s),"pov",{field:"all",title:"POV Players — All Houseguests",line:"Under the Power of Multiplicity the entire house competes in the first Veto."});
    const v1=runPOVCompetition(s,week,pool1,"pov");
    log(s,{week,phase:"standard",type:"multiverse-note",label:"POWER OF MULTIPLICITY",winnerId:v1.winner.id,participants:[v1.winner.id],title:"BB Power of Multiplicity",lines:[`The Power of Multiplicity puts a second Power of Veto up for grabs this week.`,`${displayName(v1.winner)} won the first Veto and sits out the second competition.`]});
    // Veto #2: everyone except the first winner.
    const field2=living(s).filter(p=>p.id!==v1.winner.id);
    const pool2=selectPOVPlayers(s,week,living(s),"pov-multiplicity",{field:field2,eventType:"pov-players-multiplicity",title:"Second Veto Players",line:`Every houseguest except ${displayName(v1.winner)} competes in the second Veto.`});
    const v2=runPOVCompetition(s,week,pool2,"pov-multiplicity");
    s.vetoWinners=[v1.winner.id,v2.winner.id];
    log(s,{week,phase:"standard",type:"multiverse-note",label:"ONE VETO CEREMONY",winnerId:v2.winner.id,participants:[v2.winner.id,v1.winner.id],title:"Both Vetoes, One Ceremony",lines:[`Both Vetoes are held at a single ceremony.`,`${displayName(v2.winner)}, the second Veto winner, decides first. ${displayName(v1.winner)}, who won the first Veto, decides last and can react to what happens.`]});
    applyVetoes(s,week,[v2,v1],living(s));
    runLuxury(s,week);
    const evictee=evictionCycle(s,week);
    s._priorHohIds=[];
    return evictee;
  }

  /* ----------------------------------- FINALE ---------------------------------- */
  function runFinale(s){s.week="Final";s.phase="finale";const three=living(s);if(three.length!==3)return;const p1=C().runCompetition(three,{week:14,type:"final-hoh-1"});log(s,{week:"Final",phase:"finale",type:"final3-part1",winnerId:p1.winner.id,participants:three.map(p=>p.id),competition:p1,title:`Final HOH Part 1 — ${p1.label}`,lines:[`${displayName(p1.winner)} wins Part 1 and advances directly to Part 3.`]});const rem=three.filter(p=>p.id!==p1.winner.id);const p2=C().runCompetition(rem,{week:14,type:"final-hoh-2"});log(s,{week:"Final",phase:"finale",type:"final3-part2",winnerId:p2.winner.id,participants:rem.map(p=>p.id),competition:p2,title:`Final HOH Part 2 — ${p2.label}`,lines:[`${displayName(p2.winner)} wins Part 2 and advances to Part 3.`]});const p3=C().runCompetition([p1.winner,p2.winner],{week:14,type:"final-hoh-3"});const finalHoh=p3.winner;const other=three.filter(p=>p.id!==finalHoh.id);const chosen=R().decideFinalTwoPick(s,finalHoh,other);const third=other.find(p=>p.id!==chosen.id);log(s,{week:"Final",phase:"finale",type:"final3-part3",winnerId:finalHoh.id,participants:[p1.winner.id,p2.winner.id],competition:p3,title:`Final HOH Part 3 — ${p3.label}`,lines:[`${displayName(finalHoh)} wins Part 3 and becomes the final HOH.`]});third.active=false;third.evicted=true;third.placement=3;third.juryMember=true;if(!s.jury.includes(third.id))s.jury.push(third.id);s.evicted.push(third.id);s.currentHOH=finalHoh.id;log(s,{week:"Final",phase:"finale",type:"final-decision",hohId:finalHoh.id,thirdPlaceId:third.id,finalistIds:[finalHoh.id,chosen.id],title:"Final HOH's Decision",lines:[`${displayName(finalHoh)} takes ${displayName(chosen)} to the Final 2 and evicts ${displayName(third)}.`,`${displayName(third)} finishes in 3rd place and joins the jury.`]});const finalists=[finalHoh,chosen],jurors=s.jury.map(id=>hg(s,id)).filter(Boolean),tally={[finalists[0].id]:0,[finalists[1].id]:0};s._juryVotes=[];jurors.forEach(j=>{const vote=R().decideJuryVote(s,j,finalists[0],finalists[1]);tally[vote]++;s._juryVotes.push({voterId:j.id,targetId:vote});});log(s,{week:"Final",phase:"finale",type:"jury-vote",votes:s._juryVotes,finalistIds:finalists.map(p=>p.id),title:"The Jury Votes",lines:s._juryVotes.map(v=>`${displayName(hg(s,v.voterId))} votes for ${displayName(hg(s,v.targetId))}.`)});const winnerId=tally[finalists[0].id]>=tally[finalists[1].id]?finalists[0].id:finalists[1].id;const runnerId=winnerId===finalists[0].id?finalists[1].id:finalists[0].id;hg(s,winnerId).placement=1;hg(s,runnerId).placement=2;hg(s,winnerId).active=false;hg(s,runnerId).active=false;
    const afpCandidates=s.houseguests.filter(h=>!h.expelled);
    const afpScores=afpCandidates.map(h=>{const others=afpCandidates.filter(x=>x.id!==h.id);const social=Number(h.ratings?.social||50),general=Number(h.ratings?.general||50);const avgRel=others.length?others.reduce((sum,o)=>sum+relationshipScore(s,h,o),0)/others.length:50;return {id:h.id,score:social*.45+general*.20+avgRel*.20+Math.random()*15};}).sort((a,b)=>b.score-a.score);
    const afpId=afpScores[0]?.id||winnerId;const raw={};afpScores.forEach(x=>raw[x.id]=Math.max(.5,x.score));const total=Object.values(raw).reduce((a,b)=>a+b,0)||1;const afpVotes={};Object.keys(raw).forEach(id=>afpVotes[id]=Math.max(1,Math.round(raw[id]/total*100000)));const voteTotal=Object.values(afpVotes).reduce((a,b)=>a+b,0);afpVotes[afpId]+=(100000-voteTotal);
    s.finale={winnerId,runnerUpId:runnerId,thirdPlaceId:third.id,finalHohId:finalHoh.id,votes:tally,jurySize:jurors.length,prize:750000,runnerUpPrize:75000,americasFavoritePrize:50000,americasFavoriteId:afpId,americasFavoriteVotes:afpVotes};s.phase="complete";log(s,{week:"Final",phase:"finale",type:"winner",winnerId,runnerUpId:runnerId,thirdPlaceId:third.id,finalistIds:[winnerId,runnerId],afpId,afpVotes,title:`${displayName(hg(s,winnerId))} Wins Big Brother!`,lines:[`By a vote of ${tally[winnerId]}-${tally[runnerId]}, ${displayName(hg(s,winnerId))} wins Big Brother.`,`${displayName(hg(s,runnerId))} finishes as the Runner-Up and receives $75,000.`,`America's Favorite Player: ${displayName(hg(s,afpId))} wins $50,000.`]});}

  function simulateSeason(s,config){
    ensureState(s);
    s.history=[];s.jury=[];s.evicted=[];s.evictionVotes=[];s.nominees=[];s.povPlayers=[];s.vetoWinners=[];
    s.currentHOH=null;s.originalHOH=null;s.finale=null;s._priorHohIds=[];s.backdoorTargetId=null;s.backdoorPlan=null;s.grudges=[];s._cycle=null;
    s.premiereGroups=[];s.netherRegion={history:[]};s.invincibility=null;s.zombies=null;s.comicWeek=null;
    s._departureOrder=[];
    s.season.evictionCount=0;s.season.castSize=s.houseguests.length;s.teams=[];
    s.houseguests.forEach(h=>{h.active=true;h.safe=false;h.nominated=false;h.juryMember=false;h.evicted=false;h.placement=null;h.juryOrder=0;h.zombie=false;h.netherRegionIneligiblePOV=false;h.expelled=false;h.unrevealed=false;h.seventeenth=false;});
    runPremiereWeek(s);
    const lastWeek=CFG().seasonWeeks||14;
    for(let week=2;week<=lastWeek&&living(s).length>3;week++){
      if(week===CFG().zombieWeek&&living(s).length>=6){
        runZombieDoubleEviction(s,week);
      }else if(week===CFG().zombieResolutionWeek){
        runZombieResolutionWeek(s,week);
      }else if(week===CFG().comicWeekWeek){
        runComicWeek(s,week);
      }else if(week===CFG().secondDoubleEvictionWeek&&living(s).length>=6){
        runOrdinaryDoubleEviction(s,week);
      }else{
        runStandardWeek(s,week);
      }
    }
    // Safety net only: the 14-week structure should already leave exactly three houseguests.
    let guard=0;
    while(living(s).length>3&&guard++<10)runStandardWeek(s,lastWeek);
    runFinale(s);
    s._departureOrder.forEach((id,i)=>{const h=hg(s,id);if(h)h.placement=s.season.castSize-i;});
    if(window.LiveFeeds?.addToSeason)window.LiveFeeds.addToSeason(s);
    return s;
  }
  window.SeasonEngine={simulateSeason,displayName,ordinal};
})();
