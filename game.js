// 游戏配置
const CONFIG = {
    CARD_TYPES: ['🐑', '🌿', '🌸', '🔥', '💧', '🌟', '🎀', '🌈', '🍀', '🦋', '🌺', '🌻', '🎵', '💎', '🍎'],
    SLOT_COUNT: 7,
    LEVEL_CONFIGS: [
        { layers: 5, cardsPerLayer: 6, totalCards: 30 },
        { layers: 7, cardsPerLayer: 8, totalCards: 56 },
        { layers: 10, cardsPerLayer: 10, totalCards: 100 }
    ]
};

// 游戏状态
let gameState = {
    level: 1,
    moves: 0,
    cards: [],
    slots: [],
    selectedCard: null,
    isAnimating: false,
    isMusicPlaying: false
};

// 音频元素
const bgMusic = document.getElementById('bgMusic');
const musicBtn = document.getElementById('musicBtn');

// DOM元素
const gameBoard = document.getElementById('gameBoard');
const slotsContainer = document.getElementById('slots');
const startOverlay = document.getElementById('startOverlay');
const gameOverOverlay = document.getElementById('gameOverOverlay');
const startBtn = document.getElementById('startBtn');
const restartBtn = document.getElementById('restartBtn');
const levelDisplay = document.getElementById('level');
const movesDisplay = document.getElementById('moves');

// 初始化游戏
function initGame() {
    gameState.level = 1;
    startLevel();
}

// 开始关卡
function startLevel() {
    gameState.moves = 0;
    gameState.cards = [];
    gameState.slots = [];
    gameState.selectedCard = null;
    gameState.isAnimating = false;

    updateUI();
    generateCards();
    renderCards();
    checkCardAvailability();
}

// 生成卡牌
function generateCards() {
    const config = CONFIG.LEVEL_CONFIGS[Math.min(gameState.level - 1, CONFIG.LEVEL_CONFIGS.length - 1)];

    // 确保总卡牌数是9的倍数（因为需要三消，每种类型至少3张）
    // 使用向下取整确保不会有多余的卡牌
    const adjustedTotalCards = Math.floor(config.totalCards / 9) * 9;
    const cardsPerType = adjustedTotalCards / 3;

    // 选择3种类型的卡牌
    const selectedTypes = [];
    const shuffledTypes = [...CONFIG.CARD_TYPES].sort(() => Math.random() - 0.5);
    for (let i = 0; i < 3; i++) {
        selectedTypes.push(shuffledTypes[i]);
    }

    // 生成卡牌数组 - 确保每种类型数量完全相同
    let cards = [];
    for (let i = 0; i < 3; i++) {
        for (let j = 0; j < cardsPerType; j++) {
            cards.push({
                id: `${i}-${j}`,
                type: selectedTypes[i],
                layer: 0,
                x: 0,
                y: 0,
                isCovered: false
            });
        }
    }

    // 打乱卡牌顺序，使分布更均匀
    cards.sort(() => Math.random() - 0.5);

    // 按层级分配位置
    const layers = config.layers;
    const cardsPerLayer = Math.ceil(adjustedTotalCards / layers);

    cards.forEach((card, index) => {
        card.layer = Math.floor(index / cardsPerLayer);
        card.x = Math.random() * 75 + 12.5; // 12.5% 到 87.5% (减少边缘)
        card.y = Math.random() * 65 + 12.5; // 12.5% 到 77.5%
    });

    // 按层级排序（高层在上）
    cards.sort((a, b) => b.layer - a.layer);

    gameState.cards = cards;
}

// 检查是否可以消除
function canEliminate() {
    // 检查槽位中是否有3个相同类型的卡牌
    const slotTypes = gameState.slots.map(slot => slot.type);
    for (let type of CONFIG.CARD_TYPES) {
        const count = slotTypes.filter(t => t === type).length;
        if (count >= 3) {
            return true;
        }
    }
    return false;
}

// 检查游戏是否可以继续
function canContinue() {
    // 如果游戏板为空，检查槽位是否可以消除
    if (gameState.cards.length === 0) {
        return canEliminate();
    }
    
    // 如果游戏板不为空，检查是否有未被覆盖的卡牌
    return gameState.cards.some(card => !card.isCovered);
}

// 检查卡牌是否被覆盖
function checkCardAvailability() {
    const boardRect = gameBoard.getBoundingClientRect();
    const cardWidth = 60;
    const cardHeight = 75;

    gameState.cards.forEach((card, index) => {
        const cardLeft = card.x * (boardRect.width - cardWidth) / 100;
        const cardTop = card.y * (boardRect.height - cardHeight) / 100;

        card.isCovered = false;

        for (let i = 0; i < gameState.cards.length; i++) {
            if (i === index) continue;
            const otherCard = gameState.cards[i];
            if (otherCard.layer <= card.layer) continue;

            const otherLeft = otherCard.x * (boardRect.width - cardWidth) / 100;
            const otherTop = otherCard.y * (boardRect.height - cardHeight) / 100;

            if (isOverlapping(cardLeft, cardTop, cardWidth, cardHeight, otherLeft, otherTop, cardWidth, cardHeight)) {
                card.isCovered = true;
                break;
            }
        }
    });

    updateCardStyles();

    // 检查游戏是否可以继续
    checkGameState();
}

// 检查两个矩形是否重叠
function isOverlapping(x1, y1, w1, h1, x2, y2, w2, h2) {
    const padding = 5;
    return !(x1 + w1 - padding < x2 + padding || x1 + padding > x2 + w2 - padding ||
             y1 + h1 - padding < y2 + padding || y1 + padding > y2 + h2 - padding);
}

// 渲染卡牌
function renderCards() {
    gameBoard.innerHTML = '';

    gameState.cards.forEach((card, index) => {
        const cardElement = document.createElement('div');
        cardElement.className = 'card';
        cardElement.dataset.index = index;
        cardElement.textContent = card.type;
        cardElement.style.left = `${card.x}%`;
        cardElement.style.top = `${card.y}%`;
        cardElement.style.zIndex = card.layer + 1;

        cardElement.addEventListener('click', () => handleCardClick(index));

        gameBoard.appendChild(cardElement);
    });
}

// 更新卡牌样式
function updateCardStyles() {
    const cardElements = gameBoard.querySelectorAll('.card');
    cardElements.forEach((element, index) => {
        const card = gameState.cards[index];
        if (card.isCovered) {
            element.classList.add('disabled');
        } else {
            element.classList.remove('disabled');
        }
    });
}

// 处理卡牌点击
function handleCardClick(index) {
    if (gameState.isAnimating) return;

    const card = gameState.cards[index];
    if (card.isCovered) return;

    // 检查槽位是否已满
    if (gameState.slots.length >= CONFIG.SLOT_COUNT) {
        gameOver(false);
        return;
    }

    gameState.moves++;
    updateUI();

    // 将卡牌添加到槽位
    addCardToSlot(index);
}

// 添加卡牌到槽位
function addCardToSlot(cardIndex) {
    gameState.isAnimating = true;

    const card = gameState.cards[cardIndex];
    const cardElement = gameBoard.querySelectorAll('.card')[cardIndex];

    // 动画：从游戏板移动到槽位
    cardElement.style.transition = 'all 0.3s ease';
    cardElement.style.left = '0';
    cardElement.style.top = '0';
    cardElement.style.width = '100%';
    cardElement.style.height = '100%';
    cardElement.style.position = 'relative';
    cardElement.style.transform = 'none';

    // 添加到槽位数据
    gameState.slots.push({
        type: card.type,
        originalIndex: cardIndex
    });

    // 从游戏板移除
    setTimeout(() => {
        const slotIndex = gameState.slots.length - 1;
        const slotElement = slotsContainer.children[slotIndex];
        slotElement.appendChild(cardElement);

        // 从cards数组中移除
        gameState.cards.splice(cardIndex, 1);
        renderCards();
        checkCardAvailability();

        // 检查是否可以消除
        checkElimination();
    }, 300);
}

// 检查消除
function checkElimination() {
    const slotTypes = gameState.slots.map(slot => slot.type);

    // 检查是否有三个相同类型
    for (let type of CONFIG.CARD_TYPES) {
        const count = slotTypes.filter(t => t === type).length;
        if (count >= 3) {
            eliminateCards(type);
            return;
        }
    }

    gameState.isAnimating = false;

    // 检查游戏是否结束
    checkGameState();
}

// 消除卡牌
function eliminateCards(type) {
    const slotElements = slotsContainer.querySelectorAll('.slot');
    let eliminatedCount = 0;

    slotElements.forEach((slot, index) => {
        if (eliminatedCount >= 3) return;
        if (slot.firstChild && slot.firstChild.textContent === type) {
            const cardElement = slot.firstChild;
            cardElement.classList.add('eliminate');

            setTimeout(() => {
                slot.removeChild(cardElement);
            }, 400);
            eliminatedCount++;
        }
    });

    // 更新槽位数据 - 只移除3个
    const newSlots = [];
    let removeCount = 0;
    for (let slot of gameState.slots) {
        if (slot.type === type && removeCount < 3) {
            removeCount++;
        } else {
            newSlots.push(slot);
        }
    }
    gameState.slots = newSlots;

    // 重新排列槽位
    setTimeout(() => {
        rearrangeSlots();
        gameState.isAnimating = false;
        checkGameState();
    }, 400);
}

// 重新排列槽位
function rearrangeSlots() {
    const slotElements = slotsContainer.querySelectorAll('.slot');

    // 收集所有卡牌
    const cards = [];
    slotElements.forEach(slot => {
        if (slot.firstChild) {
            cards.push(slot.firstChild);
        }
    });

    // 清空槽位
    slotElements.forEach(slot => {
        slot.innerHTML = '';
    });

    // 重新放置卡牌
    gameState.slots = [];
    cards.forEach((card, index) => {
        slotElements[index].appendChild(card);
        gameState.slots.push({
            type: card.textContent,
            originalIndex: 0
        });
    });
}

// 检查游戏状态
function checkGameState() {
    // 检查是否获胜
    if (gameState.cards.length === 0 && gameState.slots.length === 0) {
        setTimeout(() => gameOver(true), 500);
        return;
    }

    // 检查是否失败（槽位满了或游戏板为空但槽位无法消除或游戏无法继续）
    if (gameState.slots.length >= CONFIG.SLOT_COUNT || 
        (gameState.cards.length === 0 && gameState.slots.length > 0) ||
        !canContinue()) {
        setTimeout(() => gameOver(false), 500);
    }
}

// 游戏结束
function gameOver(won) {
    const title = document.getElementById('gameOverTitle');
    const message = document.getElementById('gameOverMessage');

    if (won) {
        title.textContent = '🎉 恭喜通关！';
        message.textContent = `你完成了第 ${gameState.level} 关，用了 ${gameState.moves} 步！`;
    } else {
        title.textContent = '😢 游戏结束';
        message.textContent = '无法继续消除，再试一次吧！';
    }

    gameOverOverlay.style.display = 'flex';
}

// 更新UI
function updateUI() {
    levelDisplay.textContent = `第 ${gameState.level} 关`;
    movesDisplay.textContent = `步数: ${gameState.moves}`;
}

// 事件监听
startBtn.addEventListener('click', () => {
    startOverlay.style.display = 'none';
    initGame();
    // 尝试播放音乐
    playMusic();
});

restartBtn.addEventListener('click', () => {
    gameOverOverlay.style.display = 'none';
    if (gameState.cards.length === 0 && gameState.slots.length === 0) {
        gameState.level++;
        startLevel();
    } else {
        startLevel();
    }
});

// 音乐控制
musicBtn.addEventListener('click', () => {
    if (gameState.isMusicPlaying) {
        pauseMusic();
    } else {
        playMusic();
    }
});

// 播放音乐
function playMusic() {
    bgMusic.volume = 0.3; // 设置音量为30%
    bgMusic.play().then(() => {
        gameState.isMusicPlaying = true;
        musicBtn.textContent = '🔊';
    }).catch(error => {
        console.log('音乐播放失败:', error);
        // 如果音乐文件不存在，静默处理
        musicBtn.textContent = '🔇';
    });
}

// 暂停音乐
function pauseMusic() {
    bgMusic.pause();
    gameState.isMusicPlaying = false;
    musicBtn.textContent = '🔇';
}

// 窗口大小改变时重新计算卡牌覆盖
window.addEventListener('resize', () => {
    if (gameState.cards.length > 0) {
        checkCardAvailability();
    }
});