const API_BASE = 'http://localhost:3000/api';

let gameState = null;
let items = [];
let gameId = null;

// Helper: Calculate ability modifier
function getAbilityMod(score) {
    return Math.floor((score - 10) / 2);
}

// Helper: Format modifier for display
function formatMod(mod) {
    return mod >= 0 ? `+${mod}` : `${mod}`;
}

// ===== CHARACTER CREATION STATE =====
let charCreationState = {
    name: '',
    characterClass: 'Fighter',
    abilityScores: null,
    abilityMethod: 'standard-array',
    rolledTotals: null,
    portrait: null,
    cropImageData: null
};

// ===== STEP NAVIGATION =====
function goToAbilityScores() {
    const name = document.getElementById('char-name').value.trim();
    if (!name) {
        alert('Please enter a character name');
        return;
    }

    charCreationState.name = name;
    charCreationState.characterClass = document.getElementById('char-class').value;

    document.getElementById('step-basic').classList.add('hidden');
    document.getElementById('step-abilities').classList.remove('hidden');
}

function goBackToBasic() {
    document.getElementById('step-abilities').classList.add('hidden');
    document.getElementById('step-basic').classList.remove('hidden');
}

function goToPortrait() {
    document.getElementById('step-abilities').classList.add('hidden');
    document.getElementById('step-portrait').classList.remove('hidden');
}

function goBackToAbilities() {
    document.getElementById('step-portrait').classList.add('hidden');
    document.getElementById('step-abilities').classList.remove('hidden');
}

function goToReview() {
    buildReviewScreen();
    document.getElementById('step-portrait').classList.add('hidden');
    document.getElementById('step-review').classList.remove('hidden');
}

function goBackToPortrait() {
    document.getElementById('step-review').classList.add('hidden');
    document.getElementById('step-portrait').classList.remove('hidden');
}

// ===== ABILITY SCORE FUNCTIONS =====
async function rollAbilityScores() {
    try {
        const response = await fetch(`${API_BASE}/ability-scores/roll`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
        });

        const data = await response.json();

        if (data.success) {
            charCreationState.abilityMethod = 'rolled';
            charCreationState.rolledTotals = data.totals;

            displayRolledScores(data.rolls, data.totals, data.totalModifier, data.isValid);
            showScoreAssignment(data.totals);
        } else {
            alert('Error rolling scores: ' + data.error);
        }
    } catch (error) {
        alert('Failed to roll scores: ' + error.message);
    }
}

function displayRolledScores(rolls, totals, totalModifier, isValid) {
    const container = document.getElementById('roll-results');

    let html = '';
    rolls.forEach((roll, index) => {
        const diceDisplay = roll.rolls.map(die =>
            die === roll.dropped
                ? `<span class="roll-dropped">${die}</span>`
                : die
        ).join(', ');

        html += `
            <div class="roll-result-item">
                <div style="font-size: 18px; font-weight: bold; color: #ffd700;">Score ${index + 1}: ${totals[index]}</div>
                <div class="roll-dice">Rolled: ${diceDisplay} (dropped ${roll.dropped})</div>
            </div>
        `;
    });

    html += `
        <div style="margin-top: 10px; padding: 10px; background: #2a2a2a; border-radius: 4px;">
            <div style="color: ${isValid ? '#4ade80' : '#f87171'};">
                Total Modifier: ${totalModifier >= 0 ? '+' : ''}${totalModifier}
                ${isValid ? '✓ Valid' : '⚠ Consider rerolling'}
            </div>
        </div>
    `;

    container.innerHTML = html;
    document.getElementById('rolled-scores').classList.remove('hidden');
}

function useStandardArray() {
    charCreationState.abilityMethod = 'standard-array';
    charCreationState.rolledTotals = [15, 14, 13, 12, 10, 8];

    document.getElementById('rolled-scores').classList.add('hidden');
    showScoreAssignment([15, 14, 13, 12, 10, 8]);
}

function showScoreAssignment(scores) {
    const container = document.getElementById('assignment-grid');
    const abilities = ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'];

    let html = '';
    abilities.forEach((ability, index) => {
        html += `
            <div class="assignment-row">
                <div class="assignment-label">${ability}:</div>
                <select class="assignment-select" id="assign-${ability}" onchange="validateAssignments()">
                    <option value="">-- Select --</option>
                    ${scores.map((score, scoreIndex) =>
                        `<option value="${scoreIndex}" ${index === scoreIndex ? 'selected' : ''}>${score}</option>`
                    ).join('')}
                </select>
            </div>
        `;
    });

    container.innerHTML = html;
    document.getElementById('score-assignment').classList.remove('hidden');

    // Auto-assign in order by default
    validateAssignments();
}

function validateAssignments() {
    const abilities = ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'];
    const assignments = abilities.map(ability => {
        const select = document.getElementById(`assign-${ability}`);
        return select ? select.value : '';
    });

    // Check if all abilities have assignments
    const allAssigned = assignments.every(val => val !== '');

    // Check for duplicates
    const unique = new Set(assignments.filter(v => v !== ''));
    const noDuplicates = unique.size === assignments.filter(v => v !== '').length;

    const isValid = allAssigned && noDuplicates && assignments.length === 6;

    // Enable/disable continue button
    const continueBtn = document.getElementById('btn-continue-portrait');
    continueBtn.disabled = !isValid;

    if (isValid) {
        // Build ability scores object
        const scores = charCreationState.rolledTotals;
        charCreationState.abilityScores = {
            STR: scores[parseInt(assignments[0])],
            DEX: scores[parseInt(assignments[1])],
            CON: scores[parseInt(assignments[2])],
            INT: scores[parseInt(assignments[3])],
            WIS: scores[parseInt(assignments[4])],
            CHA: scores[parseInt(assignments[5])]
        };
    }
}

// ===== IMAGE UPLOAD & CROPPING =====
function handleImageUpload(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        const img = new Image();
        img.onload = function() {
            showImageCropper(img);
        };
        img.src = e.target.result;
    };
    reader.readAsDataURL(file);
}

function showImageCropper(img) {
    const canvas = document.getElementById('crop-canvas');
    const ctx = canvas.getContext('2d');

    // Determine crop size (square, minimum of width/height)
    const size = Math.min(img.width, img.height);
    const startX = (img.width - size) / 2;
    const startY = (img.height - size) / 2;

    // Set canvas to 200x200
    canvas.width = 200;
    canvas.height = 200;

    // Draw cropped image
    ctx.drawImage(img, startX, startY, size, size, 0, 0, 200, 200);

    charCreationState.cropImageData = img;

    document.getElementById('crop-container').classList.remove('hidden');
    document.getElementById('portrait-preview').classList.add('hidden');
}

function applyCrop() {
    const canvas = document.getElementById('crop-canvas');
    const dataURL = canvas.toDataURL('image/png');

    charCreationState.portrait = dataURL;

    // Show preview
    document.getElementById('portrait-preview-img').src = dataURL;
    document.getElementById('portrait-preview').classList.remove('hidden');
    document.getElementById('crop-container').classList.add('hidden');
}

function clearPortrait() {
    charCreationState.portrait = null;
    charCreationState.cropImageData = null;

    document.getElementById('portrait-upload').value = '';
    document.getElementById('crop-container').classList.add('hidden');
    document.getElementById('portrait-preview').classList.add('hidden');
}

// ===== REVIEW SCREEN =====
function buildReviewScreen() {
    const review = document.getElementById('review-content');
    const abilities = charCreationState.abilityScores;

    let html = `
        <div class="review-section">
            <h4 style="color: #ffd700; margin-bottom: 10px;">Basic Info</h4>
            <div class="stat-row">
                <span class="stat-label">Name:</span>
                <span class="stat-value">${charCreationState.name}</span>
            </div>
            <div class="stat-row">
                <span class="stat-label">Class:</span>
                <span class="stat-value">${charCreationState.characterClass}</span>
            </div>
            <div class="stat-row">
                <span class="stat-label">Method:</span>
                <span class="stat-value">${charCreationState.abilityMethod === 'rolled' ? 'Rolled (4d6 drop lowest)' : 'Standard Array'}</span>
            </div>
        </div>

        <div class="review-section">
            <h4 style="color: #ffd700; margin-bottom: 10px;">Ability Scores</h4>
            <div class="review-abilities">
                ${Object.entries(abilities).map(([ability, score]) => {
                    const mod = getAbilityMod(score);
                    return `
                        <div class="review-ability">
                            <div style="color: #aaa; font-size: 12px;">${ability}</div>
                            <div style="font-size: 18px; font-weight: bold;">${score}</div>
                            <div style="color: #4ade80; font-size: 12px;">${formatMod(mod)}</div>
                        </div>
                    `;
                }).join('')}
            </div>
        </div>
    `;

    if (charCreationState.portrait) {
        html += `
            <div class="review-section" style="text-align: center;">
                <h4 style="color: #ffd700; margin-bottom: 10px;">Portrait</h4>
                <img src="${charCreationState.portrait}" style="width: 150px; height: 150px; border-radius: 8px; border: 2px solid #ffd700;">
            </div>
        `;
    }

    review.innerHTML = html;
}

// Create character
async function createCharacter() {
    console.log('createCharacter called');

    if (!charCreationState.name || !charCreationState.abilityScores) {
        alert('Character creation data is incomplete');
        return;
    }

    try {
        console.log('Creating character with:', charCreationState);
        console.log('Fetching from:', `${API_BASE}/game/new`);

        const requestBody = {
            name: charCreationState.name,
            characterClass: charCreationState.characterClass,
            abilityScores: charCreationState.abilityScores,
            portrait: charCreationState.portrait
        };

        const response = await fetch(`${API_BASE}/game/new`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(requestBody)
        });

        console.log('Response status:', response.status);
        const data = await response.json();
        console.log('Response data:', data);

        if (data.success) {
            gameState = data.gameState;
            items = data.items;
            gameId = data.gameId;

            console.log('Game created, gameId:', gameId);

            const setupScreen = document.getElementById('setup-screen');
            const gameScreen = document.getElementById('game-screen');

            console.log('Setup screen element:', setupScreen);
            console.log('Game screen element:', gameScreen);

            setupScreen.classList.add('hidden');
            gameScreen.classList.remove('hidden');

            console.log('Classes updated, calling updateUI...');
            updateUI();
            console.log('updateUI complete');
        } else {
            alert('Error creating character: ' + data.error);
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Failed to create character: ' + error.message);
    }
}

// Execute command
async function executeCommand(commandType, commandData = {}) {
    try {
        const response = await fetch(`${API_BASE}/game/${gameId}/command`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                type: commandType,
                data: commandData
            })
        });

        const data = await response.json();

        if (data.success) {
            gameState = data.gameState;
            updateUI();
        } else {
            addSystemMessage('Error: ' + data.error);
        }
    } catch (error) {
        addSystemMessage('Command failed: ' + error.message);
    }
}

// Quick command buttons
function quickCommand(cmd) {
    switch (cmd) {
        case 'attack':
            executeCommand('ATTACK', { targetAC: 15, advantage: false, disadvantage: false });
            break;
        case 'check':
            executeCommand('ABILITY_CHECK', { ability: 'STR', dc: 15, advantage: false, disadvantage: false });
            break;
        case 'damage':
            executeCommand('TAKE_DAMAGE', { amount: 5, type: 'slashing' });
            break;
        case 'rest':
            const hitDice = prompt('How many hit dice to spend? (0 for none)', '1');
            if (hitDice !== null) {
                executeCommand('SHORT_REST', { hitDiceToSpend: parseInt(hitDice) || 0 });
            }
            break;
        case 'save':
            saveGame();
            break;
    }
}

// Handle command input
function handleCommandInput(event) {
    if (event.key === 'Enter') {
        const input = document.getElementById('command-input');
        const command = input.value.trim().toLowerCase();
        input.value = '';

        parseCommand(command);
    }
}

// Parse text command
function parseCommand(cmd) {
    if (!cmd) return;

    if (cmd === 'attack') {
        executeCommand('ATTACK', { targetAC: 15 });
    } else if (cmd.startsWith('check')) {
        const parts = cmd.split(' ');
        const ability = parts[1]?.toUpperCase() || 'STR';
        const dc = parseInt(parts[2]) || 15;
        executeCommand('ABILITY_CHECK', { ability, dc });
    } else if (cmd.startsWith('skill')) {
        const parts = cmd.split(' ');
        const skill = parts.slice(1, -1).join(' ');
        const dc = parseInt(parts[parts.length - 1]) || 15;
        executeCommand('SKILL_CHECK', { skill, dc });
    } else if (cmd.startsWith('damage')) {
        const amount = parseInt(cmd.split(' ')[1]) || 5;
        executeCommand('TAKE_DAMAGE', { amount, type: 'slashing' });
    } else if (cmd === 'rest' || cmd === 'short rest') {
        executeCommand('SHORT_REST', { hitDiceToSpend: 1 });
    } else if (cmd === 'long rest') {
        executeCommand('LONG_REST');
    } else if (cmd === 'save') {
        saveGame();
    } else {
        addSystemMessage(`Unknown command: ${cmd}`);
    }
}

// Save game
async function saveGame() {
    try {
        const filename = prompt('Save filename:', `${gameState.activeCharacter.name.toLowerCase()}_save.json`);
        if (!filename) return;

        const response = await fetch(`${API_BASE}/game/${gameId}/save`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ filename })
        });

        const data = await response.json();

        if (data.success) {
            addSystemMessage(`Game saved to ${data.filepath}`);
        } else {
            addSystemMessage('Save failed: ' + data.error);
        }
    } catch (error) {
        addSystemMessage('Save failed: ' + error.message);
    }
}

// Add system message
function addSystemMessage(message) {
    const transcript = document.getElementById('transcript');
    const event = document.createElement('div');
    event.className = 'event';
    event.innerHTML = `
        <div class="event-time">${new Date().toLocaleTimeString()}</div>
        <span class="event-type event-type-System">SYSTEM</span>
        <div class="event-message">${message}</div>
    `;
    transcript.appendChild(event);
    transcript.scrollTop = transcript.scrollHeight;
}

// Update entire UI
function updateUI() {
    console.log('updateUI called');
    try {
        console.log('Updating character panel...');
        updateCharacterPanel();
        console.log('Updating transcript...');
        updateTranscript();
        console.log('Updating inventory panel...');
        updateInventoryPanel();
        console.log('All UI updates complete');
    } catch (error) {
        console.error('Error in updateUI:', error);
    }
}

// Update character panel
function updateCharacterPanel() {
    const char = gameState.activeCharacter;
    const charInfo = document.getElementById('character-info');

    const hpPercent = (char.currentHP / char.maxHP) * 100;
    let hpClass = 'hp-low';
    if (hpPercent > 66) hpClass = 'hp-high';
    else if (hpPercent > 33) hpClass = 'hp-medium';

    let html = '';

    // Portrait if available
    if (char.portrait) {
        html += `
            <div style="text-align: center; margin-bottom: 15px;">
                <img src="${char.portrait}" style="width: 150px; height: 150px; border-radius: 8px; border: 2px solid #ffd700;">
            </div>
        `;
    }

    html += `
        <div class="stat-row">
            <span class="stat-label">${char.name}</span>
            <span class="stat-value">${char.class} ${char.level}</span>
        </div>

        <div style="margin: 15px 0;">
            <div class="stat-row">
                <span class="stat-label">HP</span>
                <span class="stat-value">${char.currentHP}/${char.maxHP}</span>
            </div>
            <div class="hp-bar">
                <div class="hp-bar-fill ${hpClass}" style="width: ${hpPercent}%"></div>
            </div>
            ${char.temporaryHP > 0 ? `<div class="stat-value" style="color: #60a5fa;">+${char.temporaryHP} temp HP</div>` : ''}
        </div>

        <div class="stat-row">
            <span class="stat-label">AC</span>
            <span class="stat-value">${char.armorClass}</span>
        </div>
        <div class="stat-row">
            <span class="stat-label">Speed</span>
            <span class="stat-value">${char.speed} ft</span>
        </div>
        <div class="stat-row">
            <span class="stat-label">Proficiency</span>
            <span class="stat-value">+${char.proficiencyBonus}</span>
        </div>

        <h3 style="color: #ffd700; margin-top: 20px; font-size: 14px;">Ability Scores</h3>
        <div class="ability-grid">
            ${Object.entries(char.abilityScores).map(([ability, score]) => {
                const mod = getAbilityMod(score);
                return `
                    <div class="ability-score">
                        <div class="ability-name">${ability}</div>
                        <div class="ability-value">${score}</div>
                        <div class="ability-mod">${formatMod(mod)}</div>
                    </div>
                `;
            }).join('')}
        </div>

        <h3 style="color: #ffd700; margin-top: 20px; font-size: 14px;">Resources</h3>
        <div class="stat-row">
            <span class="stat-label">Hit Dice</span>
            <span class="stat-value">${char.hitDice.current}/${char.hitDice.total} ${char.hitDice.dieType}</span>
        </div>

        <h3 style="color: #ffd700; margin-top: 20px; font-size: 14px;">Skills</h3>
        ${char.skillProficiencies.map(skill =>
            `<div class="stat-row">
                <span class="stat-label">✓ ${skill}</span>
            </div>`
        ).join('')}
    `;

    charInfo.innerHTML = html;
}

// Update transcript
function updateTranscript() {
    const transcript = document.getElementById('transcript');
    const existingCount = transcript.children.length;
    const events = gameState.events;

    // Only add new events
    for (let i = existingCount; i < events.length; i++) {
        const evt = events[i];
        const time = new Date(evt.timestamp).toLocaleTimeString();

        const eventDiv = document.createElement('div');
        eventDiv.className = 'event';
        eventDiv.innerHTML = `
            <div class="event-time">${time}</div>
            <span class="event-type event-type-${evt.type}">${evt.type.toUpperCase()}</span>
            <div class="event-message">${evt.message}</div>
        `;

        transcript.appendChild(eventDiv);
    }

    transcript.scrollTop = transcript.scrollHeight;
}

// Update inventory panel
function updateInventoryPanel() {
    const char = gameState.activeCharacter;
    const invInfo = document.getElementById('inventory-panel');

    const equippedItems = items.filter(item =>
        item.id === char.equippedWeapon ||
        item.id === char.equippedArmor
    );

    const otherItems = items.filter(item =>
        char.inventory.includes(item.id) &&
        item.id !== char.equippedWeapon &&
        item.id !== char.equippedArmor
    );

    invInfo.innerHTML = `
        <h2>Inventory</h2>

        <div style="background: #333; padding: 10px; border-radius: 4px; margin-bottom: 15px;">
            <div class="stat-row">
                <span class="stat-label">Gold</span>
                <span class="stat-value">${char.currency.gp} gp</span>
            </div>
            ${char.currency.sp > 0 ? `<div class="stat-row"><span class="stat-label">Silver</span><span class="stat-value">${char.currency.sp} sp</span></div>` : ''}
            ${char.currency.cp > 0 ? `<div class="stat-row"><span class="stat-label">Copper</span><span class="stat-value">${char.currency.cp} cp</span></div>` : ''}
        </div>

        <h3 style="color: #ffd700; margin-bottom: 10px; font-size: 14px;">Equipped</h3>
        ${equippedItems.map(item => `
            <div class="item item-equipped">
                <div class="item-name">⚡ ${item.name}</div>
                <div class="item-desc">${item.description || ''}</div>
            </div>
        `).join('') || '<div style="color: #666;">Nothing equipped</div>'}

        <h3 style="color: #ffd700; margin: 15px 0 10px 0; font-size: 14px;">Backpack</h3>
        ${otherItems.map(item => `
            <div class="item">
                <div class="item-name">${item.name} ${item.quantity > 1 ? `(${item.quantity})` : ''}</div>
                <div class="item-desc">${item.description || ''}</div>
            </div>
        `).join('') || '<div style="color: #666;">Empty</div>'}
    `;
}

// Initialize
console.log('D&D Text Adventure - Ready');
console.log('Create a character to begin your adventure!');
