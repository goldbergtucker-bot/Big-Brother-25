/*
 * BIG BROTHER 25 CUSTOM SIMULATOR
 * BrantSteele-style presentation + custom social setup.
 *   - dedicated Final Two / Jury Voting screen
 *   - full-screen Season Results mode
 *   - portrait/state snapshot fallback
 *   - mobile responsive presentation
 *   - official BB25 competition names/descriptions
 *   - BB Multiverse: Premiere Nomination Comps & HOH Save, the 17th Houseguest,
 *     the Nether Region, BB Power of Invincibility, Humili-Week, Scary Week
 *     Double Eviction & BB Zombies, Classic Jury of 7, BB Comic-Week
 *   - editable starting relationships
 *   - editable custom alliances
 */
(() => {
  const STORAGE_KEY = "bb25CustomSimulatorV1";
  const LEGACY_STORAGE_KEYS = [];
  const REVEAL_KEY = "bb25CustomSimulatorV1Index";
  let state = GameState.createInitialState(BB25_CONFIG);
  let history = [];
  let pointer = -1;
  let activeTab = "event";

  const $ = id => document.getElementById(id);
  const castGrid = $("castGrid"), validity = $("validity"), toast = $("toast");
  const setupView = $("setupView"), seasonView = $("seasonView");
  const seasonHeading = $("seasonHeading"), seasonStatusLine = $("seasonStatusLine");
  const eventPanel = $("eventPanel"), eventTitle = $("eventTitle"), eventKicker = $("eventKicker"), eventBody = $("eventBody");
  const eventCounter = $("eventCounter"), timeline = $("timeline"), memoryWall = $("memoryWall"), tabContent = $("tabContent");
  const previousBtn = $("previousBtn"), nextBtn = $("nextBtn"), revealWeekBtn = $("revealWeekBtn"), revealSeasonBtn = $("revealSeasonBtn");
  const relationshipsGrid = $("relationshipsGrid"), allianceSetup = $("allianceSetup");
  const liveFeedsToggle=$("liveFeedsToggle"), liveFeedPromptPanel=$("liveFeedPromptPanel");
  const demoNames = [["Tucker","Player"],["Grace","Player"],["Antonio","Player"],["Riley","Player"],["Aly","Player"],["Stephanie","Player"],["Jordan","Player"],["Morgan","Player"],["Cameron","Player"],["Taylor","Player"],["Alex","Player"],["Casey","Player"],["Drew","Player"],["Jamie","Player"],["Logan","Player"],["Parker","Player"],["Sage","Player"]];
  const REL_KEYS = ["friendship","trust","loyalty","rivalry","respect","attraction"];
  const REL_LABELS = {friendship:"Friendship",trust:"Trust",loyalty:"Loyalty",rivalry:"Rivalry",respect:"Respect",attraction:"Attraction"};
  const REL_TYPES = ["Unspecified","Showmance","Bromance","Best Friends","Close Friends","Allies","Rivalry","Mentor / Mentee","Family","Frenemies","Secret Pair","Other"];
  const ALLIANCE_TYPES = ["Majority Alliance","Core Alliance","Final Two","Final Three","Girls' Alliance","Guys' Alliance","Secret Alliance","Side Alliance","Team","Custom"];

  const esc = v => String(v ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;", "'":"&#039;"}[c]));
  const name = h => `${h?.firstName||""} ${h?.lastName||""}`.trim() || `Houseguest ${h?.slot||""}`;
  const displayName = h => {
    if (!h) return "Houseguest";
    if (String(h.displayName || "").trim()) return String(h.displayName).trim();
    const current = h.id ? state.houseguests.find(x => x.id === h.id) : null;
    if (String(current?.displayName || "").trim()) return String(current.displayName).trim();
    return String(h.firstName || "").trim() || name(h);
  };
  const displayText = text => {
    let out = String(text ?? "");
    const direct = (state.houseguests || []).find(h => h.id === out);
    if (direct) return displayName(direct);
    [...(state.houseguests || [])]
      .sort((a,b)=>String(b.id||"").length-String(a.id||"").length)
      .forEach(h=>{ if(h.id) out=out.split(h.id).join(displayName(h)); });
    [...(state.houseguests || [])]
      .sort((a,b)=>name(b).length-name(a).length)
      .forEach(h=>{
        const full=name(h), short=displayName(h);
        if(full && short && full!==short) out=out.split(full).join(short);
      });
    return out;
  };
  const byId = (view,id) => {
    const snap = view?.houseguests?.find(h=>h.id===id);
    const live = state.houseguests.find(h=>h.id===id);
    if(!snap) return live;
    if(!snap.portraitUrl && live?.portraitUrl) return {...snap, portraitUrl:live.portraitUrl};
    return snap;
  };
  const ordinal = n => SeasonEngine.ordinal(n);
  const weekLabel = w => w === "Final" ? "FINALE" : w === 0 ? "MOVE-IN" : `WEEK ${w}`;
  const toastMsg = m => { toast.textContent=m; toast.classList.add("show"); clearTimeout(toastMsg.t); toastMsg.t=setTimeout(()=>toast.classList.remove("show"),2200); };

  function portrait(h, cls="event-portrait") {
    if (!h) return `<div class="${cls} placeholder-portrait">?</div>`;
    return h.portraitUrl ? `<img class="${cls}" src="${esc(h.portraitUrl)}" alt="${esc(name(h))}" onerror="this.onerror=null;this.replaceWith(Object.assign(document.createElement('div'),{className:'${cls} placeholder-portrait',textContent:'?'}))">` : `<div class="${cls} placeholder-portrait">?</div>`;
  }
  function playerCard(h, role="", fullName=false) { return `<div class="player-card"><div class="portrait-box">${portrait(h)}</div><strong>${esc(fullName ? name(h) : displayName(h))}</strong>${role?`<span>${esc(role)}</span>`:""}</div>`; }

  function findPlayers(entry, view) {
    const d = entry.data || {};
    const ids = [];
    [d.participants,d.nomineeIds,d.voterIds,d.finalistIds].forEach(a=>(a||[]).forEach(id=>ids.push(id)));
    if(d.winnerId) ids.push(d.winnerId); if(d.afpId) ids.push(d.afpId); if(d.hohId) ids.push(d.hohId); if(d.evictedId) ids.push(d.evictedId); if(d.runnerUpId) ids.push(d.runnerUpId); if(d.thirdPlaceId) ids.push(d.thirdPlaceId);
    return [...new Set(ids)].map(id=>byId(view,id)).filter(Boolean);
  }

  function competitionCard(entry) {
    // Resolve the official competition from the BB25 schedule as a fallback.
    const c = entry.competition || {};
    const official = BB25_CONFIG.competitionSchedule?.find(x => Number(x.week) === Number(entry.week) && x.type === (c.type || entry.type));
    const nameValue = c.name || c.label || official?.name;
    if(!nameValue) return "";
    const description = c.description || official?.description || "";
    const kind = c.kind || official?.kind || c.category || official?.category || "general";
    const universe = c.universe || official?.universe || "";
    const day = c.day || official?.day || "";
    const wt = c.wikiType || official?.wikiType || "";
    const kicker = {Nomination:"NOMINATION COMPETITION",HOH:(String(entry.type).includes("final-hoh")?"FINAL HOH":"HEAD OF HOUSEHOLD"),POV:"POWER OF VETO",Invincibility:"POWER OF INVINCIBILITY","Re-Entry":"RE-ENTRY COMPETITION",Luxury:"LUXURY COMPETITION"}[wt]
      || (entry.type === "veto" ? "POWER OF VETO" : String(entry.type||"").includes("hoh") ? "HEAD OF HOUSEHOLD" : "COMPETITION");
    return `<section class="competition-card">
      <div class="competition-top"><span class="competition-kicker">${esc(kicker)}</span><span class="official-badge">REAL BB25 COMPETITION</span></div>
      <h3>${esc(nameValue)}</h3>
      <div class="competition-meta"><span>${esc(String(kind).toUpperCase())}</span>${universe?`<span>${esc(String(universe).toUpperCase())}</span>`:""}<span>WEEK ${esc(entry.week)}${day?` · DAY ${esc(day)}`:""}</span></div>
      <p>${esc(description)}</p>
    </section>`;
  }

  function targetPanel(d, view) {
    const target = d.intendedTarget || view?.intendedTarget;
    const backdoor = byId(view, d.backdoorTargetId || view?.backdoorTargetId);
    if (!target && !backdoor) return "";
    return `<section class="target-panel">
      ${target ? `<div><span>${backdoor ? "HOH'S BACKDOOR TARGET" : "HOH'S INTENDED TARGET"}</span><strong>${esc(displayText(target))}</strong></div>` : ""}
      ${backdoor && displayText(target) !== displayName(backdoor) ? `<div><span>POTENTIAL BACKDOOR TARGET</span><strong>${esc(displayName(backdoor))}</strong></div>` : ""}
    </section>`;
  }

  function liveFeedCard(entry) {
    const d=entry.data||{}, items=d.feedItems||[], context=d.contextNotes||[];
    const participantIds=[...new Set(items.flatMap(x=>x.participants||[]))];
    const pics=participantIds.map(id=>byId(entry.snapshot,id)).filter(Boolean);
    return `<section class="daily-feed-page">
      <div class="daily-feed-header"><div><span>BIG BROTHER LIVE FEEDS</span><h3>${esc(d.day||entry.day||"")}</h3><p>Week ${esc(entry.week)} · Complete daily feed</p></div><div class="feed-count">${items.length}<small>updates</small></div></div>
      ${context.length?`<details class="feed-context"><summary>Story context used for this day's feeds</summary>${context.map(c=>`<p><strong>${esc(c.label)}:</strong> ${esc(c.text)}</p>`).join("")}</details>`:""}
      <div class="daily-feed-cast">${pics.slice(0,12).map(p=>`<div class="daily-feed-person">${portrait(p,"daily-feed-portrait")}<span>${esc(displayName(p))}</span></div>`).join("")}</div>
      <div class="daily-feed-updates">${items.map(x=>`<article class="feed-update ${x.kind==='feed-break'?'feed-break':''}"><time>${esc(x.time)}</time><div><p>${esc(displayText(x.text))}</p>${(x.participants||[]).length?`<small>${(x.participants||[]).map(id=>byId(entry.snapshot,id)).filter(Boolean).map(p=>esc(displayName(p))).join(" · ")}</small>`:""}</div></article>`).join("")}</div>
    </section>`;
  }

  function juryVoteScreen(entry, view) {
    const d = entry.data || {};
    const finalistIds = d.finalistIds || entry.finalistIds || [];
    const finalists = finalistIds.map(id => byId(view, id)).filter(Boolean);
    const votes = d.votes || entry.votes || [];
    const finalCards = finalists.map(h => playerCard(h, "FINALIST", true)).join("");
    const voteRows = votes.map(v => {
      const juror = byId(view, v.voterId);
      const target = byId(view, v.targetId);
      if (!juror || !target) return "";
      return `<article class="jury-vote-row">
        <div class="jury-voter">${portrait(juror,"jury-vote-portrait")}<div><span>JUROR</span><strong>${esc(displayName(juror))}</strong></div></div>
        <div class="jury-vote-arrow">VOTES FOR</div>
        <div class="jury-target">${portrait(target,"jury-vote-portrait")}<div><span>VOTED FOR</span><strong>${esc(displayName(target))}</strong></div></div>
      </article>`;
    }).join("");
    return `<section class="jury-vote-screen">
      <header class="jury-vote-screen-header">
        <div class="jury-vote-screen-kicker">THE FINAL TWO</div>
        <h3>FINALISTS</h3>
        <p>These two Houseguests are competing to become the winner of Big Brother.</p>
      </header>
      <div class="jury-finalists jury-finalists-screen">${finalCards}</div>
      <header class="jury-vote-screen-header jury-voting-header">
        <div class="jury-vote-screen-kicker">JURY VOTING</div>
        <h3>HOW THE JURY VOTED</h3>
      </header>
      <div class="jury-vote-list">${voteRows || `<div class="jury-no-votes">No jury votes were recorded for this event.</div>`}</div>
    </section>`;
  }

  function eventData(entry, view) {
    const d = entry.data || {};
    const finalNames = entry.phase === "finale" || entry.type === "winner";
    const card = (h, role="") => playerCard(h, role, finalNames);
    // Every competition, including POV, gets its official competition card
    // and description. The POV event still shows only the winner portrait
    // beneath the card, rather than the full POV field.
    let body = competitionCard(entry);
    if (["nominations","pov-players","pov-players-multiplicity","veto-ceremony"].includes(entry.type)) body += targetPanel(d, view);
    if (entry.type === "premiere-nomination") {
      const winner = byId(view, d.winnerId);
      const loser = byId(view, d.evictedId);
      const pool = (d.participants||[]).map(id=>byId(view,id)).filter(Boolean);
      body += `<section class="wildcard-panel">
        <div class="wildcard-heading"><span class="ceremony-label">${esc(entry.title||"PREMIERE NOMINATION COMPETITION")}</span><p>${esc((entry.lines||[]).join(" "))}</p></div>
        <div class="wildcard-competitors">${pool.map(h=>`<div class="wildcard-team">${card(h,h.id===winner?.id?"WINNER":h.id===loser?.id?"NOMINATED":"")}</div>`).join("")}</div>
      </section>`;
      return body;
    }
    if (entry.type === "house-save") {
      const pool = (d.participants||[]).map(id=>byId(view,id)).filter(Boolean);
      const hoh = byId(view, d.hohId);
      body += `<section class="wildcard-panel">
        <div class="wildcard-heading"><span class="ceremony-label">HOH SAVE</span><p>${esc((entry.lines||[])[0]||"")}</p></div>
        <div class="wildcard-competitors">${pool.map(h=>`<div class="wildcard-team">${card(h,h.nominated?"REMAINS NOMINATED":"SAVED")}</div>`).join("")}</div>
      </section>`;
      return body;
    }
    if (entry.type === "seventeenth-houseguest") {
      const hgst = byId(view, d.winnerId);
      body += `<section class="wildcard-panel">
        <div class="wildcard-heading"><span class="ceremony-label">THE SEVENTEENTH HOUSEGUEST</span><p>${esc((entry.lines||[]).join(" "))}</p></div>
        ${hgst?`<div class="wildcard-result">${card(hgst,"JOINS THE GAME")}</div>`:""}
      </section>`;
      return body;
    }
    if (entry.type === "nether-region") {
      const pool = (d.participants||[]).map(id=>byId(view,id)).filter(Boolean);
      body += `<section class="wildcard-panel">
        <div class="wildcard-heading"><span class="ceremony-label">THE NETHER REGION</span><p>${esc((entry.lines||[]).join(" "))}</p></div>
        <div class="wildcard-competitors">${pool.map((h,i)=>`<div class="wildcard-team">${card(h,(d.labels||["SENDS","SENT — SAFE"])[i]||"")}</div>`).join("")}</div>
      </section>`;
      return body;
    }
    if (entry.type === "invincibility") {
      const winner = byId(view, d.winnerId);
      const pool = (d.participants||[]).map(id=>byId(view,id)).filter(Boolean);
      body += `<section class="wildcard-panel">
        <div class="wildcard-heading"><span class="ceremony-label">${esc(entry.title||"BB POWER OF INVINCIBILITY")}</span><p>${esc((entry.lines||[]).join(" "))}</p></div>
        ${pool.length?`<div class="wildcard-competitors">${pool.map(h=>`<div class="wildcard-team">${card(h,h.id===winner?.id?"HOLDER":"COMPETED")}</div>`).join("")}</div>`:""}
      </section>`;
      return body;
    }
    if (entry.type === "invincibility-save") {
      const holder = byId(view, d.winnerId);
      const saved = byId(view, d.evictedId);
      body += `<section class="wildcard-panel">
        <div class="wildcard-heading"><span class="ceremony-label">BB POWER OF INVINCIBILITY — USED</span><p>${esc((entry.lines||[]).join(" "))}</p></div>
        <div class="wildcard-competitors">${[holder,saved].filter(Boolean).map(h=>`<div class="wildcard-team">${card(h,h.id===saved?.id?"BROUGHT BACK":"POWER HOLDER")}</div>`).join("")}</div>
      </section>`;
      return body;
    }
    if (entry.type === "zombie-eviction") {
      const pool = (d.participants||[]).map(id=>byId(view,id)).filter(Boolean);
      body += `<section class="wildcard-panel">
        <div class="wildcard-heading"><span class="ceremony-label">BIG BROTHER ZOMBIES</span><p>${esc((entry.lines||[])[0]||"")}</p></div>
        <div class="wildcard-competitors">${pool.map(h=>`<div class="wildcard-team">${card(h,"ZOMBIE")}</div>`).join("")}</div>
      </section>`;
      return body;
    }
    if (entry.type === "resurrection-rumble") {
      const winner = byId(view, d.winnerId);
      const pool = (d.participants||[]).map(id=>byId(view,id)).filter(Boolean);
      body += `<section class="wildcard-panel">
        <div class="wildcard-heading"><span class="ceremony-label">RESURRECTION RUMBLE</span><p>${esc((entry.lines||[])[0]||"")}</p></div>
        <div class="wildcard-competitors">${pool.map(h=>`<div class="wildcard-team">${card(h,h.id===winner?.id?"ADVANTAGE":"")}</div>`).join("")}</div>
      </section>`;
      return body;
    }
    if (entry.type === "do-or-die") {
      const winner = byId(view, d.winnerId);
      const pool = (d.participants||[]).map(id=>byId(view,id)).filter(Boolean);
      body += `<section class="wildcard-panel">
        <div class="wildcard-heading"><span class="ceremony-label">DO OR DIE</span><p>${esc((entry.lines||[])[0]||"")}</p></div>
        <div class="wildcard-competitors">${pool.map(h=>`<div class="wildcard-team">${card(h,h.id===winner?.id?"WINNER — RETURNS":"OUT FOR GOOD")}</div>`).join("")}</div>
      </section>`;
      return body;
    }
    if (entry.type === "expulsion") {
      const out = byId(view, d.evictedId);
      body += `<section class="wildcard-panel">
        <div class="wildcard-heading"><span class="ceremony-label">EXPELLED FROM THE HOUSE</span><p>${esc((entry.lines||[]).join(" "))}</p></div>
        ${out?`<div class="wildcard-result">${card(out,"EXPELLED")}</div>`:""}
      </section>`;
      return body;
    }
    if (entry.type === "multiverse-note") {
      const pool = (d.participants||[]).map(id=>byId(view,id)).filter(Boolean);
      body += `<section class="wildcard-panel">
        <div class="wildcard-heading"><span class="ceremony-label">${esc(entry.label||entry.title||"BB MULTIVERSE")}</span><p>${esc((entry.lines||[]).join(" "))}</p></div>
        ${pool.length?`<div class="wildcard-competitors">${pool.map(h=>`<div class="wildcard-team">${card(h,h.id===d.winnerId?"AFFECTED":"")}</div>`).join("")}</div>`:""}
      </section>`;
      return body;
    }
    if (entry.type === "eviction-voting") {
      const votes = d.votes || view?.evictionVotes || [];
      body += `<div class="vote-list">${votes.map(v=>{const voter=byId(view,v.voterId),target=byId(view,v.targetId);return `<div class="vote-row"><div class="vote-person">${portrait(voter,"vote-portrait")}<strong>${esc(displayName(voter))}</strong></div><div class="vote-arrow">${v.tieBreak?"HOH TIE-BREAK · VOTES TO EVICT":"VOTES TO EVICT"}</div><div class="vote-person target">${portrait(target,"vote-portrait")}<strong>${esc(displayName(target))}</strong></div></div>`}).join("")}</div>`;
      return body;
    }
    if (entry.type === "jury-vote") {
      return juryVoteScreen(entry, view);
    }
    if (entry.type === "eviction") {
      const evicted = byId(view, d.evictedId);
      const rawVotes = d.votes || view?.evictionVotes || [];
      const nomineeIds = d.nomineeIds || view?.nominees || [];
      const counts = {};
      rawVotes.forEach(v => { counts[v.targetId] = (counts[v.targetId] || 0) + 1; });
      const tieBreaker= d.tieBreakVoteId ? byId(view,d.tieBreakVoteId) : null;
      let voteLine;
      if (nomineeIds.length <= 2) {
        // The HOH's tie-break vote is counted (e.g. 2-1, never 1-1).
        let a = Number(d.evictedVoteCount ?? NaN);
        let b = Number(d.stayVoteCount ?? NaN);
        if (!Number.isFinite(a) || !Number.isFinite(b)) {
          a = evicted ? Number(counts[evicted.id] || 0) : 0;
          const stayId = nomineeIds.find(id => id !== evicted?.id);
          b = stayId ? Number(counts[stayId] || 0) : 0;
        }
        voteLine = `By a vote of <strong>${a}-${b}</strong>, ${esc(displayName(evicted))}, you have been evicted.`;
      } else {
        const tallyText = nomineeIds.map(id => `${esc(displayName(byId(view,id)))}: ${Number(counts[id]||0)}`).join(" · ");
        voteLine = `By a house vote (${tallyText}), ${esc(displayName(evicted))}, you have been evicted.`;
      }
      body += `<div class="eviction-result">${evicted ? card(evicted,"EVICTED") : ""}<div class="eviction-vote-count">${voteLine}${tieBreaker ? ` <div class="tie-break-note"><strong>HOH TIE-BREAKER:</strong> ${esc(displayName(byId(view,d.hohId)))} broke the tie and voted to evict ${esc(displayName(tieBreaker))}.</div>` : ""}</div></div>`;
      return body;
    }
    const players = findPlayers(entry,view);
    if (entry.type === "nominations") {
      const hoh = byId(view, d.hohId);
      const nomineeIds = d.nomineeIds || view?.nominees || [];
      const nominees = nomineeIds.map(id => byId(view, id)).filter(Boolean);
      body += `<div class="ceremony-layout">
        <div class="ceremony-role-section">
          <div class="ceremony-label">HEAD OF HOUSEHOLD</div>
          <div class="ceremony-hoh">${card(hoh, "HOH")}</div>
        </div>
        <div class="ceremony-arrow">▼</div>
        <div class="ceremony-role-section">
          <div class="ceremony-label">NOMINEES</div>
          <div class="ceremony-players">${nominees.map(h=>card(h,"NOMINEE")).join("")}</div>
        </div>
      </div>`;
    } else if (entry.type === "veto-ceremony") {
      const hoh = byId(view, d.hohId);
      const holderIds = (d.holderIds && d.holderIds.length) ? d.holderIds : [d.winnerId];
      const holders = holderIds.map(id => byId(view, id)).filter(Boolean);
      const holder = holders[0];
      const nomineeIds = d.finalNomineeIds || d.nomineeIds || view?.nominees || [];
      const nominees = nomineeIds.map(id => byId(view, id)).filter(Boolean);
      const combinedTop = holders.length === 1 && holder && hoh && holder.id === hoh.id;
      body += `<div class="ceremony-layout veto-ceremony-layout">
        <div class="ceremony-role-section">
          <div class="ceremony-label">${combinedTop ? "HEAD OF HOUSEHOLD / POV HOLDER" : "HEAD OF HOUSEHOLD"}</div>
          <div class="ceremony-hoh">${card(hoh, combinedTop ? "HOH / POV HOLDER" : "HOH")}</div>
        </div>
        ${combinedTop ? "" : `<div class="ceremony-arrow">▼</div><div class="ceremony-role-section"><div class="ceremony-label">NOMINEES</div><div class="ceremony-players">${nominees.map(h=>card(h,"NOMINEE")).join("")}</div></div><div class="ceremony-arrow">▼</div><div class="ceremony-role-section"><div class="ceremony-label">${holders.length>1?"POV HOLDERS — DECISION ORDER":"POV HOLDER"}</div><div class="ceremony-players">${holders.map((h,i)=>card(h,holders.length>1?(i===0?"2ND VETO · DECIDES 1ST":"1ST VETO · DECIDES LAST"):"POV HOLDER")).join("")}</div></div>`}
        ${combinedTop ? `<div class="ceremony-arrow">▼</div>` : ""}
        <div class="ceremony-role-section"><div class="ceremony-label">${combinedTop ? "FINAL NOMINEES" : (d.vetoUsed ? "FINAL NOMINEES" : "NOMINEES")}</div><div class="ceremony-players">${nominees.map(h=>card(h,"NOMINEE")).join("")}</div></div>
      </div>`;
    } else if (entry.type === "pov-players" || entry.type === "pov-players-multiplicity") {
      const hoh = byId(view, d.hohId);
      const nomineeIds = d.nomineeIds || [];
      const nominees = nomineeIds.map(id=>byId(view,id)).filter(Boolean);
      const picked = (d.povPlayers || []).map(id=>byId(view,id)).filter(h=>h && h.id!==d.hohId && !nomineeIds.includes(h.id));
      body += `<div class="pov-picked-layout">
        <div class="ceremony-role-section">
          <div class="ceremony-label">AUTOMATIC PLAYERS</div>
          <div class="ceremony-players">${card(hoh,"HOH")} ${nominees.map(h=>card(h,"NOMINEE")).join("")}</div>
        </div>
        <div class="ceremony-arrow">+</div>
        <div class="ceremony-role-section">
          <div class="ceremony-label">POV PICKED PLAYERS</div>
          <div class="ceremony-players">${picked.map(h=>card(h,"PICKED")).join("")}</div>
        </div>
      </div>`;
    } else if (entry.type === "veto") {
      const winnerIds = Array.isArray(d.winnerIds) && d.winnerIds.length
        ? d.winnerIds
        : (Array.isArray(entry.winnerIds) && entry.winnerIds.length ? entry.winnerIds : [d.winnerId || entry.winnerId || entry.competition?.winner?.id]);
      const winners = winnerIds.map(id=>byId(view,id)).filter(Boolean);
      if (winners.length) {
        const povRole = "POV WINNER";
        body += `<div class="hero-players veto-winner-only">${winners.map(w=>card(w,povRole)).join("")}</div>`;
      }
    } else if (entry.type === "wildcard") {
      const winnerId = d.winnerId || entry.winnerId || entry.competition?.winner?.id;
      const winner = byId(view, winnerId);
      if (winner) body += `<div class="hero-players wildcard-winner-only">${card(winner,"WILDCARD WINNER")}</div>`;
    } else if (players.length) {
      // HOH competitions must display every eligible houseguest. Older versions
      // limited the generic event renderer to eight cards, which incorrectly
      // hid half the cast in a 16-person season.
      const displayPlayers = entry.type === "hoh" ? players : players;
      body += `<div class="hero-players ${entry.type === "hoh" ? "hoh-competition-players" : ""}">${displayPlayers.map(h=>card(h,h.id===d.winnerId?"WINNER":"")).join("")}</div>`;
    }
    return body;
  }

  function eventText(entry) {
    const fullFinal = entry.phase === "finale" || entry.type === "winner";
    const lines=(entry.lines||[]).map(x=>`<li>${esc(fullFinal ? x : displayText(x))}</li>`).join("");
    return lines ? `<ul class="event-lines">${lines}</ul>` : "";
  }
  function renderEvent(index) {
    if(index < 0 || !history[index]) {
      eventKicker.textContent="READY TO SIMULATE"; eventTitle.textContent="Your season is ready";
      eventBody.innerHTML=`<div class="empty-event"><div class="empty-icon">BB</div><h2>Click Simulate Season</h2><p>Events will appear here one at a time in classic BrantSteele-style order.</p></div>`;
      eventCounter.textContent="0 / 0"; return;
    }
    const e=history[index], view=e.snapshot;
    eventKicker.textContent=`${weekLabel(e.week)}  •  ${(e.phase||"EVENT").replaceAll("-"," ").toUpperCase()}`;
    eventTitle.textContent=e.title;
    eventBody.innerHTML=(e.type==="live-feed"||e.type==="live-feed-day") ? liveFeedCard(e) : ((e.type==="jury-vote"||e.type==="jury-voting") ? juryVoteScreen(e,view) : `${eventData(e,view)}${eventText(e)}`);
    eventCounter.textContent=`${index+1} / ${history.length}`;
  }
  function statusBadge(h,view){
    if(h.unrevealed)return "";
    if(h.expelled)return `<span class="pill out">EXPELLED</span>`;
    if(!h.active){if(h.zombie)return `<span class="pill out">BB ZOMBIE</span>`;if(h.placement===1)return `<span class="pill winner">WINNER</span>`;if(h.placement===2)return `<span class="pill runner">RUNNER-UP</span>`;if(h.juryMember)return `<span class="pill jury">JURY · ${ordinal(h.placement)}</span>`;return `<span class="pill out">${ordinal(h.placement)}</span>`;}
    if(view?.currentHOH===h.id)return `<span class="pill hoh">HOH</span>`;
    if(view?.nominees?.includes(h.id))return `<span class="pill nom">NOMINATED</span>`;
    if(view?.povPlayers?.includes(h.id))return `<span class="pill pov">POV</span>`;
    return `<span class="pill in">IN HOUSE</span>`;
  }
  function renderMemory(view=history[pointer]?.snapshot || null){
    const source=view?.houseguests||history[0]?.snapshot?.houseguests||state.houseguests.map(h=>({...h,active:true,evicted:false,juryMember:false,placement:null}));
    const active=source.filter(h=>h.active&&!h.unrevealed), out=source.filter(h=>!h.active&&!h.unrevealed).sort((a,b)=>(a.placement||99)-(b.placement||99));
    memoryWall.innerHTML=`<div class="wall-section"><h3>IN THE HOUSE · ${active.length}</h3><div class="memory-grid">${active.map(h=>`<div class="memory-card">${portrait(h,"memory-portrait")}<div>${esc(name(h))}</div>${statusBadge(h,view)}</div>`).join("")}</div></div><div class="wall-section"><h3>ELIMINATED</h3><div class="memory-grid eliminated">${out.map(h=>`<div class="memory-card">${portrait(h,"memory-portrait")}<div>${esc(name(h))}</div>${statusBadge(h,view)}</div>`).join("")}</div></div>`;
  }
  function renderTimeline(){timeline.innerHTML=history.map((e,i)=>{const revealed=i<=pointer;const title=revealed?e.title:"Locked Event";const week=revealed?weekLabel(e.week):"UNREVEALED";return `<button class="timeline-item ${i===pointer?"selected":""} ${revealed?"revealed":"locked"}" data-index="${i}"><span>${i+1}</span><div><strong>${esc(title)}</strong><small>${esc(week)}</small></div></button>`;}).join("");}
  function resultsUnlocked(){return pointer>=0&&pointer===history.length-1&&history[pointer]?.type==="winner";}
  function placementVoteText(h){
    const p=Number(h?.placement||0);
    if(p===1 || p===2){
      const f=state.finale||{}, tally=f.votes||{};
      const winnerId=f.winnerId, runnerId=f.runnerUpId;
      const votes=Number(tally[h.id]||0);
      return `${votes} Vote${votes===1?"":"s"}`;
    }
    if(h?.expelled) return "Expelled";
    if(p===3) return "Final HOH Decision";
    const ev=history.find(e=>e.type==="eviction" && Number(e.data?.evictedPlacement||e.snapshot?.houseguests?.find(x=>x.id===e.data?.evictedId)?.placement)===p) ||
      history.find(e=>e.type==="eviction" && e.data?.evictedId===h.id);
    if(ev){
      const a=Number(ev.data?.evictedVoteCount ?? ev.evictedVoteCount ?? 0);
      const b=Number(ev.data?.stayVoteCount ?? ev.stayVoteCount ?? 0);
      if(Number.isFinite(a)&&Number.isFinite(b)) return `${a}-${b} Vote`;
    }
    return h?.juryMember ? "Jury" : "";
  }
  function renderStats(){
    if(!resultsUnlocked()){
      tabContent.innerHTML=`<div class="tab-panel results-locked"><div class="results-lock-icon">🔒</div><h2>Season Results Locked</h2><p>The final placements and winner stay hidden until you actually reach the final winner reveal.</p></div>`;
      return;
    }
    const final=state.houseguests.slice().sort((a,b)=>(a.placement||99)-(b.placement||99));
    const f=state.finale||{},winner=byId(null,f.winnerId),runner=byId(null,f.runnerUpId),afp=byId(null,f.americasFavoriteId);
    const awardCards=`<div class="final-awards">${winner?`<div class="final-award winner-award"><span>WINNER</span>${portrait(winner,"award-portrait")}<strong>${esc(name(winner))}</strong><small>$750,000 · ${Number(f.votes?.[winner.id]||0)} Votes</small></div>`:""}${runner?`<div class="final-award runner-award"><span>RUNNER-UP</span>${portrait(runner,"award-portrait")}<strong>${esc(name(runner))}</strong><small>$75,000 · ${Number(f.votes?.[runner.id]||0)} Votes</small></div>`:""}${afp?`<div class="final-award afp-award"><span>AMERICA'S FAVORITE PLAYER</span>${portrait(afp,"award-portrait")}<strong>${esc(name(afp))}</strong><small>$50,000</small></div>`:""}</div>`;
    const rows=[];
    for(let i=0;i<final.length;i+=5){ rows.push(final.slice(i,i+5)); }
    // The screenshot-inspired desktop composition is 5 / 6 / 5 for a 16-player cast.
    const placementRows=final.length===16 ? [final.slice(0,5),final.slice(5,11),final.slice(11,16)] : final.length===17 ? [final.slice(0,6),final.slice(6,12),final.slice(12,17)] : rows;
    const cards=placementRows.map((row,ri)=>`<div class="final-placement-row row-${ri+1}">${row.map(h=>`<article class="final-placement-card"><div class="final-placement-portrait">${portrait(h,"final-placement-img")}</div><strong>${esc(name(h))}</strong><span>${h.placement===1?"Winner":h.placement===2?"Runner Up":`${ordinal(h.placement)} Place`}</span><small>${esc(placementVoteText(h))}</small></article>`).join("")}</div>`).join("");
    tabContent.innerHTML=`<div class="tab-panel season-results-panel"><h2>Season Results</h2>${awardCards}<h3 class="results-subhead">Final Placements</h3><div class="final-placements-grid">${cards}</div></div>`;
  }
  function renderAlliances(){
    const a=state.alliances||[];
    const relationshipNote=state.season.relationshipsCustomized?"Custom starting relationships are active.":"Starting relationships are randomized when you simulate.";
    tabContent.innerHTML=`<div class="tab-panel"><h2>Alliances & Relationships</h2><p class="muted-note">${relationshipNote}</p>${a.length?a.map(x=>`<div class="alliance-card"><div class="alliance-heading"><div><h3>${esc(x.name)}</h3><small>${esc(x.type|| (x.custom?"Custom":"Simulated"))}</small></div><span>${x.memberIds.length} members</span></div><div class="alliance-members">${x.memberIds.map(id=>{const h=byId(null,id);return playerCard(h)}).join("")}</div></div>`).join(""):"<p>No alliances have formed yet.</p>"}</div>`;
  }

  function weeklySummaryRows(){
    if(!history.length) return [];
    const summaries=[];
    const povIndexes=history.map((e,i)=>({e,i})).filter(x=>x.e.type==="pov-players");
    povIndexes.forEach(({i})=>{
      const povPick=history[i];
      let nomIndex=-1;
      for(let j=i-1;j>=0;j--){
        if(history[j].type==="nominations"){nomIndex=j;break;}
        if(history[j].type==="pov-players")break;
      }
      if(nomIndex<0)return;
      let evictionIndex=-1, vetoIndex=-1, vetoCeremonyIndex=-1;
      for(let j=i+1;j<history.length;j++){
        if(history[j].type==="pov-players")break;
        if(history[j].type==="veto")vetoIndex=j;
        if(history[j].type==="veto-ceremony")vetoCeremonyIndex=j;
        if(history[j].type==="eviction"){evictionIndex=j;break;}
      }
      if(evictionIndex<0)return;
      const segment=history.slice(nomIndex,evictionIndex+1);
      const findLast=type=>{for(let k=segment.length-1;k>=0;k--)if(segment[k].type===type)return segment[k];return null;};
      const findFirst=type=>segment.find(e=>e.type===type)||null;
      const noms=findFirst("nominations");
      const vetoes=segment.filter(e=>e.type==="veto");
      const veto=vetoes[vetoes.length-1]||null;
      const ceremonies=segment.filter(e=>e.type==="veto-ceremony");
      const ceremony=findLast("veto-ceremony");
      const expulsion=findLast("expulsion");
      const eviction=history[evictionIndex];
      let hoh=null;
      for(let j=nomIndex-1;j>=0;j--){
        if(history[j].week!==noms.week)break;
        if(String(history[j].type||"").startsWith("hoh")){hoh=history[j];break;}
      }
      if(!hoh){
        for(let j=nomIndex-1;j>=0;j--){if(String(history[j].type||"").startsWith("hoh")){hoh=history[j];break;}}
      }
      const initialIds=noms?.data?.nomineeIds||[];
      const finalIds=ceremony?.data?.finalNomineeIds||ceremony?.data?.nomineeIds||eviction?.data?.nomineeIds||initialIds;
      const savedIds=initialIds.filter(id=>!finalIds.includes(id));
      const replacementIds=finalIds.filter(id=>!initialIds.includes(id));
      const wildcard=findLast("wildcard");
      const hohPlayer=hoh?byId(hoh.snapshot,hoh.data?.winnerId||hoh.winnerId):null;
      const wildcardPlayer=wildcard?byId(wildcard.snapshot,wildcard.data?.winnerId||wildcard.winnerId):null;
      const initialNames=initialIds.map(id=>byId(noms.snapshot,id)).filter(Boolean).map(name);
      const finalNames=finalIds.map(id=>byId((ceremony||eviction).snapshot,id)).filter(Boolean).map(name);
      const evicted=byId(eviction.snapshot,eviction.data?.evictedId||eviction.evictedId);
      const savedNames=savedIds.map(id=>byId((ceremony||eviction).snapshot,id)).filter(Boolean).map(name);
      const replacementNames=replacementIds.map(id=>byId((ceremony||eviction).snapshot,id)).filter(Boolean).map(name);
      const used=ceremonies.some(c=>!!(c.data?.vetoUsed ?? c.vetoUsed));
      const expelled=expulsion?byId(expulsion.snapshot,expulsion.data?.evictedId||expulsion.evictedId):null;
      const voteA=Number(eviction?.data?.evictedVoteCount ?? eviction?.evictedVoteCount ?? NaN);
      const voteB=Number(eviction?.data?.stayVoteCount ?? eviction?.stayVoteCount ?? NaN);
      const tie=!!(eviction?.data?.tieBreakVoteId || eviction?.tieBreakVoteId);
      const cycleLabel=(noms.phase==="double-eviction"||povPick.phase==="double-eviction")?" — Double Eviction":"";
      summaries.push({
        week:noms.week,
        label:`Week ${noms.week}${cycleLabel}`,
        hoh:hohPlayer?name(hohPlayer):"—",
        wildcard:wildcardPlayer?name(wildcardPlayer):null,
        initial:initialNames.length?initialNames.join(" and "):"—",
        pov:vetoes.length?vetoes.map(v=>{const h=byId(v.snapshot,v.data?.winnerId||v.winnerId);return h?name(h):"—";}).join(" & "):"—",
        used:used?`Yes${savedNames.length?` on ${savedNames.join(" and ")}`:""}`:"No",
        replacement:replacementNames.length?replacementNames.join(" and "):"—",
        final:finalNames.length?finalNames.join(" and "):"—",
        evicted:evicted?`${name(evicted)}${Number.isFinite(voteA)&&Number.isFinite(voteB)?` (${voteA}-${voteB} Vote${tie?" · HOH tie-break counted":""})`:""}`:"—",
        expelled:expelled?name(expelled):null,
        strategy:noms.strategy==='backdoor'?`Backdoor attempt on ${name(byId(noms.snapshot,noms.backdoorTargetId))}${noms.strategyReason?` (${noms.strategyReason})`:''}${used&&replacementNames.includes(name(byId(noms.snapshot,noms.backdoorTargetId)))?' — worked':' — failed'}`:noms.strategy==='duo'?`Nominated an obvious duo (${noms.strategyReason})`:noms.strategy==='revenge'?`Went after ${name(byId(noms.snapshot,noms.strategyTargetId))} (${noms.strategyReason})`:null,
        sortWeek:Number(noms.week)||0,
        sortIndex:nomIndex
      });
    });
    return summaries.sort((a,b)=>a.sortIndex-b.sortIndex);
  }

  function renderWeeklySummary(){
    if(!resultsUnlocked()){
      tabContent.innerHTML=`<div class="tab-panel results-locked"><div class="results-lock-icon">🔒</div><h2>Weekly Summary Locked</h2><p>The complete week-by-week season summary will be revealed after you reach the final winner reveal.</p></div>`;
      return;
    }
    const rows=weeklySummaryRows();
    const cards=rows.map(r=>`<article class="weekly-summary-card"><h3>${esc(r.label)}</h3><div class="weekly-summary-rows"><div><strong>HoH Winner:</strong><span>${esc(r.hoh)}</span></div>${r.wildcard?`<div><strong>Wildcard Winner:</strong><span>${esc(r.wildcard)}</span></div>`:""}<div><strong>Initial Nominees:</strong><span>${esc(r.initial)}</span></div><div><strong>PoV Winner:</strong><span>${esc(r.pov)}</span></div><div><strong>Veto Used:</strong><span>${esc(r.used)}</span></div><div><strong>Replacement:</strong><span>${esc(r.replacement)}</span></div>${r.strategy?`<div><strong>HOH Strategy:</strong><span>${esc(r.strategy)}</span></div>`:""}<div><strong>Final Nominees:</strong><span>${esc(r.final)}</span></div>${r.expelled?`<div><strong>Expelled:</strong><span>${esc(r.expelled)}</span></div>`:""}<div><strong>Evicted:</strong><span>${esc(r.evicted)}</span></div></div></article>`).join("");
    tabContent.innerHTML=`<div class="tab-panel weekly-summary-panel"><h2>Weekly Summary</h2><p class="muted-note">A BrantSteele-style recap of every eviction cycle in the completed season.</p><div class="weekly-summary-list">${cards||"<p>No completed eviction weeks found.</p>"}</div></div>`;
  }

  function renderTab(){
    const layout=document.querySelector(".sim-layout");
    const resultsMode=activeTab!=="event";
    layout?.classList.toggle("results-mode",resultsMode);
    if(activeTab==="stats")renderStats(); else if(activeTab==="weekly-summary")renderWeeklySummary(); else if(activeTab==="alliances")renderAlliances(); else {tabContent.innerHTML="";tabContent.classList.add("hidden");return;}
    tabContent.classList.remove("hidden");
  }
  function updateSeasonUI(){
    const complete=resultsUnlocked();
    seasonHeading.textContent=state.season.name||"Big Brother 25";
    seasonStatusLine.textContent=complete?"SEASON COMPLETE":pointer<0?"READY":`${weekLabel(history[pointer]?.week)} · ${history[pointer]?.title||""}`;
    previousBtn.disabled=pointer<0; nextBtn.disabled=pointer>=history.length-1; revealWeekBtn.disabled=pointer<0||pointer>=history.length-1; revealSeasonBtn.disabled=pointer>=history.length-1;
    renderEvent(pointer);renderTimeline();renderMemory(history[pointer]?.snapshot||null);renderTab();
  }
  function revealTo(i){pointer=Math.max(-1,Math.min(i,history.length-1));localStorage.setItem(REVEAL_KEY,String(pointer));updateSeasonUI();}
  function next(){if(pointer<history.length-1)revealTo(pointer+1)}
  function previous(){if(pointer>=0)revealTo(pointer-1)}
  function revealWeek(){if(pointer<0)return;const w=history[pointer].week;let i=pointer;while(i+1<history.length&&history[i+1].week===w)i++;revealTo(i)}

  function startSeason(){
    const missing=state.houseguests.filter(h=>!h.firstName.trim()||!h.lastName.trim());
    if(missing.length){toastMsg("Every houseguest needs a first and last name.");return;}
    syncLiveFeedSetupToState();
    const cast=JSON.parse(JSON.stringify(state));
    state=GameState.createInitialState(BB25_CONFIG);
    state.season={...state.season,...cast.season,liveFeedProfile:{...state.season.liveFeedProfile,...(cast.season?.liveFeedProfile||{})}};state.houseguests=cast.houseguests.map(h=>({...h,displayName:String(h.displayName||h.firstName||"").trim()||h.firstName||"",ratings:{general:50,physical:50,mental:50,social:50,strategic:50,...(h.ratings||{})}}));state.teams=cast.teams;state.relationships=cast.relationships;state.alliances=cast.alliances||[];
    SeasonEngine.simulateSeason(state,BB25_CONFIG);
    history=state.history||[];pointer=-1;localStorage.setItem(REVEAL_KEY,"-1");
    setupView.classList.add("hidden");seasonView.classList.remove("hidden");updateSeasonUI();
  }
  function resetSetup(){setupView.classList.remove("hidden");seasonView.classList.add("hidden");activeTab="event";}

  function ratingControl(h,k){return `<label><span class="rating-label"><span>${esc(k)}</span><b>${h.ratings[k]}</b></span><input type="range" min="0" max="100" value="${h.ratings[k]}" data-id="${h.id}" data-rating="${k}"></label>`;}
  function renderCast(){
    castGrid.innerHTML=state.houseguests.map(h=>`<article class="cast-card"><div class="setup-portrait">${portrait(h,"setup-img")}</div><div class="cast-body"><div class="cast-number">HOUSEGUEST ${String(h.slot).padStart(2,"0")}${Number(h.slot)===BB25_CONFIG.seventeenthHouseguestSlot?" · SURPRISE 17TH HOUSEGUEST":""}</div><div class="cast-name">${esc(name(h))}</div><label>First Name<input data-id="${h.id}" data-field="firstName" value="${esc(h.firstName)}"></label><label>Last Name<input data-id="${h.id}" data-field="lastName" value="${esc(h.lastName)}"></label><label>Display Name<input data-id="${h.id}" data-field="displayName" value="${esc(h.displayName||h.firstName||"")}" placeholder="First name or nickname"></label><label>Gender<select data-id="${h.id}" data-field="gender"><option value="" ${!h.gender?"selected":""}>Not specified</option><option value="male" ${h.gender==="male"?"selected":""}>Male</option><option value="female" ${h.gender==="female"?"selected":""}>Female</option></select></label><label>Portrait URL<input data-id="${h.id}" data-field="portraitUrl" value="${esc(h.portraitUrl)}" placeholder="https://..."></label><div class="portrait-tools"><label class="upload-portrait">Upload Picture<input type="file" accept="image/*" data-id="${h.id}" data-portrait-upload></label>${h.portraitUrl?`<button type="button" class="clear-portrait" data-clear-portrait="${h.id}">Remove Picture</button>`:""}</div><small class="portrait-help">Use a URL or upload a JPG, PNG, WEBP, or GIF. Uploaded pictures are saved with the cast.</small><div class="rating-grid">${BB25_CONFIG.ratingKeys.map(k=>ratingControl(h,k)).join("")}</div></div></article>`).join("");
  }
  function teamOptions(){return state.houseguests.map(h=>`<option value="${h.id}">${esc(displayName(h))}</option>`).join("");}

  function ensureRelationship(a,b){
    if(!state.relationships[a])state.relationships[a]={};
    if(!state.relationships[a][b])state.relationships[a][b]=GameState.emptyRelationships();
    if(!state.relationships[a][b].type)state.relationships[a][b].type="Unspecified";
    return state.relationships[a][b];
  }
  function renderRelationships(){
    if(!relationshipsGrid)return;
    const ids=state.houseguests.map(h=>h.id);
    if(ids.length<2){relationshipsGrid.innerHTML="<p>Add at least two houseguests.</p>";return;}
    const currentA=relationshipsGrid.dataset.a&&ids.includes(relationshipsGrid.dataset.a)?relationshipsGrid.dataset.a:ids[0];
    const currentB=relationshipsGrid.dataset.b&&ids.includes(relationshipsGrid.dataset.b)&&relationshipsGrid.dataset.b!==currentA?relationshipsGrid.dataset.b:(ids[1]===currentA?ids[0]:ids[1]);
    relationshipsGrid.dataset.a=currentA;relationshipsGrid.dataset.b=currentB;
    const r=ensureRelationship(currentA,currentB);
    const typeOptions=REL_TYPES.map(t=>`<option value="${esc(t)}" ${r.type===t?"selected":""}>${esc(t)}</option>`).join("");
    const a=byId(null,currentA),b=byId(null,currentB);
    relationshipsGrid.innerHTML=`<div class="relationship-editor"><div class="relationship-pair-preview"><div class="relationship-person">${portrait(a,"relationship-portrait")}<strong>${esc(name(a))}</strong></div><div class="relationship-connector">↔</div><div class="relationship-person">${portrait(b,"relationship-portrait")}<strong>${esc(name(b))}</strong></div></div><div class="relationship-selects"><label>Houseguest A<select data-rel-a>${teamOptions()}</select></label><label>Houseguest B<select data-rel-b>${teamOptions()}</select></label></div><label class="relationship-type-field">Relationship Type<select data-rel-type>${typeOptions}</select></label><label class="relationship-check"><input type="checkbox" data-rel-both checked> Apply values to both directions</label><div class="relationship-sliders">${REL_KEYS.map(k=>`<label><span>${REL_LABELS[k]} <b data-rel-value="${k}">${r[k]}</b></span><input type="range" min="0" max="100" value="${r[k]}" data-rel-key="${k}"></label>`).join("")}</div><p class="relationship-help">Choose a relationship type such as Showmance, Bromance, Best Friends or Rivalry, then fine-tune the six relationship ratings. The type is saved with the relationship and can influence how the relationship is presented.</p></div>`;
    const aSel=relationshipsGrid.querySelector('[data-rel-a]'),bSel=relationshipsGrid.querySelector('[data-rel-b]');
    aSel.value=currentA;bSel.value=currentB;
  }
  function setRelationshipType(a,b,type,both){
    const r=ensureRelationship(a,b);r.type=type;
    if(both){const rr=ensureRelationship(b,a);rr.type=type;}
    state.season.relationshipsCustomized=true;
  }
  function setRelationshipPair(a,b,key,value,both){
    const r=ensureRelationship(a,b);r[key]=Number(value);
    if(both){const rr=ensureRelationship(b,a);rr[key]=Number(value);}
    state.season.relationshipsCustomized=true;
  }
  function renderAlliancesSetup(){
    if(!allianceSetup)return;
    const alliances=state.alliances||[];
    const memberPicker=state.houseguests.map(h=>`<label class="member-picker-card"><input type="checkbox" data-new-alliance-member="${h.id}"><span class="member-picker-portrait">${portrait(h,"alliance-picker-portrait")}</span><span>${esc(displayName(h))}</span></label>` ).join("");
    const typeOptions=ALLIANCE_TYPES.map(t=>`<option value="${esc(t)}">${esc(t)}</option>`).join("");
    const customCards=alliances.filter(a=>a.custom).map(a=>{
      const members=a.memberIds.map(id=>{const h=byId(null,id);return h?`<div class="setup-alliance-member">${portrait(h,"alliance-mini-portrait")}<span>${esc(displayName(h))}</span></div>`:""}).join("");
      return `<div class="setup-alliance"><div><strong>${esc(a.name)}</strong><small>${esc(a.type||"Custom")} · ${a.memberIds.length} members</small></div><div class="setup-alliance-members">${members}</div><button type="button" data-remove-alliance="${a.id}" class="danger-link">Remove</button></div>`;
    }).join("");
    allianceSetup.innerHTML=`<div class="alliance-create"><label>Alliance Name<input id="newAllianceName" placeholder="e.g. The Cookout"></label><label>Alliance Type<select id="newAllianceType">${typeOptions}</select></label><div class="member-picker">${memberPicker}</div><button id="addAllianceBtn" class="primary">+ Create Alliance</button></div><div class="custom-alliance-list">${customCards||"<p class=\"muted-note\">No custom alliances yet. Simulated alliances may still form during the season.</p>"}</div>`;
    $("addAllianceBtn")?.addEventListener("click",()=>{
      const allianceName=$("newAllianceName").value.trim();
      const allianceType=$("newAllianceType").value;
      const memberIds=[...allianceSetup.querySelectorAll('[data-new-alliance-member]:checked')].map(x=>x.dataset.newAllianceMember);
      if(!allianceName){toastMsg("Enter an alliance name.");return;}
      if(memberIds.length<2){toastMsg("Choose at least two members.");return;}
      const id=`custom-alliance-${Date.now()}`;
      const a={id,name:allianceName,type:allianceType,memberIds,formedWeek:0,active:true,custom:true};
      state.alliances.push(a);
      memberIds.forEach(id=>{const h=byId(null,id);if(h&&!h.allianceIds.includes(a.id))h.allianceIds.push(a.id);});
      renderAlliancesSetup();toastMsg(`${allianceName} created.`);
    });
    allianceSetup.querySelectorAll('[data-remove-alliance]').forEach(btn=>btn.addEventListener("click",()=>{
      const id=btn.dataset.removeAlliance;state.alliances=state.alliances.filter(a=>a.id!==id);state.houseguests.forEach(h=>h.allianceIds=h.allianceIds.filter(x=>x!==id));renderAlliancesSetup();
    }));
  }
  function ensureFeedSettings(){
    state.season=state.season||{};
    if(typeof state.season.liveFeedsEnabled!=="boolean")state.season.liveFeedsEnabled=true;
    state.season.liveFeedProfile={backstories:"",priorRelationships:"",personalities:"",conflictsAndRomance:"",recurringTopics:"",feedInstructions:"",...(state.season.liveFeedProfile||{})};
  }
  function renderLiveFeedSetup(){
    ensureFeedSettings();
    if(liveFeedsToggle){liveFeedsToggle.textContent=`Live Feeds: ${state.season.liveFeedsEnabled?"ON":"OFF"}`;liveFeedsToggle.classList.toggle("off",!state.season.liveFeedsEnabled);liveFeedsToggle.setAttribute("aria-pressed",String(state.season.liveFeedsEnabled));}
    liveFeedPromptPanel?.classList.toggle("hidden",!state.season.liveFeedsEnabled);
    const p=state.season.liveFeedProfile;
    [["feedBackstories","backstories"],["feedPriorRelationships","priorRelationships"],["feedPersonalities","personalities"],["feedConflictsAndRomance","conflictsAndRomance"],["feedRecurringTopics","recurringTopics"],["feedInstructions","feedInstructions"]].forEach(([id,key])=>{const el=$(id);if(el&&document.activeElement!==el)el.value=p[key]||"";});
  }
  function syncLiveFeedSetupToState(){
    ensureFeedSettings();
    [["feedBackstories","backstories"],["feedPriorRelationships","priorRelationships"],["feedPersonalities","personalities"],["feedConflictsAndRomance","conflictsAndRomance"],["feedRecurringTopics","recurringTopics"],["feedInstructions","feedInstructions"]].forEach(([id,key])=>{const el=$(id);if(el)state.season.liveFeedProfile[key]=el.value;});
  }
  function refreshSetup(){renderCast();renderRelationships();renderAlliancesSetup();renderLiveFeedSetup();validate();$("seasonName").value=state.season.name;$("themeUrl").value=state.season.themeUrl||"";$("logoUrl").value=state.season.logoUrl||"";}
  function validate(){
    const ok=state.houseguests.every(h=>h.firstName.trim()&&h.lastName.trim());
    const first16=state.houseguests.filter(h=>Number(h.slot)!==BB25_CONFIG.seventeenthHouseguestSlot);
    const men=first16.filter(h=>h.gender==="male").length,women=first16.filter(h=>h.gender==="female").length;
    const genderOk=BB25_CONFIG.premiereGroupMode==="mixed"||(men===8&&women===8);
    validity.textContent=!ok?"Names required":(genderOk?"Cast ready":"Cast ready · premiere groups need 8 men + 8 women in Houseguests 1–16");
    validity.title=genderOk?"":`Houseguests 1–16 currently have ${men} men and ${women} women. The premiere uses 2 all-female and 2 all-male groups; otherwise groups are as gender-pure as possible.`;
    validity.classList.toggle("invalid",!ok);
  }
  function loadDemo(){state=GameState.createInitialState(BB25_CONFIG);state.season.name="Big Brother 25 — Custom Demo";const demoGenders=["male","female","male","female","female","female","male","female","male","female","male","female","male","female","male","male","female"];
    state.houseguests.forEach((h,i)=>{[h.firstName,h.lastName]=demoNames[i];h.gender=demoGenders[i];h.displayName=h.firstName;h.ratings.general=45+(i*7)%45;h.ratings.physical=40+(i*11)%55;h.ratings.mental=42+(i*13)%53;h.ratings.social=45+(i*9)%50;h.ratings.strategic=40+(i*17)%58;});refreshSetup();toastMsg("Demo cast loaded.");}
  function refreshSetupPortrait(h){const card=castGrid.querySelector(`.cast-card input[data-id="${h.id}"]`)?.closest('.cast-card');const box=card?.querySelector('.setup-portrait');if(box)box.innerHTML=portrait(h,"setup-img");const tools=card?.querySelector('.portrait-tools');if(tools)tools.innerHTML=`${h.portraitUrl?`<button type="button" class="clear-portrait" data-clear-portrait="${h.id}">Remove Picture</button>`:""}`;}
  function handleCastEdit(e){
    const el=e.target;
    const h=state.houseguests.find(x=>x.id===el.dataset.id);
    if(!h)return;
    if(el.dataset.field) { h[el.dataset.field]=el.value; if(el.dataset.field==="displayName" && !String(h.displayName||"").trim()) h.displayName=h.firstName||""; }
    if(el.dataset.rating){
      if(!h.ratings) h.ratings={general:50,physical:50,mental:50,social:50,strategic:50};
      h.ratings[el.dataset.rating]=Math.max(0,Math.min(100,Number(el.value)));
      const label=el.closest("label")?.querySelector(".rating-label b");
      if(label) label.textContent=String(h.ratings[el.dataset.rating]);
    }
    if(el.dataset.field==="portraitUrl") refreshSetupPortrait(h);
    if(el.dataset.field==="firstName"||el.dataset.field==="lastName"||el.dataset.field==="displayName"){
      const n=el.closest(".cast-card")?.querySelector(".cast-name"); if(n)n.textContent=name(h);
    }
    validate();
  }
  castGrid.addEventListener("input",handleCastEdit);
  castGrid.addEventListener("change",handleCastEdit);
  castGrid.addEventListener("change",async e=>{const el=e.target;if(!el.matches('[data-portrait-upload]'))return;const h=state.houseguests.find(x=>x.id===el.dataset.id);const file=el.files?.[0];if(!h||!file)return;if(!file.type.startsWith("image/")){toastMsg("Please choose an image file.");el.value="";return;}try{h.portraitUrl=await imageFileToDataUrl(file,640,0.82);refreshSetup();toastMsg(`${name(h)} picture uploaded.`);}catch(err){console.error(err);toastMsg("Could not read that picture.");}el.value="";});
  castGrid.addEventListener("click",e=>{const b=e.target.closest('[data-clear-portrait]');if(!b)return;const h=state.houseguests.find(x=>x.id===b.dataset.clearPortrait);if(!h)return;h.portraitUrl="";refreshSetup();toastMsg("Picture removed.");});
  function imageFileToDataUrl(file,maxSize=640,quality=0.82){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onerror=()=>reject(reader.error||new Error("File read failed"));reader.onload=()=>{const img=new Image();img.onerror=()=>reject(new Error("Image decode failed"));img.onload=()=>{const scale=Math.min(1,maxSize/Math.max(img.naturalWidth,img.naturalHeight));const canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));const ctx=canvas.getContext("2d");ctx.drawImage(img,0,0,canvas.width,canvas.height);resolve(canvas.toDataURL("image/jpeg",quality));};img.src=reader.result;};reader.readAsDataURL(file);});}

  relationshipsGrid?.addEventListener("change",e=>{
    const aSel=relationshipsGrid.querySelector('[data-rel-a]'),bSel=relationshipsGrid.querySelector('[data-rel-b]');
    if(e.target.matches('[data-rel-a],[data-rel-b]')){if(aSel.value===bSel.value){toastMsg("Choose two different houseguests.");return;}relationshipsGrid.dataset.a=aSel.value;relationshipsGrid.dataset.b=bSel.value;renderRelationships();return;}
    if(e.target.matches('[data-rel-type]')){const both=relationshipsGrid.querySelector('[data-rel-both]')?.checked;setRelationshipType(aSel.value,bSel.value,e.target.value,both);return;}
  });
  relationshipsGrid?.addEventListener("input",e=>{
    if(!e.target.matches('[data-rel-key]'))return;const a=relationshipsGrid.dataset.a,b=relationshipsGrid.dataset.b,both=relationshipsGrid.querySelector('[data-rel-both]')?.checked;setRelationshipPair(a,b,e.target.dataset.relKey,e.target.value,both);const out=relationshipsGrid.querySelector(`[data-rel-value="${e.target.dataset.relKey}"]`);if(out)out.textContent=e.target.value;
  });

  $("seasonName").addEventListener("input",e=>state.season.name=e.target.value);$("themeUrl").addEventListener("input",e=>state.season.themeUrl=e.target.value);$("logoUrl").addEventListener("input",e=>state.season.logoUrl=e.target.value);
  liveFeedsToggle?.addEventListener("click",()=>{ensureFeedSettings();state.season.liveFeedsEnabled=!state.season.liveFeedsEnabled;renderLiveFeedSetup();toastMsg(state.season.liveFeedsEnabled?"Detailed live feeds enabled.":"Live feeds disabled for this season.");});
  ["feedBackstories","feedPriorRelationships","feedPersonalities","feedConflictsAndRomance","feedRecurringTopics","feedInstructions"].forEach(id=>$(id)?.addEventListener("input",syncLiveFeedSetupToState));
  $("loadDemoBtn").onclick=loadDemo;$("resetBtn").onclick=()=>{if(confirm("Reset the entire cast?")){state=GameState.createInitialState(BB25_CONFIG);refreshSetup();}};
  $("saveBtn").onclick=()=>{localStorage.setItem(STORAGE_KEY,JSON.stringify(state));toastMsg("Cast, relationships and alliances saved.");};
  $("exportBtn").onclick=()=>{const b=new Blob([JSON.stringify(state,null,2)],{type:"application/json"}),a=document.createElement("a");a.href=URL.createObjectURL(b);a.download="bb25-custom-season.json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);};
  $("importInput").onchange=async e=>{try{const x=JSON.parse(await e.target.files[0].text());if(!x.houseguests||x.houseguests.length!==17)throw Error("Invalid 17-player cast");x.relationships=x.relationships||{};Object.values(x.relationships).forEach(row=>Object.values(row||{}).forEach(r=>{if(r&&!r.type)r.type="Unspecified";}));x.alliances=(x.alliances||[]).map(a=>({...a,type:a.type||"Custom"}));x.season=x.season||{};if(typeof x.season.liveFeedsEnabled!=="boolean")x.season.liveFeedsEnabled=true;x.season.liveFeedProfile={backstories:"",priorRelationships:"",personalities:"",conflictsAndRomance:"",recurringTopics:"",feedInstructions:"",...(x.season.liveFeedProfile||{})};x.houseguests.forEach(h=>{h.displayName=String(h.displayName||h.firstName||"").trim()||h.firstName||"";});state=x;refreshSetup();toastMsg("Season imported.");}catch(err){alert("Import failed: "+err.message)}e.target.value="";};
  $("simulateBtn").onclick=startSeason;$("resimulateBtn").onclick=startSeason;$("backToSetupBtn").onclick=resetSetup;
  previousBtn.onclick=previous;nextBtn.onclick=next;revealWeekBtn.onclick=revealWeek;revealSeasonBtn.onclick=()=>revealTo(history.length-1);
  timeline.addEventListener("click",e=>{const b=e.target.closest("button[data-index]");if(!b)return;const i=Number(b.dataset.index);if(i<=pointer+1)revealTo(i);});
  document.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>{activeTab=b.dataset.tab;document.querySelectorAll("[data-tab]").forEach(x=>x.classList.toggle("active",x===b));renderTab();});

  function resume(){try{
    let raw=localStorage.getItem(STORAGE_KEY);
    if(!raw){ for(const key of LEGACY_STORAGE_KEYS){ raw=localStorage.getItem(key); if(raw) break; } }
    if(!raw)return;
    const x=JSON.parse(raw); if(!x.houseguests)return;
    x.houseguests.forEach(h=>{h.displayName=String(h.displayName||h.firstName||"").trim()||h.firstName||"";}); state=x; state.intendedTarget=state.intendedTarget||null; state.targetHistory=state.targetHistory||[]; state.backdoorTargetId=state.backdoorTargetId||null;
    history=state.history||[];
    const saved=Number(localStorage.getItem(REVEAL_KEY));
    if(history.length){pointer=Number.isFinite(saved)?saved:-1;setupView.classList.add("hidden");seasonView.classList.remove("hidden");updateSeasonUI();}
  }catch(e){console.warn(e)}}
  refreshSetup();resume();
})();
