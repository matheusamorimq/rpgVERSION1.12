// script.js - Atualizado com sistema de classes (Guerreiro / Maga) e Armaduras por Tier
// Assumindo que os assets da Maga existem com os nomes fornecidos (MAGA.png, MAGADIREITA.png, MAGACOSTAS.png, MAGA_WALK_...)
// e que BOLAMAGAFOGO.png existe para o projétil da maga.

window.addEventListener("load", () => {
    const canvas = document.getElementById("gameCanvas");
    const ctx = canvas.getContext("2d");
    const xpBarElem = document.getElementById("xpBar");

    // =================================================================
    // REFERÊNCIAS DOS MENUS E BOTÕES
    // =================================================================
    const classMenu = document.getElementById("classMenu");
    const mainMenu = document.getElementById("mainMenu");
    const pauseMenu = document.getElementById("pauseMenu");
    const controlsMenu = document.getElementById("controlsMenu");
    const upgradeMenu = document.getElementById("upgradeMenu"); // O DIV principal

    const chooseWarriorBtn = document.getElementById("chooseWarriorBtn");
    const chooseMageBtn = document.getElementById("chooseMageBtn");
    const confirmClassBtn = document.getElementById("confirmClassBtn");
    const warriorSelectedTag = document.getElementById("warriorSelectedTag");
    const mageSelectedTag = document.getElementById("mageSelectedTag");

    // Botões de navegação
    const startButton = document.getElementById("startButton");
    const resumeButton = document.getElementById("resumeButton");
    const returnToMainButton = document.getElementById("returnToMainButton");
    const controlsFromMainButton = document.getElementById("controlsFromMainButton");
    const controlsFromPauseButton = document.getElementById("controlsFromPauseButton");
    const backFromControlsButton = document.getElementById("backFromControlsButton");

    // Créditos
    const creditsMenu = document.getElementById("creditsMenu");
    const creditsButton = document.getElementById("creditsButton");
    const backFromCreditsButton = document.getElementById("backFromCreditsButton");
    // =================================================================

    const IMG_PATH = "assets/";

    // =================================================================
    // CLASSES: parâmetros básicos (genéricos)
    // =================================================================
    const CLASSES = {
        // --- MODIFICAÇÃO 1: Adicionando w e h por classe ---
        warrior: { key: "warrior", name: "Guerreiro", maxHp: 300, atk: 12, def: 8, speed: 2.00, w: 56, h: 50 }, // Tamanho padrão Guerreiro
        mage:    { key: "mage",    name: "Maga",     maxHp: 120, atk: 40, def: 1, speed: 1.10, w: 68, h: 60 }  // Tamanho personalizado Maga
        // ---------------------------------------------------
    };

    let selectedClass = "warrior"; // padrão
    // Atualiza os cards com valores
    function updateClassCards(){
        document.getElementById("warriorHp").textContent = CLASSES.warrior.maxHp;
        document.getElementById("warriorAtk").textContent = CLASSES.warrior.atk;
        document.getElementById("warriorDef").textContent = CLASSES.warrior.def;
        document.getElementById("warriorSpd").textContent = CLASSES.warrior.speed;

        document.getElementById("mageHp").textContent = CLASSES.mage.maxHp;
        document.getElementById("mageAtk").textContent = CLASSES.mage.atk;
        document.getElementById("mageDef").textContent = CLASSES.mage.def;
        document.getElementById("mageSpd").textContent = CLASSES.mage.speed;
    }
    updateClassCards();

    chooseWarriorBtn.onclick = () => {
        selectedClass = "warrior";
        warriorSelectedTag.style.display = "block";
        mageSelectedTag.style.display = "none";
    };
    chooseMageBtn.onclick = () => {
        selectedClass = "mage";
        warriorSelectedTag.style.display = "none";
        mageSelectedTag.style.display = "block";
    };
    confirmClassBtn.onclick = () => {
        // Agora, confirma a classe e INICIA O JOGO
        applyClassStats(selectedClass); 
        restartGame();
        setGameState("running");
    };

    // =================================================================
    // --- SPRITES: Jogador (agora suportando ambas as classes e tiers)
    // =================================================================
    
    // NOVO: Mapeamento de prefixos de armadura para Tiers
    const ARMOR_PREFIXES = {
        1: "COURO",
        2: "PRATA",
        3: "OURO",
        4: "DIAMANTE",
        5: "LENDARIO"
    };

    // Função auxiliar para gerar a URL dos sprites de uma classe/tier
    function generateClassSprites(prefix) {
        return {
            standLeft: IMG_PATH + prefix + ".png",
            standRight: IMG_PATH + prefix + "DIREITA.png",
            standUp: IMG_PATH + prefix + "COSTAS.png",
            walkLeft: [IMG_PATH + prefix + "_WALK_L_1.png", IMG_PATH + prefix + "_WALK_L_2.png"],
            walkRight: [IMG_PATH + prefix + "_WALK_R_1.png", IMG_PATH + prefix + "_WALK_R_2.png"],
            walkUp: [IMG_PATH + prefix + "_WALK_U_1.png", IMG_PATH + prefix + "_WALK_U_2.png"]
        };
    }
    
    // Mappings for all tiers of warrior and the mage
    const CLASS_SPRITES = {
        warrior: {
            // Tier 1 (Nível 1-9) - COURO
            1: generateClassSprites(ARMOR_PREFIXES[1]), 
            // Tier 2 (Nível 10-19) - PRATA
            2: generateClassSprites(ARMOR_PREFIXES[2]), 
            // Tier 3 (Nível 20-29) - OURO
            3: generateClassSprites(ARMOR_PREFIXES[3]), 
            // Tier 4 (Nível 30-39) - DIAMANTE
            4: generateClassSprites(ARMOR_PREFIXES[4]),
            // Tier 5 (Nível 40) - LENDARIO
            5: generateClassSprites(ARMOR_PREFIXES[5]),
        },
        mage: {
            // Maga mantém o mesmo sprite em todos os tiers
            1: generateClassSprites("MAGA"),
            2: generateClassSprites("MAGA"),
            3: generateClassSprites("MAGA"),
            4: generateClassSprites("MAGA"),
            5: generateClassSprites("MAGA"),
        }
    };
    
    // Pré-carregamento de sprites por classe e tier
    const loadedClassSprites = {
        warrior: { 1: {}, 2: {}, 3: {}, 4: {}, 5: {} },
        mage: { 1: {}, 2: {}, 3: {}, 4: {}, 5: {} }
    };

    function preloadClassSprites(){
        for(const c of Object.keys(CLASS_SPRITES)){
            for(const t of Object.keys(CLASS_SPRITES[c])){
                const s = CLASS_SPRITES[c][t];
                const target = loadedClassSprites[c][t];
                
                target.stand = {};
                target.walk = {};
                
                target.stand.left = new Image(); target.stand.left.src = s.standLeft;
                target.stand.right = new Image(); target.stand.right.src = s.standRight;
                target.stand.up = new Image(); target.stand.up.src = s.standUp;

                target.walk.left = s.walkLeft.map(src=>{ const i=new Image(); i.src=src; return i; });
                target.walk.right = s.walkRight.map(src=>{ const i=new Image(); i.src=src; return i; });
                target.walk.up = s.walkUp.map(src=>{ const i=new Image(); i.src=src; return i; });
            }
        }
    }
    preloadClassSprites();

    // =================================================================
    // --- SPRITES: Monstros (mantidos)
    // =================================================================
    const monsterSpritesByTierLeft = {
        1: IMG_PATH + "JELLY.png",
        2: IMG_PATH + "ROXINHO.png",
        3: IMG_PATH + "AZULAO.png",
        4: IMG_PATH + "TIGRAO.png",
        5: IMG_PATH + "FINALBOSS.png"
    };

    const monsterSpritesByTierRight = {
        1: IMG_PATH + "JELLYDIREITA.png",
        2: IMG_PATH + "ROXINHODIREITA.png",
        3: IMG_PATH + "AZULAODIREITA.png",
        4: IMG_PATH + "TIGRAODIREITA.png",
        5: IMG_PATH + "FINALBOSSDIREITA.png"
    };

    // =================================================================
    // PRÉ-CARREGAMENTO DOS SPRITES DOS MONSTROS
    // =================================================================
    const loadedMonsterSprites = {
        left: {},
        right: {}
    };

    function preloadMonsterSprites() {
        const loadSet = (sourceMap, destMap) => {
            for(const tier in sourceMap) {
                const img = new Image();
                img.src = sourceMap[tier]; 
                destMap[tier] = img;
            }
        };

        loadSet(monsterSpritesByTierLeft, loadedMonsterSprites.left);
        loadSet(monsterSpritesByTierRight, loadedMonsterSprites.right);
    }
    preloadMonsterSprites();

    // =================================================================
    // Outros assets
    // =================================================================
    const mapImg = new Image(); mapImg.src = IMG_PATH + "MAP.png";
    const mapDarkImg = new Image(); mapDarkImg.src = IMG_PATH + "MAPDARK.png";
    const gameOverImg = new Image(); gameOverImg.src = IMG_PATH + "GAMEOVER.png";
    const winImg = new Image(); winImg.src = IMG_PATH + "WIN.png";
    const coracaoImg = new Image(); coracaoImg.src = IMG_PATH + "CORACAO.png";
    const coracaoRoxoImg = new Image(); coracaoRoxoImg.src = IMG_PATH + "CORACAOROXO.png";
    const fireballImg = new Image(); fireballImg.src = IMG_PATH + "BOLADEFOGO.png";
    const mageFireImg = new Image(); mageFireImg.src = IMG_PATH + "BOLAMAGA.png";

    const bloodImg = new Image(); bloodImg.src = IMG_PATH + "SANGUE.png"; 

    // Audio pools (kept for compatibility)
    const SWORD_SOUND_VOLUME = 0.6;
    const SWORD_POOL_SIZE = 4; 
    const swordSoundPool = [];
    for (let i = 0; i < SWORD_POOL_SIZE; i++) { swordSoundPool.push(new Audio(IMG_PATH + "ESPADA.mp3")); swordSoundPool[i].volume = SWORD_SOUND_VOLUME; }
    let currentSoundIndex = 0;

    const IMPACT_SOUND_VOLUME = 0.4; 
    const IMPACT_POOL_SIZE = 3; 
    const impactSoundPool = [];
    for (let i = 0; i < IMPACT_POOL_SIZE; i++) { impactSoundPool.push(new Audio(IMG_PATH + "IMPACTO.mp3")); impactSoundPool[i].volume = IMPACT_SOUND_VOLUME; }
    let currentImpactIndex = 0;

    const WALK_SOUND_VOLUME = 0.2; 
    const walkSound = new Audio(IMG_PATH + "ANDAR.mp3");
    walkSound.volume = WALK_SOUND_VOLUME;
    walkSound.loop = true; 

    const LEVEL_UP_SOUND_VOLUME = 0.5; 
    const levelUpSound = new Audio(IMG_PATH + "LEVELUP.mp3");
    levelUpSound.volume = LEVEL_UP_SOUND_VOLUME;

    const FIREBALL_SOUND_VOLUME = 0.3; 
    const FIREBALL_POOL_SIZE = 3; 
    const fireballSoundPool = [];
    for (let i = 0; i < FIREBALL_POOL_SIZE; i++) { fireballSoundPool.push(new Audio(IMG_PATH + "BOLADEFOGO.mp3")); fireballSoundPool[i].volume = FIREBALL_SOUND_VOLUME; }
    let currentFireballIndex = 0;

    const PLAYER_HIT_SOUND_VOLUME = 0.7; 
    const PLAYER_HIT_POOL_SIZE = 2; 
    const playerHitSoundPool = [];
    for (let i = 0; i < PLAYER_HIT_POOL_SIZE; i++) { playerHitSoundPool.push(new Audio(IMG_PATH + "SOCO.mp3")); playerHitSoundPool[i].volume = PLAYER_HIT_SOUND_VOLUME; }
    let currentHitIndex = 0;

    // Weapon sprites (kept)
    const weaponSpritesByTier = {
        1: IMG_PATH + "ESPADA.png", 
        2: IMG_PATH + "ESPADAPRATA.png", 
        3: IMG_PATH + "ESPADAOURO.png", 
        4: IMG_PATH + "ESPADADIAMANTE.png", 
        5: IMG_PATH + "ESPADALENDARIA.png" 
    };
    const loadedWeaponImgs = {};
    for(const tier in weaponSpritesByTier) {
        const img = new Image();
        img.src = weaponSpritesByTier[tier];
        loadedWeaponImgs[tier] = img;
    }
    let weaponImg = loadedWeaponImgs[1];

    // =================================================================
    // Weapon draw size (fixed constants to avoid undefined crash)
    const WEAPON_W = 64;
    const WEAPON_H = 64;

    // =================================================================
    // GAME BALANCE CONSTANTS
    // =================================================================
    const PLAYER_ATTACK_RANGE = 120;
    const PLAYER_ATTACK_COOLDOWN = 220;
    const PLAYER_ATTACK_DURATION = 550;
    const PLAYER_INVINCIBILITY_DURATION = 800;
    const PLAYER_KNOCKBACK_STRENGTH = 6;
    const PLAYER_KNOCKBACK_DURATION = 150;

    const MONSTER_BASE_SPEED = 1.30;
    const MONSTER_SEPARATION_STRENGTH = 0.15;
    const SAFE_SPAWN_DISTANCE = 150;

    const FIREBALL_DMG_PERCENT = 0.25; 
    const FIREBALL_SPEED = 4.5;	

    const MAGE_ATK_MULTIPLIER = 3.5;
    
    // --- ALTERAÇÕES AQUI ---
    const MAGE_BASE_DAMAGE_OFFSET = 0;
    const MAGE_PROJECTILE_SPEED = 6.0;
    const MAGE_ATTACK_COOLDOWN = 500; // ms
    // -----------------------

    // Simple MONSTER_SCALING map used in collisions (MOVIDO PARA CIMA)
    const MONSTER_SCALING = {
        1: { dmgPercent: 0.17, cd: 2000 },
        2: { dmgPercent: 0.22, cd: 1900 },
        3: { dmgPercent: 0.28, cd: 1700 },
        4: { dmgPercent: 0.34, cd: 1500 },
        5: { dmgPercent: 0.60, cd: 3000 }
    };

    // =================================================================
    // Player object (now class-aware)
    // =================================================================
    const PLAYER_BASE = { maxHp: 300, atk: 12, def: 2, speed: 2.3 };

    const player = {
        x: 380, y: 280, w: 56, h: 56,
        maxHp: PLAYER_BASE.maxHp,
        hp: PLAYER_BASE.maxHp, // BUG FIX: Set initial HP to base maxHp
        atk: PLAYER_BASE.atk,
        def: PLAYER_BASE.def,
        speed: PLAYER_BASE.speed,
        level: 1,
        xp: 0,
        xpToNext: 80, 
        xpMultiplier: 1.0,
        currentWalkSprites: null,
        standSprite: null,
        currentFrame: 0,
        frameTimer: 0,
        frameDuration: 120,
        facing: "left",
        isAttacking: false,
        attackAngle: 0,
        attackRadius: PLAYER_ATTACK_RANGE * 0.7,
        attackDuration: PLAYER_ATTACK_DURATION,
        attackTimer: 0,
        isDashing: false,
        dashDuration: 150,
        dashSpeed: 10,
        dashCooldown: 1000,
        lastDash: 0,
        lastHitByProjectile: 0,
        isMoving: false,
        lastHitTime: 0,
        isKnockedBack: false,
        knockbackDirX: 0,
        knockbackDirY: 0,
        knockbackTimer: 0,
        lastAttackAt: 0
    };

    let gameState = "mainMenu"; // ALTERADO: Começa em mainMenu
    let lastGameState = "mainMenu"; // ALTERADO: Começa em mainMenu
    let monsters = [];
    let hearts = [];
    let projectiles = [];	
    let swordTrail = []; 
    let bloodParticles = []; 
    let dustParticles = []; 
    let isGameOver = false;
    let isVictory = false;
    let lastPlayerHit = 0;
    let keys = {};
    let lastTimestamp = performance.now();
    let trailCounter = 0; 
    let animationFrameId; 
    
    // CORREÇÃO: Declaração única de _monsterIdCounter, movida para cá.
    let _monsterIdCounter = 1; 

    // ATUALIZADO: Lógica de Tier para Lv 10, 20, 30, 40
    function getPlayerTier(){
        if (player.level >= 40) return 5;
        if (player.level >= 30) return 4;
        if (player.level >= 20) return 3;
        if (player.level >= 10) return 2;
        return 1;
    }

    // Apply selected class stats to player
    function applyClassStats(clsKey){
        const cls = CLASSES[clsKey] || CLASSES.warrior;
        player.maxHp = cls.maxHp;
        player.hp = cls.maxHp;
        player.atk = cls.atk;
        player.def = cls.def;
        player.speed = cls.speed;
        // --- MODIFICAÇÃO 2: Aplicando w e h da classe ---
        player.w = cls.w; 
        player.h = cls.h;
        // ------------------------------------------------
        // update sprites to class set
        updatePlayerSprite();
        updateWeaponSprite();
        updateUI();
    }

    // Weapon sprite selection unchanged
    function updateWeaponSprite(){
        const tierNum = getPlayerTier();
        weaponImg = loadedWeaponImgs[tierNum];
    }

    // Update player sprite now uses selectedClass and tier
    function updatePlayerSprite(){
        const tierNum = getPlayerTier();
        const cls = selectedClass; 
        
        // Seleciona o conjunto de sprites correto (classe + tier)
        const currentClassSprites = loadedClassSprites[cls][tierNum] || loadedClassSprites[cls][1];

        if (player.facing === "right") {
            player.standSprite = currentClassSprites.stand.right || currentClassSprites.stand.left;
            player.currentWalkSprites = currentClassSprites.walk.right;
        } else if (player.facing === "up") {
            player.standSprite = currentClassSprites.stand.up;
            player.currentWalkSprites = currentClassSprites.walk.up;
        } else { // left/default
            player.standSprite = currentClassSprites.stand.left;
            player.currentWalkSprites = currentClassSprites.walk.left;
        }
    }

    updatePlayerSprite();
    updateWeaponSprite();

    function clamp(v, a, b){ return Math.max(a, Math.min(b,v)); }
    function rectOverlap(a,b){ return !(a.x+a.w<b.x || a.x>b.x+b.w || a.y+a.h<b.y || a.y>b.y+b.h); }

    function calculateMaxMonsters(){ return player.level>=40 ? 1 : 3 + Math.floor(Math.random()*3); }

    function setGameState(newState) {
        // hide all
        if(classMenu) classMenu.style.display = 'none';
        if(mainMenu) mainMenu.style.display = 'none';
        if(pauseMenu) pauseMenu.style.display = 'none';
        if(controlsMenu) controlsMenu.style.display = 'none';
        if(upgradeMenu) upgradeMenu.style.display = 'none';
        if(creditsMenu) creditsMenu.style.display = 'none';

        if (newState === "controls" || newState === "credits") {
            lastGameState = gameState;
        }

        gameState = newState;

        if (gameState !== "running") {
            if (!walkSound.paused) {
                walkSound.pause();
            }
        }

        if (gameState === "classMenu" && classMenu) {
            classMenu.style.display = 'flex';
        } else if (gameState === "mainMenu" && mainMenu) {
            mainMenu.style.display = 'flex';
        } else if (gameState === "paused" && pauseMenu) {
            pauseMenu.style.display = 'flex';
        } else if (gameState === "controls" && controlsMenu) {
            controlsMenu.style.display = 'flex';
        } else if (gameState === "credits" && creditsMenu) {
            creditsMenu.style.display = 'flex';
        } else if (gameState === "upgrade") {
            showUpgradeMenu(); 
        }
    }

    function startGame() {
        // ALTERADO: Em vez de iniciar o jogo, vai para a seleção de classe.
        setGameState("classMenu"); 
    }

    function createMonsterForTier(tier){
        const isBoss = tier === 5;
        let baseSize = 48; 
        let sizeFactor;
        switch(tier) {
            case 1: sizeFactor = 1.0; break;
            case 2: sizeFactor = 1.2; break;
            case 3: sizeFactor = 1.4; break;
            case 4: sizeFactor = 1.5; break;
            case 5: sizeFactor = 4.5; break;
            default: sizeFactor = 1.0;
        }
        const monsterWidth = Math.floor(baseSize * sizeFactor);
        const monsterHeight = Math.floor(baseSize * sizeFactor);
        const baseHealth = 80 + tier * 50; 
        const bossBonus = isBoss ? 2000 : 0; 
        let x, y; let dist;
        do {
            x = 40 + Math.random()*(canvas.width-100);
            y = 80 + Math.random()*(canvas.height-150);
            const dx = (player.x + player.w/2) - (x + monsterWidth/2);
            const dy = (player.y + player.h/2) - (y + monsterHeight/2);
            dist = Math.hypot(dx, dy);
        } while (dist < SAFE_SPAWN_DISTANCE);
        const m = {
            x: x,
            y: y,
            w: monsterWidth,	
            h: monsterHeight,	
            tier,
            maxHp: baseHealth + bossBonus,
            hp: baseHealth + bossBonus,
            speed: isBoss ? 0.4 : MONSTER_BASE_SPEED + tier*0.06,	
            lastHitAt: 0,
            facing: "left", 
            sprite: loadedMonsterSprites.left[tier] || loadedMonsterSprites.left[1],
            lastFire: Date.now()
        };
        return m;
    }

    function spawnWave(){
        if(isVictory) return;
        monsters=[]; 
        let count = calculateMaxMonsters();
        let baseTier;
        if(player.level>=40) baseTier=5;
        else if(player.level>=30) baseTier=4;
        else if(player.level>=20) baseTier=3;
        else if(player.level>=10) baseTier=2;
        else baseTier=1;
        for(let i=0;i<count;i++){
            let varTier = baseTier;
            if(baseTier<5 && Math.random()<0.12) varTier = Math.max(1, baseTier-1);
            monsters.push(createMonsterForTier(varTier));
        }
    }

    function showUpgradeMenu(){
        if(!upgradeMenu) return; 
        upgradeMenu.innerHTML="";
        const title = document.createElement("h2");
        title.textContent = "⬆️ NÍVEL CONCLUÍDO! Escolha um upgrade:";
        title.style.color = "#4cd137";
        upgradeMenu.appendChild(title);
        const upgrades = [
            {text:"Aumentar ATK (+5)", type:"atk"},
            {text:"Aumentar HP (+80)", type:"hp"},
            {text:"Aumentar DEF (+3)", type:"def"},
            {text:"Aumentar VEL (+0.30)", type:"spd"},
            {text:"Aumentar EXP (+30%)", type:"exp"}
        ];
        for(let u of upgrades){
            const btn = document.createElement("button");
            btn.textContent = u.text;
            btn.onclick = ()=> applyUpgrade(u.type);
            upgradeMenu.appendChild(btn);
        }
        upgradeMenu.style.display="flex"; 
    }

    function applyUpgrade(type){
        if(gameState !== "upgrade") return; 
        if(type==="atk") player.atk+=5;
        else if(type==="hp"){ player.maxHp+=80; player.hp=player.maxHp; }
        else if(type==="def") player.def+=3;
        else if(type==="spd") player.speed=Math.min(6,player.speed+0.30);
        else if(type==="exp") player.xpMultiplier=+(player.xpMultiplier*1.30).toFixed(2);
        player.xpToNext = Math.max(10,Math.floor(player.xpToNext*1.25)); 
        setGameState("running");
        spawnWave();
        updateUI();
    }

    function giveXP(raw){
        if(player.level>=40) return;
        const gained = Math.max(1, Math.floor(raw*player.xpMultiplier));
        player.xp += gained;
        const oldTier = getPlayerTier(); // NOVO: Checa o tier antes
        while(player.xp >= player.xpToNext && player.level<40){
            player.xp -= player.xpToNext;
            player.level++;
            levelUpSound.currentTime = 0;
            levelUpSound.play().catch(e => {});
            
            // NOVO: Verifica se o tier mudou (e atualiza os sprites se for o caso)
            if (getPlayerTier() !== oldTier) {
                updatePlayerSprite();
                updateWeaponSprite(); 
            }
            
            setGameState("upgrade"); 
            break;
        }
        // Se a atualização aconteceu dentro do loop, updatePlayerSprite já foi chamado.
        // Se a atualização não aconteceu (por ex., level 40), o UI ainda precisa ser atualizado.
        updateUI(); 
        
        // Se a atualização não aconteceu dentro do loop, mas o nível mudou (Tier 4 -> 5)
        // O check acima (if (getPlayerTier() !== oldTier)) é suficiente.
    }

    function updateWalkAnimation(delta){
        if(gameState !== "running" || !player.isMoving || player.isDashing || player.isAttacking) {
            player.currentFrame = 0;
            return;
        }
        player.frameTimer += delta * (1000/60);
        if(player.frameTimer >= player.frameDuration){
            player.frameTimer = 0;
            player.currentFrame = (player.currentFrame === 0) ? 1 : 0;
            if(player.currentWalkSprites && player.currentFrame >= player.currentWalkSprites.length){
                 player.currentFrame = 0;
            }
        }
    }

    function playerDash(){
        const now = Date.now();
        if(gameState !== "running" || player.isDashing || now-player.lastDash<player.dashCooldown) return;
        player.isDashing = true;
        player.lastDash = now;
        walkSound.pause(); 
        setTimeout(()=>player.isDashing=false, player.dashDuration);
    }

    function applyKnockback(dirX, dirY) {
        player.isKnockedBack = true;
        player.knockbackDirX = dirX;
        player.knockbackDirY = dirY;
        player.knockbackTimer = PLAYER_KNOCKBACK_DURATION; 
        walkSound.pause();
    }

    function updateKnockback(delta) {
        if (!player.isKnockedBack) return;
        player.knockbackTimer -= delta * (1000 / 60);
        if (player.knockbackTimer <= 0) {
            player.isKnockedBack = false;
            return;
        }
        const knockbackDelta = delta * (player.knockbackTimer / PLAYER_KNOCKBACK_DURATION) * 0.5;
        player.x += player.knockbackDirX * PLAYER_KNOCKBACK_STRENGTH * knockbackDelta;
        player.y += player.knockbackDirY * PLAYER_KNOCKBACK_STRENGTH * knockbackDelta;
        player.x = clamp(player.x, 0, canvas.width - player.w);
        player.y = clamp(player.y, 0, canvas.height - player.h);
    }

    const ITEM_DROPS = {
        CORACAO_VERMELHO: { imagem: coracaoImg, cura: 50, dropRate: 0.10, nivelMinimo: 1, ttl: 15000 },
        CORACAO_ROXO: { imagem: coracaoRoxoImg, cura: 150, dropRate: 0.05, nivelMinimo: 20, ttl: 15000 }
    };

    function tryDropItem(monster) {
        const roxo = ITEM_DROPS.CORACAO_ROXO;
        if (player.level >= roxo.nivelMinimo) {
            if (Math.random() < roxo.dropRate) { 
                hearts.push({
                    x: monster.x + monster.w/2 - 16, 
                    y: monster.y + monster.h/2 - 16,
                    w: 32,
                    h: 32,
                    ttl: roxo.ttl,
                    heal: roxo.cura,
                    sprite: roxo.imagem
                });
                return;
            }
        }
        const vermelho = ITEM_DROPS.CORACAO_VERMELHO;
        if (Math.random() < vermelho.dropRate) { 
            hearts.push({
                x: monster.x + monster.w/2 - 16,
                y: monster.y + monster.h/2 - 16,
                w: 32,
                h: 32,
                ttl: vermelho.ttl,
                heal: vermelho.cura,
                sprite: vermelho.imagem
            });
        }
    }

    function movePlayer(delta){
        if(gameState !== "running") return;
        if (player.isKnockedBack) {
            return; 
        }
        let dir_x=0, dir_y=0;
        const currentSpeed = player.isDashing ? player.dashSpeed : player.speed;
        if(keys["w"]||keys["arrowup"]) dir_y = -1;
        if(keys["s"]||keys["arrowdown"]) dir_y = 1;
        if(keys["a"]||keys["arrowleft"]) dir_x = -1;
        if(keys["d"]||keys["arrowright"]) dir_x = 1;
        const moved = dir_x!==0 || dir_y!==0;
        player.isMoving = moved;
        if(moved){
            const len = Math.hypot(dir_x,dir_y) || 1;
            const norm_x = dir_x/len;
            const norm_y = dir_y/len;
            player.x += norm_x * currentSpeed * delta;
            player.y += norm_y * currentSpeed * delta;

            // INÍCIO DA CORREÇÃO: Lógica de Direção
            if(dir_x > 0){
                player.facing = "right";
            } else if (dir_x < 0){
                player.facing = "left";
            } else if (dir_y < 0) { 
                 player.facing = "up"; // Fica de costas (W)
            }
            // NOVO: Se estiver movendo para baixo (S)
            else if (dir_y > 0) { 
                // Se o boneco está de costas (up), force ele a olhar para frente (left - sprite padrão).
                if (player.facing === "up") {
                    player.facing = "left"; 
                }
            }
            // FIM DA CORREÇÃO

            updatePlayerSprite();
        } 
        if (player.isMoving && gameState === "running" && !player.isDashing) {
            if (walkSound.paused) {
                walkSound.play().catch(e => {});
            }
        } else {
            if (!walkSound.paused) {
                walkSound.pause();
            }
            player.currentFrame = 0;
        }
        if(player.isDashing && moved){
            for (let i = 0; i < 3; i++){
                const cx = player.x + player.w / 2;
                const cy = player.y + player.h / 2;
                dustParticles.push({
                    x: cx + (Math.random() - 0.5) * 5, 
                    y: cy + (Math.random() - 0.5) * 5, 
                    vx: -dir_x * (0.5 + Math.random() * 0.5) * (dir_x !== 0 ? 1 : 0.5), 
                    vy: -dir_y * (0.5 + Math.random() - 0.5) * (dir_y !== 0 ? 1 : 0.5), 
                    size: 8 + Math.random() * 6, 
                    opacity: 1.0, 
                    color: "rgba(200, 200, 200, 1)" 
                });
            }
        }
        player.x=clamp(player.x,0,canvas.width-player.w);
        player.y=clamp(player.y,0,canvas.height-player.h);
    }

    function checkMonsterCollision(monster){
        if(rectOverlap(player, monster)){
            const now = Date.now();
            const tier = monster.tier || 1;
            // CORREÇÃO: Mudar 'const' para 'let' para permitir reatribuição.
            let cfg = { dmgPercent: 0.17, cd: 2000 };
            if(MONSTER_SCALING && MONSTER_SCALING[tier]) cfg = MONSTER_SCALING[tier];
            const dx = (player.x + player.w/2) - (monster.x + monster.w/2);
            const dy = (player.y + player.h/2) - (monster.y + monster.h/2);
            const dist = Math.hypot(dx, dy) || 1;
            const overlap = (player.w/2 + monster.w/2 - dist) + 2;
            if (overlap > 0) {
                const angle = Math.atan2(dy, dx);
                monster.x -= Math.cos(angle) * overlap * MONSTER_SEPARATION_STRENGTH; 
                monster.y -= Math.sin(angle) * overlap * MONSTER_SEPARATION_STRENGTH; 
            }
            if(now-monster.lastHitAt > cfg.cd && now-player.lastHitTime > PLAYER_INVINCIBILITY_DURATION){ 
                monster.lastHitAt=now;
                player.lastHitTime=now;
                let rawDmg = player.maxHp * cfg.dmgPercent;
                let finalDmg = Math.max(1, Math.floor(rawDmg - player.def * 2));
                player.hp -= finalDmg;
                const normX = dx / dist;
                const normY = dy / dist;
                applyKnockback(-normX, -normY);
                playPlayerHitSound();
                if(player.hp<=0){
                    isGameOver = true;
                    setGameState("gameOver");
                }
            }
        }
    }

    function monstersAIandDamage(delta){
        if(gameState !== "running") return;
        const now = Date.now();
        for(const m of monsters){
            const dx=player.x+player.w/2 - (m.x+m.w/2);
            const dy=player.y+player.h/2 - (m.y+m.h/2);
            const dist=Math.hypot(dx,dy);
            if(dist>20){
                const angle = Math.atan2(dy,dx);
                let movementSpeed = m.speed;
                if (player.isKnockedBack) {
                    movementSpeed *= 0.4; 
                }
                m.x += Math.cos(angle)*movementSpeed*delta;
                m.y += Math.sin(angle)*movementSpeed*delta;
                if (Math.cos(angle) > 0) {
                    m.facing = "right";
                    m.sprite = loadedMonsterSprites.right[m.tier] || loadedMonsterSprites.right[1];
                } else {
                    m.facing = "left";
                    m.sprite = loadedMonsterSprites.left[m.tier] || loadedMonsterSprites.left[1];
                }
            }
            checkMonsterCollision(m); 
            if(m.tier === 5 && now-m.lastFire>2000){
                m.lastFire = now;
                const angle = Math.atan2((player.y+player.h/2) - (m.y+m.h/2), (player.x+player.w/2) - (m.x+m.w/2));
                projectiles.push({
                    x: m.x + m.w / 2 - 16, 
                    y: m.y + m.h / 2 - 16,
                    w: 32, h: 32,
                    vx: Math.cos(angle) * FIREBALL_SPEED,
                    vy: Math.sin(angle) * FIREBALL_SPEED,
                    damage: FIREBALL_DMG_PERCENT,
                    sprite: fireballImg,
                    angle: angle
                });
                playFireballSound();
            }
        }
        for(let i=0;i<monsters.length;i++){
            for(let j=i+1;j<monsters.length;j++){
                const a=monsters[i],b=monsters[j];
                const dx=(a.x+a.w/2)-(b.x+b.w/2);
                const dy=(a.y+a.h/2)-(b.y+b.h/2);
                const d=Math.hypot(dx,dy)||1;
                const minDist=48;
                if(d<minDist){
                    const overlap=(minDist-d)/2;
                    const nx=dx/d, ny=dy/d;
                    a.x+=nx*overlap;
                    a.y+=ny*overlap;
                    b.x-=nx*overlap;
                    b.y-=ny*overlap;
                }
            }
        }
    }

    function handleHearts(delta){
        if(gameState !== "running") return;
        for(let i=hearts.length-1; i>=0; i--){
            const h = hearts[i];
            h.ttl -= delta*16.6667;
            if(rectOverlap(player,h)){
                player.hp = Math.min(player.maxHp, player.hp + h.heal);
                hearts.splice(i,1); 
                updateUI();
                continue;
            }
            if(h.ttl <= 0) hearts.splice(i,1);
        }
    }

    function updateProjectiles(delta){
        if(gameState !== "running") return;
        const now = Date.now();
        for(let i = projectiles.length - 1; i >= 0; i--){
            const p = projectiles[i];
            p.x += p.vx * delta;
            p.y += p.vy * delta;
            if(p.x < -100 || p.x > canvas.width+100 || p.y < -100 || p.y > canvas.height+100){
                projectiles.splice(i, 1);
                continue;
            }
            if(p.friendly && rectOverlap(player, p) && now-player.lastHitTime > PLAYER_INVINCIBILITY_DURATION){
                // friendly projectiles shouldn't hurt player, skip
            }
            if(!p.friendly && rectOverlap(player, p) && now-player.lastHitTime > PLAYER_INVINCIBILITY_DURATION){
                player.lastHitTime = now;
                let rawDmg = player.maxHp * p.damage;
                let finalDmg = Math.max(1, Math.floor(rawDmg - player.def * 2));
                player.hp -= finalDmg;
                const dx = p.x + p.w / 2 - (player.x + player.w / 2);
                const dy = p.y + p.h / 2 - (player.y + player.h / 2);
                const dist = Math.hypot(dx, dy) || 1;
                const normX = dx / dist;
                const normY = dy / dist;
                applyKnockback(-normX, -normY);
                playPlayerHitSound();
                for (let j = 0; j < 5; j++){
                    const cx = player.x + player.w / 2;
                    const cy = player.y + player.h / 2;
                    bloodParticles.push({
                        x: cx, y: cy,
                        vx: (Math.random() - 0.5) * 2,
                        vy: (Math.random() - 1.5) * 2,
                        gravity: 0.1,
                        size: 4 + Math.random() * 4,
                        opacity: 1.0,
                        color: "red"
                    });
                }
                projectiles.splice(i, 1);
                updateUI();
                if(player.hp<=0){
                    isGameOver = true;
                    setGameState("gameOver");
                }
            }
        }
    }

    function updateTrail(delta){
        for(let i=swordTrail.length-1;i>=0;i--){
            const t=swordTrail[i];
            t.opacity -= 0.1 * delta;
            if(t.opacity<=0) swordTrail.splice(i,1);
        }
    }

    function updateBlood(delta){
        for(let i=bloodParticles.length-1;i>=0;i--){
            const p=bloodParticles[i];
            p.vy += p.gravity * delta;
            p.x += p.vx * delta;
            p.y += p.vy * delta;
            p.opacity -= 0.04 * delta;
            if(p.opacity <= 0){
                bloodParticles.splice(i, 1);
            }
        }
    }

    function updateDust(delta){
        for(let i=dustParticles.length-1;i>=0;i--){
            const p=dustParticles[i];
            p.x += p.vx * delta;
            p.y += p.vy * delta;
            p.opacity -= 0.08 * delta;
            p.size *= 0.98;
            if(p.opacity <= 0 || p.size < 1){
                dustParticles.splice(i, 1);
            }
        }
    }

    function playImpactSound() {
        if (impactSoundPool.length > 0) {
            const audio = impactSoundPool[currentImpactIndex];
            audio.currentTime = 0;
            audio.play().catch(e => {});
            currentImpactIndex = (currentImpactIndex + 1) % IMPACT_POOL_SIZE;
        }
    }

    function playFireballSound() {
        if (fireballSoundPool.length > 0) {
            const audio = fireballSoundPool[currentFireballIndex];
            audio.currentTime = 0;
            audio.play().catch(e => {});
            currentFireballIndex = (currentFireballIndex + 1) % FIREBALL_POOL_SIZE;
        }
    }

    function playPlayerHitSound() {
        if (playerHitSoundPool.length > 0) {
            const audio = playerHitSoundPool[currentHitIndex];
            audio.currentTime = 0;
            audio.play().catch(e => {});
            currentHitIndex = (currentHitIndex + 1) % PLAYER_HIT_POOL_SIZE;
        }
    }

    // Helper: find nearest monster to player
    function findNearestMonster(){
        if(monsters.length === 0) return null;
        let best = null; let bestD = Infinity;
        const px = player.x + player.w/2, py = player.y + player.h/2;
        for(const m of monsters){
            const d = Math.hypot((m.x+m.w/2)-px, (m.y+m.h/2)-py);
            if(d < bestD){ bestD = d; best = m; }
        }
        return best;
    }

    function playerAttack(){
        if(gameState !== "running" || isGameOver || isVictory) return;
        const now = Date.now();
        if(now - player.lastAttackAt < (selectedClass === "mage" ? MAGE_ATTACK_COOLDOWN : PLAYER_ATTACK_COOLDOWN)) return;
        player.lastAttackAt = now;

        if (selectedClass === "warrior") {
            if (swordSoundPool.length > 0) {
                const audio = swordSoundPool[currentSoundIndex];
                audio.currentTime = 0;
                audio.play().catch(e => {});
                currentSoundIndex = (currentSoundIndex + 1) % SWORD_POOL_SIZE;
            }
            player.isAttacking = true;
            player.attackTimer = 0;
            player.attackAngle = 0;
            setTimeout(() => { player.isAttacking = false; }, player.attackDuration);

            for(let i=monsters.length-1;i>=0;i--){
                const m=monsters[i];
                const dx=(player.x+player.w/2)-(m.x+m.w/2);
                const dy=(player.y+player.h/2)-(m.y+m.h/2);
                const monsterRadius = m.w / 2;
                if(Math.hypot(dx,dy) <= PLAYER_ATTACK_RANGE + monsterRadius){
                    const dmg=Math.max(2,player.atk-Math.floor((m.tier||1)*0.3));
                    m.hp-=dmg;
                    playImpactSound();
                    if (m.hp > 0) {
                        for (let j = 0; j < 5; j++){
                            const cx = m.x + m.w / 2;
                            const cy = m.y + m.h / 2;
                            bloodParticles.push({
                                x: cx, y: cy,
                                vx: (Math.random() - 0.5) * 2,
                                vy: (Math.random() - 1.5) * 2,
                                gravity: 0.1,
                                size: 4 + Math.random() * 4,
                                opacity: 1.0,
                                color: "red"
                            });
                        }
                    } else {
                        giveXP(m.tier*20);
                        tryDropItem(m);
                        if(m.tier===5){
                            isVictory=true;
                            setGameState("gameOver");
                        }
                        monsters.splice(i,1);
                        if(monsters.length === 0 && !isVictory){
                            spawnWave();
                        }
                    }
                }
            }
        } else if (selectedClass === "mage") {
            // Mage attack: shoot homing-ish projectile to nearest monster (auto-target)
            // Alterado: Agora mira no monstro mais próximo em qualquer distância
            const nearest = findNearestMonster();
            let target = nearest;
            
            let angle;
            let startX = player.x + player.w/2 - 8;
            let startY = player.y + player.h/2 - 8;
            
            if(target){
                angle = Math.atan2((target.y + target.h/2) - (startY), (target.x + target.w/2) - (startX));
            } else {
                // no target, shoot in facing direction (fallback)
                if(player.facing === "right") angle = 0;
                else if(player.facing === "left") angle = Math.PI;
                else if(player.facing === "up") angle = -Math.PI/2;
                else angle = Math.PI/2;
            }

            // small mage projectile
            const size = 18; // smaller
            projectiles.push({
                x: startX,
                y: startY,
                w: size, h: size,
                vx: Math.cos(angle) * MAGE_PROJECTILE_SPEED,
                vy: Math.sin(angle) * MAGE_PROJECTILE_SPEED,
                speed: MAGE_PROJECTILE_SPEED,
                damage: 0, // Dano não é mais base de %HP, será calculado com ATK + OFFSET
                sprite: mageFireImg,
                angle: angle,
                friendly: true, // friendly to player
                homingTargetId: target ? (target._id || null) : null,
                // REMOVIDO: life: 4000 // ms - Projétil de Maga agora não tem limite de tempo
            });
            playFireballSound();
        }
    }

    // Give unique ids to monsters to allow homing references
    // REMOVIDO: A declaração let _monsterIdCounter = 1; foi movida para cima, perto de outras variáveis de estado.

    function updateProjectilesHoming(delta){
        const now = Date.now();
        for(let i=projectiles.length-1;i>=0;i--){
            const p = projectiles[i];
            if(p.homingTargetId){
                // find target by id
                const target = monsters.find(m => m._id === p.homingTargetId);
                if(target){
                    const tx = target.x + target.w/2;
                    const ty = target.y + target.h/2;
                    const angle = Math.atan2(ty - (p.y + p.h/2), tx - (p.x + p.w/2));
                    // gradually adjust velocity (simple steering)
                    const steer = 0.25; // Aumentado para rastreamento mais agressivo
                    const targetVx = Math.cos(angle) * p.speed;
                    const targetVy = Math.sin(angle) * p.speed;
                    p.vx += (targetVx - p.vx) * steer;
                    p.vy += (targetVy - p.vy) * steer;
                    p.angle = Math.atan2(p.vy, p.vx);
                }
            }
            // decrease life if present
            if(p.life !== undefined){
                p.life -= delta * 16.6667;
                if(p.life <= 0){
                    projectiles.splice(i,1);
                    continue;
                }
            }
        }
    }

    function updateProjectilesAll(delta){
        // combine simple movement + collisions for all projectiles
        if(gameState !== "running") return;
        const now = Date.now();
        for(let i = projectiles.length - 1; i >= 0; i--){
            const p = projectiles[i];
            // bounds check only (movement handled in updateProjectiles)
            if(p.x < -200 || p.x > canvas.width+200 || p.y < -200 || p.y > canvas.height+200){
                projectiles.splice(i, 1);
                continue;
            }
            // collision with monsters (friendly projectiles)
            if(p.sprite === mageFireImg || p.friendly) {
                for(let j=monsters.length-1;j>=0;j--){
                    const m = monsters[j];
                    if(rectOverlap(p, m)){
                        // --- ALTERAÇÃO CRUCIAL AQUI (LINHA ~737) ---
                        // Dano agora é ATK + um valor base, seguindo a lógica aditiva.
                        const raw = player.atk + MAGE_BASE_DAMAGE_OFFSET; 
                        // ---------------------------------------------
                        
                        const dmg = Math.max(1, Math.floor(raw - Math.floor((m.tier||1)*0.2)));
                        m.hp -= dmg;
                        // spawn blood
                        for (let k = 0; k < 5; k++){
                            bloodParticles.push({
                                x: m.x + m.w/2, y: m.y + m.h/2,
                                vx: (Math.random() - 0.5) * 2,
                                vy: (Math.random() - 1.5) * 2,
                                gravity: 0.1,
                                size: 4 + Math.random() * 4,
                                opacity: 1.0,
                                color: "red"
                            });
                        }
                        // remove projectile
                        projectiles.splice(i,1);
                        if(m.hp <= 0){
                            giveXP(m.tier*20);
                            tryDropItem(m);
                            if(m.tier===5){
                                isVictory=true;
                                setGameState("gameOver");
                            }
                            monsters.splice(j,1);
                            if(monsters.length === 0 && !isVictory) spawnWave();
                        }
                        break;
                    }
                }
            }
            // projectiles that damage player handled elsewhere (monsters' fire)
        }
    }

    function updateTrail(delta){
        for(let i=swordTrail.length-1;i>=0;i--){
            const t=swordTrail[i];
            t.opacity -= 0.1 * delta;
            if(t.opacity<=0) swordTrail.splice(i,1);
        }
    }

    function drawMap(){
        const img = gameState==="running" ? mapImg : mapDarkImg;
        if(img.complete) ctx.drawImage(img,0,0,canvas.width,canvas.height);
        else ctx.fillRect(0,0,canvas.width,canvas.height);
    }

    function drawHearts(){
        for(const h of hearts){
            const heartImg = h.sprite;
            if(heartImg.complete) ctx.drawImage(heartImg,h.x,h.y,h.w,h.h);
            const opacity = Math.min(1, h.ttl/5000); 
            ctx.globalAlpha = opacity;
            ctx.fillStyle = "white";
            ctx.font = "12px Arial";
            ctx.textAlign = "center";
            ctx.fillText(Math.ceil(h.ttl/1000) + "s", h.x + h.w / 2, h.y + h.h + 10);
            ctx.globalAlpha = 1.0;
        }
    }

    function drawMonsters(){
        for(const m of monsters){
            const tier = m.tier || 1;
            const sizeW = m.w;
            const sizeH = m.h;
            ctx.fillStyle = "rgba(0,0,0,0.3)";
            ctx.beginPath();
            ctx.ellipse(m.x + sizeW/2, m.y + sizeH, sizeW*0.4, sizeH*0.1, 0, 0, Math.PI*2);
            ctx.fill();
            if(m.sprite && m.sprite.complete){
                ctx.drawImage(m.sprite, m.x, m.y, sizeW, sizeH);
            } else {
                ctx.fillStyle="red";
                ctx.fillRect(m.x,m.y,sizeW,sizeH);
            }
            const hpBarW = sizeW * 0.8;
            const hpBarH = 5;
            const hpBarX = m.x + (sizeW-hpBarW)/2;
            const hpBarY = m.y - 10;
            const hpRatio = m.hp / m.maxHp;
            ctx.fillStyle="black";
            ctx.fillRect(hpBarX-1, hpBarY-1, hpBarW+2, hpBarH+2);
            ctx.fillStyle=(hpRatio>0.5)?"green":(hpRatio>0.2)?"yellow":"red";
            ctx.fillRect(hpBarX, hpBarY, hpBarW*hpRatio, hpBarH);
        }
    }

    function drawProjectiles(){
        for(const p of projectiles){
            ctx.save();
            ctx.translate(p.x + p.w / 2, p.y + p.h / 2);
            ctx.rotate(p.angle || 0);
            if(p.sprite && p.sprite.complete) ctx.drawImage(p.sprite, -p.w/2, -p.h/2, p.w, p.h);
            else {
                ctx.fillStyle = "orange";
                ctx.fillRect(-p.w/2, -p.h/2, p.w, p.h);
            }
            ctx.restore();
        }
    }

    /** NOVO: Desenha um círculo de alcance em torno do jogador. **/
    function drawPlayerRangeCircle() {
        if(gameState !== "running" || selectedClass !== "warrior") return;
        const centerX = player.x + player.w / 2;
        const centerY = player.y + player.h / 2;
        const radius = PLAYER_ATTACK_RANGE;

        ctx.save();
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);

        // Guerreiro: Alcance de ataque (sólido/mais visível)
        ctx.strokeStyle = "rgba(255, 100, 0, 0.4)"; // Laranja semi-transparente
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.restore();
    }
    /** FIM DO NOVO **/


    function drawPlayer(){
        const isMenuOpen = gameState!=="running";
        const now = Date.now();
        let isInvincible = now - player.lastHitTime < PLAYER_INVINCIBILITY_DURATION;
        if (isInvincible) {
            if (Math.floor(now / 100) % 2 === 0) {
                ctx.globalAlpha = 0.5;
            }
        }

        // Desenha o círculo de alcance ANTES do sprite do jogador para não cobri-lo
        if(!isMenuOpen) {
            drawPlayerRangeCircle(); 
        }

        if (!isMenuOpen) {
            ctx.fillStyle = "rgba(0,0,0,0.3)";
            ctx.beginPath();
            ctx.ellipse(player.x + player.w/2, player.y + player.h, player.w*0.4, player.h*0.1, 0, 0, Math.PI*2);
            ctx.fill();
        }
        let spriteToDraw;
        if(player.isMoving && !player.isDashing && !player.isAttacking && player.currentWalkSprites && player.currentWalkSprites.length > 1){
            spriteToDraw = player.currentWalkSprites[player.currentFrame]; 
        } else {
            spriteToDraw = player.standSprite; 
        }
        if(spriteToDraw && spriteToDraw.complete){
            ctx.drawImage(spriteToDraw, player.x, player.y, player.w, player.h); 
        } else {
            ctx.fillStyle="blue";
            ctx.fillRect(player.x,player.y,player.w,player.h);
        }
        ctx.globalAlpha = 1.0; 
        const hpBarW = player.w * 1.5;
        const hpBarH = 8;
        const hpBarX = player.x + (player.w-hpBarW)/2;
        const hpBarY = player.y - 15;
        const hpRatio = player.hp / player.maxHp;
        ctx.fillStyle="black";
        ctx.fillRect(hpBarX-1, hpBarY-1, hpBarW+2, hpBarH+2);
        ctx.fillStyle=(hpRatio>0.5)?"green":(hpRatio>0.2)?"yellow":"red";
        ctx.fillRect(hpBarX, hpBarY, hpBarW*hpRatio, hpBarH);

        const trailWeaponImg = loadedWeaponImgs[getPlayerTier()]; 
        for(const t of swordTrail){
            if (trailWeaponImg && trailWeaponImg.complete) {
                const angleInRadians = t.angle;
                const playerCenterX = t.playerX + player.w / 2;
                const playerCenterY = t.playerY + player.h / 2;
                const attack_x_center = playerCenterX + t.radius * Math.cos(angleInRadians);
                const attack_y_center = playerCenterY + t.radius * Math.sin(angleInRadians);
                ctx.save();
                ctx.globalAlpha = t.opacity;
                ctx.translate(attack_x_center, attack_y_center);
                ctx.rotate(angleInRadians + Math.PI * 0.75); 
                ctx.drawImage(trailWeaponImg, -WEAPON_W / 2, -WEAPON_H / 2, WEAPON_W, WEAPON_H);
                ctx.restore();
            }
        }
        if (!isMenuOpen && player.isAttacking && weaponImg.complete && selectedClass === "warrior") {
            player.attackTimer += 16.6667;
            const angleInRadians = player.attackAngle * (Math.PI / 180);
            const playerCenterX = player.x + player.w / 2;
            const playerCenterY = player.y + player.h / 2;
            const attack_x_center = playerCenterX + player.attackRadius * Math.cos(angleInRadians);
            const attack_y_center = playerCenterY + player.attackRadius * Math.sin(angleInRadians);
            ctx.save();
            ctx.translate(attack_x_center, attack_y_center);
            ctx.rotate(angleInRadians + Math.PI * 0.75); 
            ctx.drawImage(weaponImg, -WEAPON_W / 2, -WEAPON_H / 2, WEAPON_W, WEAPON_H);
            ctx.restore();
            trailCounter++;
            if(trailCounter >= 4){ 
                trailCounter = 0;
                swordTrail.push({ playerX: player.x, playerY: player.y, angle: angleInRadians, radius: player.attackRadius, opacity: 1.0 });
            }
            if (player.attackTimer >= player.attackDuration) {
                player.isAttacking = false;
            }
        }
    }

    function drawParticles(particles, color) {
        for(const p of particles){
            ctx.fillStyle = color === "blood" ? `rgba(255, 0, 0, ${p.opacity})` : p.color.replace('1)', p.opacity + ')');
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size / 2, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    function draw(){
        ctx.clearRect(0,0,canvas.width,canvas.height);
        drawMap();
        drawHearts();
        drawMonsters();
        drawParticles(dustParticles, "dust"); 
        drawPlayer();
        drawProjectiles();
        drawParticles(bloodParticles, "blood"); 
        drawHUD();
        if(gameState === "paused"){
            ctx.fillStyle="rgba(0,0,0,0.6)";
            ctx.fillRect(0,0,canvas.width,canvas.height);
            ctx.font="30px Arial"; ctx.fillStyle="white";
            ctx.textAlign="center";
            ctx.fillText("JOGO PAUSADO",canvas.width/2,canvas.height/2);
        } else if(isGameOver){
            ctx.fillStyle="rgba(0,0,0,0.6)";
            ctx.fillRect(0,0,canvas.width,canvas.height);
            if(gameOverImg.complete){
                const iw=Math.min(canvas.width*0.8,gameOverImg.naturalWidth);
                const ih=(gameOverImg.naturalHeight/gameOverImg.naturalWidth)*iw;
                ctx.drawImage(gameOverImg,(canvas.width-iw)/2,(canvas.height-ih)/2-40,iw,ih);
            }
            ctx.font="18px Arial"; ctx.fillStyle="white";
            ctx.textAlign="center";
            ctx.fillText("Pressione R para ir para o Menu Principal",canvas.width/2,canvas.height/2+80);
        } else if(isVictory){
            ctx.fillStyle="rgba(0,0,0,0.6)";
            ctx.fillRect(0,0,canvas.width,canvas.height);
            if(winImg.complete){
                const iw=Math.min(canvas.width*0.8,winImg.naturalWidth);
                const ih=(winImg.naturalHeight/winImg.naturalWidth)*iw;
                ctx.drawImage(winImg,(canvas.width-iw)/2,(canvas.height-ih)/2-40,iw,ih);
            }
            ctx.font="18px Arial"; ctx.fillStyle="white";
            ctx.textAlign="center";
            ctx.fillText("Pressione R para ir para o Menu Principal",canvas.width/2,canvas.height/2+80);
        }
    }

    function mainLoop(timestamp){
        const delta=(timestamp-lastTimestamp)/16.6667;
        lastTimestamp=timestamp;
        if(gameState === "running"){
            updateKnockback(delta);
            updateWalkAnimation(delta);
            updateAttackAnimation(delta);	
            movePlayer(delta);
            monstersAIandDamage(delta);
            updateProjectiles(delta);
            updateProjectilesHoming(delta);
            updateProjectilesAll(delta);
            handleHearts(delta);
            updateUI();
        }
        updateTrail(delta);	
        updateBlood(delta); 
        updateDust(delta); 
        draw();
        animationFrameId = requestAnimationFrame(mainLoop);
    }

    function updateAttackAnimation(delta) {
        if (!player.isAttacking) return;
        player.attackTimer += delta * (1000 / 60); 
        const rotationPerMs = 360 / player.attackDuration;
        player.attackAngle = (player.attackTimer * rotationPerMs) % 360;
        if (player.attackTimer >= player.attackDuration) {
            player.isAttacking = false;
        }
    }

    function drawHUD(){
        ctx.fillStyle="white";
        ctx.font="15px Arial";
        ctx.textAlign="left";
        ctx.fillText(`HP: ${Math.max(0,player.hp)} / ${player.maxHp}`,12,22);
        ctx.fillText(`ATK: ${player.atk}`,12,44);
        ctx.fillText(`DEF: ${player.def}`,12,66);
        ctx.fillText(`VEL: ${player.speed.toFixed(2)}`,12,88);
        ctx.fillText(`Lv: ${player.level} (Tier: ${getPlayerTier()})`,12,110); // NOVO: Adiciona o Tier no HUD
        ctx.fillText(`XP Mult: ${player.xpMultiplier.toFixed(2)}x`,12,132);
        ctx.fillText(`Classe: ${CLASSES[selectedClass].name}`,12,154);
    }

    function updateUI(){
        if(xpBarElem){
            const ratio=player.xpToNext>0?player.xp/player.xpToNext:1;
            xpBarElem.style.width=Math.floor(clamp(ratio,0,1)*100)+"%";
        }
    }

    function restartGame(){
        player.x=380; player.y=280;
        player.hp = player.maxHp; 
        player.level=1;
        player.xp=0;
        player.xpToNext=80;
        player.xpMultiplier=1.0;
        player.facing="left";
        player.isAttacking=false;
        player.attackTimer=0;
        player.isDashing=false;
        player.lastDash=0;
        player.isMoving=false;
        player.lastHitTime = 0; 
        player.isKnockedBack = false;
        player.knockbackTimer = 0;
        player.currentFrame = 0; 
        player.frameTimer = 0; 
        projectiles = [];
        swordTrail = [];
        bloodParticles = [];
        dustParticles = [];
        monsters=[];
        hearts=[];
        isGameOver=false;
        isVictory=false;
        // Atualiza os sprites para o tier 1 (Couro/Maga padrão)
        updatePlayerSprite(); 
        updateWeaponSprite();
        spawnWave();
        updateUI();
    }

    // Listeners
    window.addEventListener("keydown", e=> {
        const key = e.key.toLowerCase();
        if(["w", "a", "s", "d", "arrowup", "arrowleft", "arrowdown", "arrowright", "shift"].includes(key)) {
             e.preventDefault();
        }
        keys[key] = true;
        if(gameState === "running"){
            if (player.isKnockedBack) return; 
            if(key==="k" || key==="z") playerAttack(); 
            if(key==="shift" || key===" ") playerDash();
            if(key==="p") setGameState("paused");
        } else if (gameState === "paused") {
            if(key==="p" || key==="escape") setGameState("running"); 
        } 
        if((gameState === "gameOver" || isVictory) && key==="r") {
            setGameState("mainMenu");
        }
    });

    window.addEventListener("keyup", e=> {
        const key = e.key.toLowerCase();
        keys[key]=false;
        if (gameState === "running" && !player.isAttacking && !player.isDashing && !player.isKnockedBack) {
            let stillMoving = false;
            if (keys["w"] || keys["arrowup"] || keys["s"] || keys["arrowdown"] || keys["a"] || keys["arrowleft"] || keys["d"] || keys["arrowright"]) {
                stillMoving = true;
            }
            if (!stillMoving) {
                player.isMoving = false;
                updatePlayerSprite();
            }
        }
    });

    canvas.addEventListener("click",()=>playerAttack());
    // LIGAÇÃO DO BOTÃO INICIAR COM A FUNÇÃO startGame (que agora leva para a seleção de classe)
    if(startButton) startButton.onclick = startGame; 
    if(resumeButton) resumeButton.onclick = () => setGameState("running");
    if(returnToMainButton) returnToMainButton.onclick = () => { setGameState("mainMenu"); }; // Não chame restartGame, apenas volte ao menu
    if(controlsFromMainButton) controlsFromMainButton.onclick = () => setGameState("controls");
    if(controlsFromPauseButton) controlsFromPauseButton.onclick = () => setGameState("controls");
    if(backFromControlsButton) backFromControlsButton.onclick = () => setGameState(lastGameState);
    if(creditsButton) creditsButton.onclick = () => setGameState("credits");
    if(backFromCreditsButton) backFromCreditsButton.onclick = () => setGameState("mainMenu"); 

    // Overwrite spawnWave to assign ids
    const originalSpawnWave = spawnWave;
    spawnWave = function(){
        originalSpawnWave();
        for(const m of monsters){
            if(!m._id) m._id = _monsterIdCounter++;
        }
    };

    // Inicialização: COMEÇA NO MENU PRINCIPAL
    setGameState("mainMenu"); 
    
    // ensure class selection tags initial state:
    warriorSelectedTag.style.display = selectedClass === "warrior" ? "block" : "none";
    mageSelectedTag.style.display = selectedClass === "mage" ? "block" : "none";

    // Final: start animation loop but menu will be shown
    animationFrameId = requestAnimationFrame(mainLoop);
});