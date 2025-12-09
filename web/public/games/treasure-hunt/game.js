(() => {

  "use strict";

  const BOARD_W = 720;
  const BOARD_H = 480;
  const ENTITY_SIZE = 32; // <-- unified size for gold + powerups
  const GAME_DURATION = 60;

  const DIFFICULTY = {
    easy:   { label: "Easy Waters",   aiSpeed: 2.4, treasureRate: 2500, powerRate: 4500 },
    medium: { label: "Medium Seas",   aiSpeed: 3.2, treasureRate: 2000, powerRate: 4000 },
    hard:   { label: "Rough Storm",   aiSpeed: 4.0, treasureRate: 1600, powerRate: 3500 },
    insane: { label: "Cursed Ocean",  aiSpeed: 4.8, treasureRate: 1200, powerRate: 3000 }
  };

  // ------- DOM REFERENCES --------
  const screens = {
  menu: document.getElementById("menu-screen"),
  game: document.getElementById("game-screen"),
  end: document.getElementById("end-screen"),
  leaderboard: document.getElementById("leaderboard-screen") // FIXED
};



  const inputP1 = document.getElementById("player1Name");
  const difficultySelect = document.getElementById("difficultySelect");

  const btnStart = document.getElementById("btnStart");
  const btnRestart = document.getElementById("btnRestart");
  const btnMenu = document.getElementById("btnMenu");
  const btnOpenLeaderboard = document.getElementById("btnOpenLeaderboard");
  const btnBackFromLeaderboard = document.getElementById("btnBackFromLeaderboard");

btnOpenLeaderboard.addEventListener("click", () => {
  loadLeaderboard();
  showScreen("leaderboard-screen");
});

btnBackFromLeaderboard.addEventListener("click", () => {
  showScreen("menu");
});



  const hudP1Name = document.getElementById("hudP1Name");
  const hudP1Score = document.getElementById("hudP1Score");
  const hudAiScore = document.getElementById("hudAiScore");
  const hudTimer = document.getElementById("hudTimer");
  const hudDiff = document.getElementById("hudDiff");

  const gameBoard = document.getElementById("gameBoard");
  const commentFeed = document.getElementById("commentFeed");
  const leaderBars = document.getElementById("leaderBars");

  const endTitle = document.getElementById("endTitle");
  const endSummary = document.getElementById("endSummary");


  // ---- GAME STATE ----
  let players = [];
  let ai = null;
  let treasures = [];
  let powerups = [];
  let keys = {};
  let running = false;
  let timeLeft = GAME_DURATION;
  let diff = DIFFICULTY.medium;

  let treasureInterval = null;
  let powerInterval = null;
  let timerInterval = null;
  let mainLoopId = null;
  let aiFrozen = false;


  // -------------- CONTROLS ----------------

  window.addEventListener("keydown", e => (keys[e.key] = true));
  window.addEventListener("keyup", e => delete keys[e.key]);


  // ----------- UTILS ----------------

  const rand = (min, max) => Math.random() * (max - min) + min;

  const clamp = (v, min, max) => Math.max(min, Math.min(v, max));

  function showScreen(id) {
    Object.values(screens).forEach(s => s.classList.remove("active"));
    screens[id].classList.add("active");
  }

  function addComment(text) {
    const el = document.createElement("div");
    el.className = "comment-item";
    el.textContent = text;
    commentFeed.prepend(el);
  }


  // ------------ LEADERBOARD -----------

  function updateLeaderboard() {
  if (!players.length || !ai) return;

  leaderBars.innerHTML = "";

  const entries = [
    { name: players[0].name, score: players[0].score },
    { name: "🤖 Captain Bloodbyte", score: ai.score }
  ];

  entries.sort((a, b) => b.score - a.score);

  const maxScore = Math.max(entries[0].score, 1);

  entries.forEach(entry => {
    const row = document.createElement("div");
    row.className = "leader-row";

    const label = document.createElement("div");
    label.className = "leader-bar-label";
    label.textContent = entry.name;
    row.appendChild(label);

    const bg = document.createElement("div");
    bg.className = "leader-bar-bg";

    const fill = document.createElement("div");
    fill.className = "leader-bar-fill";
    fill.style.width = (entry.score / maxScore) * 100 + "%";

    bg.appendChild(fill);
    row.appendChild(bg);

    leaderBars.appendChild(row);
  });
}
function loadLeaderboard() {
  const container = document.getElementById("fullLeaderboard");
  container.innerHTML = "";

  const entries = [
    { name: players[0]?.name || "Player", score: players[0]?.score || 0 },
    { name: "🤖 Captain Bloodbyte", score: ai?.score || 0 }
  ];

  entries.sort((a, b) => b.score - a.score);

  entries.forEach(entry => {
    const row = document.createElement("div");
    row.className = "lb-row";
    row.innerHTML = `<strong>${entry.name}</strong> — ${entry.score} pts`;
    container.appendChild(row);
  });
}



  // -------- COLLECTIBLES ----------

  function createTreasure(fake=false) {
    const el = document.createElement("div");
    el.className = "entity treasure";
    el.style.fontSize = "26px";
    el.textContent = fake ? "❌" : "💰";

    const x = rand(20, BOARD_W-20);
    const y = rand(20, BOARD_H-20);

    el.style.left = x + "px";
    el.style.top = y + "px";

    gameBoard.appendChild(el);
    treasures.push({ el, x, y, fake });
  }

  function createPowerup(type=null) {
    const powerTypes = ["freeze","speed","trap"];
    type = type || powerTypes[Math.floor(Math.random()*powerTypes.length)];

    const el = document.createElement("div");
    el.className = "entity powerup";
    el.style.fontSize = "26px";

    el.textContent = type === "freeze" ? "❄️" : type === "speed" ? "⚡" : "💣";

    const x = rand(20, BOARD_W-20);
    const y = rand(20, BOARD_H-20);

    el.style.left = x + "px";
    el.style.top = y + "px";

    gameBoard.appendChild(el);

    powerups.push({ el, x, y, type });
  }


  // -------- POWERUP EFFECTS ----------

  function freezeAI(ms=3000){
    aiFrozen = true;
    setTimeout(()=> aiFrozen = false, ms);
  }

  function applyPowerupToPlayer(p, type){
    if(type==="freeze"){
      addComment(`${p.name} froze the AI ❄️`);
      freezeAI();
    }

    if(type==="speed"){
      addComment(`${p.name} activated Speed Boost ⚡`);
      const old=p.speed;
      p.speed*=1.8;
      setTimeout(()=>p.speed=old,3000);
    }

    if(type==="trap"){
      ai.score = Math.max(0, ai.score - 2);
      addComment(`💣 Trap! AI loses 2 points`);
      hudAiScore.textContent = ai.score;
      updateLeaderboard();
    }
  }


  // -------- MOVEMENT ----------

  function movePlayers(){
    const p = players[0];
    if(!p.alive) return;

    let dx=0, dy=0;
    if(keys["ArrowUp"]) dy=-1;
    if(keys["ArrowDown"]) dy=1;
    if(keys["ArrowLeft"]) dx=-1;
    if(keys["ArrowRight"]) dx=1;

    if(dx && dy){ dx*=0.7; dy*=0.7;}

    p.x += dx * p.speed;
    p.y += dy * p.speed;

    p.x = clamp(p.x, 12, BOARD_W-12);
    p.y = clamp(p.y, 12, BOARD_H-12);

    p.el.style.left = p.x + "px";
    p.el.style.top = p.y + "px";
  }


  function moveAI(){

    if(!ai || !ai.alive || aiFrozen) return;

    const realGold = treasures.filter(t=>!t.fake);

    if(realGold.length===0) return;

    const t = realGold[0];

    let dx = Math.abs(t.x - ai.x) > Math.abs(t.y - ai.y) ? (t.x > ai.x ? 1:-1) : 0;
    let dy = dx===0 ? (t.y > ai.y ? 1:-1) : 0;

    ai.x += dx * ai.speed;
    ai.y += dy * ai.speed;

    ai.x = clamp(ai.x, 12, BOARD_W-12);
    ai.y = clamp(ai.y, 12, BOARD_H-12);

    ai.el.style.left = ai.x + "px";
    ai.el.style.top = ai.y + "px";
  }


  // ------- COLLISIONS --------

  function checkCollisions(){

    const p = players[0];

    // player treasure
    treasures = treasures.filter(t=>{
      if(Math.hypot(p.x - t.x, p.y - t.y) < ENTITY_SIZE){
        if(!t.fake){
          p.score++;
          hudP1Score.textContent=p.score;
        }
        addComment(`${p.name} collected treasure 💰`);
        t.el.remove();
        updateLeaderboard();
        return false;
      }
      return true;
    });

    // AI treasure
    treasures = treasures.filter(t=>{
      if(Math.hypot(ai.x - t.x, ai.y - t.y) < ENTITY_SIZE){

        if(!t.fake){
          ai.score++;
          addComment(`🤖 AI collected treasure 💰`);
        } else {
          ai.score = Math.max(0, ai.score - 2);
          addComment(`🤣 AI grabbed FAKE treasure ❌ -2 points`);
        }

        hudAiScore.textContent = ai.score;
        t.el.remove();
        updateLeaderboard();
        return false;
      }
      return true;
    });


    // powerups (player only)
    powerups = powerups.filter(pu=>{
      if(Math.hypot(p.x - pu.x, p.y - pu.y) < ENTITY_SIZE){
        applyPowerupToPlayer(p, pu.type);
        pu.el.remove();
        return false;
      }
      return true;
    });
  }

  function handleTreasureCollisions() {
  const p = players[0];

  treasures = treasures.filter(t => {
    if (Math.hypot(p.x - t.x, p.y - t.y) < 22) {
      if (!t.fake) {
        p.score++;
        hudP1Score.textContent = p.score;
        addComment(`🏴‍☠️ Player collected treasure 💰`);
      } 
      t.el.remove();
      updateLeaderboard();
      return false;
    }
    return true;
  });

  // AI treasure logic
  treasures = treasures.filter(t => {
    if (Math.hypot(ai.x - t.x, ai.y - t.y) < 22) {
      if (!t.fake) {
        ai.score++;
        hudAiScore.textContent = ai.score;
        addComment(`🤖 AI collected treasure 💰`);
      } else {
        ai.score -= 2;
        hudAiScore.textContent = ai.score;
        addComment(`🤖 AI grabbed FAKE treasure ❌ -2 points`);
      }
      t.el.remove();
      updateLeaderboard();
      return false;
    }
    return true;
  });
}

  // -------- GAME LOOP -----------

  function loop(){
    if(!running) return;
    movePlayers();
    moveAI();
    checkCollisions();
    updateLeaderboard();
    mainLoopId = requestAnimationFrame(loop);
  }


  // -------- START + END --------

  function setup(){
    gameBoard.innerHTML="";
    treasures=[];
    powerups=[];
    players=[];

    const name = inputP1.value.trim() || "Player";
    hudP1Name.textContent=name;

    // player
    const px=80, py=BOARD_H/2;
    const pEl=document.createElement("div");
    pEl.className="entity player1";
    pEl.style.fontSize="30px";
    pEl.textContent="🏴‍☠️";
    pEl.style.left=px+"px";
    pEl.style.top=py+"px";
    gameBoard.appendChild(pEl);

    players.push({name,x:px,y:py,speed:4,score:0,alive:true,el:pEl});

    // AI
    const ax=BOARD_W/2, ay=BOARD_H/2;
    const aiEl=document.createElement("div");
    aiEl.className="entity ai";
    aiEl.style.fontSize="30px";
    aiEl.textContent="🤖";
    aiEl.style.left=ax+"px";
    aiEl.style.top=ay+"px";
    gameBoard.appendChild(aiEl);

    ai={name:"AI",x:ax,y:ay,speed:diff.aiSpeed,score:0,alive:true,el:aiEl};

    createTreasure();
    createTreasure();
  }


  function startGame(){
    diff = DIFFICULTY[difficultySelect.value];
    hudDiff.textContent = diff.label;

    setup();
    updateLeaderboard();

    running=true;
    timeLeft=GAME_DURATION;
    hudTimer.textContent=timeLeft;
    addComment("⚔️ The hunt begins!");

    timerInterval=setInterval(()=>{
      timeLeft--;
      hudTimer.textContent=timeLeft;
      if(timeLeft<=0) endGame();
    },1000);

    treasureInterval=setInterval(()=>createTreasure(Math.random()<0.2), diff.treasureRate);
    powerInterval=setInterval(()=>createPowerup(), diff.powerRate);

    requestAnimationFrame(loop);
    function saveToGlobalLeaderboard(name, score) {
  const data = JSON.parse(localStorage.getItem("pirateLeaderboard") || "[]");

  data.push({ name, score, date: new Date().toLocaleDateString() });

  data.sort((a,b)=>b.score - a.score);
  if(data.length > 20) data.length = 20; // keep top 20

  localStorage.setItem("pirateLeaderboard", JSON.stringify(data));
}

function loadLeaderboard(){
  const container = document.getElementById("savedLeaderboard");
  const data = JSON.parse(localStorage.getItem("pirateLeaderboard") || "[]");

  container.innerHTML = "";

  if (!data.length) {
    container.innerHTML = "<p>No recorded scores yet.</p>";
    return;
  }

  data.forEach((entry, index) => {
    const row = document.createElement("div");
    row.className = "lb-row";
    row.textContent = `${index+1}. ${entry.name} — ${entry.score} 💰 (${entry.date})`;
    container.appendChild(row);
  });
}

    showScreen("game");
  }

function endGame() {
  if (!running) return;
  running = false;

  clearInterval(timerInterval);
  clearInterval(treasureInterval);
  clearInterval(powerInterval);
  cancelAnimationFrame(mainLoopId);

  const playerScore = players[0].score;
  const aiScore = ai.score;
  const playerName = players[0].name;

    // 👉 Send final score to Next.js for leaderboard
  window.parent.postMessage(
    {
      type: "GAME_SCORE",
      value: playerScore
    },
    "*"
  );

  // Winner message logic stays same
  endTitle.textContent =
    aiScore > playerScore
      ? "💀 AI Rules the Seas!"
      : playerScore > 0
      ? "🏴‍☠️ Pirate Victory!"
      : "🌊 No survivors...";

  // Clean formatted scoreboard (no "Final Score")
  endSummary.innerHTML = `
    <strong>${playerName}</strong> — ${playerScore} pts<br>
    🤖 Captain Bloodbyte — ${aiScore} pts
  `;

  // ⭐ Update leaderboard ONLY if player beats AI
  if (playerScore > aiScore) {
    const stored = JSON.parse(localStorage.getItem("leaderboard") || "[]");

    stored.push({
      name: playerName,
      score: playerScore,
      date: new Date().toISOString(),
    });

    // Sort leaderboard highest → lowest
    stored.sort((a, b) => b.score - a.score);

    localStorage.setItem("leaderboard", JSON.stringify(stored));
  }

  setTimeout(() => showScreen("end"), 300);
}

 



  // ------- BUTTONS --------
  btnStart.onclick=startGame;
  btnRestart.onclick=()=>showScreen("menu");
  btnMenu.onclick=()=>showScreen("menu");
  document.getElementById("btnOpenLeaderboard")?.addEventListener("click", () => {
  loadLeaderboard();
  showScreen("leaderboard");
});

document.getElementById("btnBackFromLeaderboard")?.addEventListener("click", () => {
  showScreen("menu");
});

  showScreen("menu");
})();
