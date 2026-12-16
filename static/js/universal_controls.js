debugLog('=== UNIVERSAL CONTROLS SCRIPT LOADING ===');
debugLog('Script loading timestamp:', Date.now());
debugLog('Window object available:', !!window);
debugLog('Document ready state:', document.readyState);
debugLog('SETTINGS available:', typeof SETTINGS);
debugLog('Game class available:', typeof Game);

window.scriptLoadOrder = window.scriptLoadOrder || [];
window.scriptLoadOrder.push('universal_controls.js');
debugLog('Script load order so far:', window.scriptLoadOrder);
if (window.UniversalControls) {
    console.warn('UniversalControls already exists in window!');
}
window.UniversalControls = class UniversalControls {
    constructor(game) {
        debugLog('=== UNIVERSAL CONTROLS INITIALIZATION ===');
        debugLog('UniversalControls constructor called with game:', game);
        debugLog('Game state:', game?.state);
        debugLog('Game score:', game?.score);
        
        this.game = game;
        this.gameScreen = document.getElementById('game-screen');
        debugLog('Game screen element:', this.gameScreen);
        debugLog('Game screen exists:', !!this.gameScreen);
        
        this.lastInteractionTime = 0;
        this.canInteract = true;
        
        debugLog('Initial cooldown state:', {
            lastInteractionTime: this.lastInteractionTime,
            canInteract: this.canInteract
        });
        
        this.createUniversalControls();
        this.addEventHandlers();
        
        debugLog('Universal controls initialized with cooldown settings:', {
            base: SETTINGS.MOBILE_TOUCH_COOLDOWN_BASE,
            max: SETTINGS.MOBILE_TOUCH_COOLDOWN_MAX,
            factor: SETTINGS.MOBILE_TOUCH_COOLDOWN_SCORE_FACTOR
        });
        
        debugLog('=== UNIVERSAL CONTROLS INITIALIZATION COMPLETE ===');
    }
    
    createUniversalControls() {
        debugLog('=== CREATING UNIVERSAL CONTROLS UI ===');
        
        this.controlsContainer = document.createElement('div');
        this.controlsContainer.id = 'universal-controls';
    this.controlsContainer.style.display = 'block';
        debugLog('Controls container created (visible):', this.controlsContainer);
        
        if (!this.gameScreen) {
            console.error('Game screen not found! Cannot append controls.');
            return;
        }
        
        this.gameScreen.appendChild(this.controlsContainer);
        debugLog('Controls container appended to game screen (hidden)');
        
        this.interactionCooldownBar = document.createElement('div');
        this.interactionCooldownBar.id = 'interaction-cooldown-bar';
        this.interactionCooldownBar.className = 'universal-cooldown-bar';
        this.interactionCooldownBar.style.position = 'fixed';
        this.interactionCooldownBar.style.bottom = '60px';
        this.interactionCooldownBar.style.left = '50%';
        this.interactionCooldownBar.style.transform = 'translateX(-50%)';
        this.interactionCooldownBar.style.zIndex = '1000';
        this.interactionCooldownBar.style.width = '200px';
        this.interactionCooldownBar.style.height = '10px';
        this.interactionCooldownBar.style.backgroundColor = 'rgba(255, 0, 0, 0.3)';
        this.interactionCooldownBar.style.border = '2px solid rgba(255, 255, 255, 0.5)';
        this.interactionCooldownBar.style.borderRadius = '5px';
    this.interactionCooldownBar.style.display = 'none';
        this.controlsContainer.appendChild(this.interactionCooldownBar);
        debugLog('Interaction cooldown bar created and positioned');
        
        this.interactionCooldownLabel = document.createElement('div');
        this.interactionCooldownLabel.id = 'interaction-cooldown-label';
        this.interactionCooldownLabel.className = 'universal-cooldown-label';
        this.interactionCooldownLabel.innerHTML = 'Interaction Cooldown';
        this.interactionCooldownLabel.style.position = 'fixed';
        this.interactionCooldownLabel.style.bottom = '75px';
        this.interactionCooldownLabel.style.left = '50%';
        this.interactionCooldownLabel.style.transform = 'translateX(-50%)';
        this.interactionCooldownLabel.style.zIndex = '1000';
        this.interactionCooldownLabel.style.color = 'white';
        this.interactionCooldownLabel.style.fontSize = '12px';
        this.interactionCooldownLabel.style.fontWeight = 'bold';
        this.interactionCooldownLabel.style.textShadow = '1px 1px 2px rgba(0,0,0,0.8)';
    this.interactionCooldownLabel.style.display = 'none';
        this.controlsContainer.appendChild(this.interactionCooldownLabel);
        
        debugLog('=== UNIVERSAL CONTROLS UI CREATION COMPLETE ===');
        debugLog('All elements created:', {
            container: !!this.controlsContainer,
            cooldownBar: !!this.interactionCooldownBar,
            cooldownLabel: !!this.interactionCooldownLabel
        });
    }
    
    addEventHandlers() {
        debugLog('Universal controls event handlers skipped - buttons removed');
    }
    
    updateCooldownDisplay() {
        if (!this.interactionCooldownBar || !this.interactionCooldownLabel) {
            console.error('Interaction cooldown elements not found:', {
                bar: this.interactionCooldownBar,
                label: this.interactionCooldownLabel
            });
            return;
        }
        
        const now = Date.now();
        const timeSinceLastInteraction = now - this.lastInteractionTime;
        const requiredCooldown = this.calculateInteractionCooldown();
        if (this.game.score % 60 === 0 && this.game.score > 0) {
            debugLog('Interaction cooldown debug:', {
                now,
                lastInteractionTime: this.lastInteractionTime,
                timeSinceLastInteraction,
                requiredCooldown,
                canInteract: this.canInteract,
                gameScore: this.game.score
            });
        }
        
        if (timeSinceLastInteraction < requiredCooldown) {
            const progress = (timeSinceLastInteraction / requiredCooldown) * 100;
            this.interactionCooldownBar.style.width = `${progress}%`;
            this.interactionCooldownBar.style.display = 'block';
            this.interactionCooldownLabel.style.display = 'block';
            
            if (progress < 50) {
                this.interactionCooldownBar.style.backgroundColor = 'rgba(255, 0, 0, 0.7)';
                this.interactionCooldownBar.style.boxShadow = '0 0 10px rgba(255, 0, 0, 0.5)';
            } else if (progress < 80) {
                this.interactionCooldownBar.style.backgroundColor = 'rgba(255, 165, 0, 0.7)';
                this.interactionCooldownBar.style.boxShadow = '0 0 10px rgba(255, 165, 0, 0.5)';
            } else {
                this.interactionCooldownBar.style.backgroundColor = 'rgba(0, 255, 0, 0.7)';
                this.interactionCooldownBar.style.boxShadow = '0 0 10px rgba(0, 255, 0, 0.5)';
            }
            
            const pulseIntensity = Math.sin(Date.now() / 200) * 0.3 + 0.7;
            this.interactionCooldownBar.style.opacity = pulseIntensity;
            const remainingTime = Math.ceil((requiredCooldown - timeSinceLastInteraction) / 100);
            this.interactionCooldownLabel.innerHTML = `COOLDOWN: ${remainingTime}s`;
            this.interactionCooldownLabel.style.fontSize = '14px';
            this.interactionCooldownLabel.style.color = progress < 50 ? '#ff4444' : progress < 80 ? '#ffaa00' : '#44ff44';
        } else {
            this.interactionCooldownBar.style.display = 'none';
            this.interactionCooldownLabel.style.display = 'none';
            this.canInteract = true;
        }
    }
    
    update() {
        if (this.game && this.game.score % 60 === 0 && this.game.score > 0) {
            debugLog('=== UNIVERSAL CONTROLS UPDATE CALLED ===');
            debugLog('Game state:', this.game.state);
            debugLog('Game score:', this.game.score);
            debugLog('Controls exist:', {
                cooldownBar: !!this.interactionCooldownBar,
                cooldownLabel: !!this.interactionCooldownLabel
            });
        }
        
        this.updateCooldownDisplay();
    }
    
    calculateInteractionCooldown() {
        const baseCooldown = SETTINGS.MOBILE_TOUCH_COOLDOWN_BASE;
        const maxCooldown = SETTINGS.MOBILE_TOUCH_COOLDOWN_MAX;
        const scoreFactor = SETTINGS.MOBILE_TOUCH_COOLDOWN_SCORE_FACTOR;
        const scoreBasedIncrease = Math.min(this.game.score * scoreFactor, maxCooldown - baseCooldown);
        const totalCooldown = baseCooldown + scoreBasedIncrease;
        const finalCooldown = Math.min(totalCooldown, maxCooldown);
        if (this.game.score % 50 === 0 && this.game.score > 0) {
            debugLog(`Interaction Cooldown Debug - Score: ${this.game.score}, Base: ${baseCooldown}ms, Score Increase: ${scoreBasedIncrease}ms, Final: ${finalCooldown}ms`);
        }
        
        return finalCooldown;
    }
    
    canInteractNow() {
        const now = Date.now();
        const timeSinceLastInteraction = now - this.lastInteractionTime;
        const requiredCooldown = this.calculateInteractionCooldown();
        
        const canInteract = timeSinceLastInteraction >= requiredCooldown;
        if (this.game && this.game.score % 30 === 0 && this.game.score > 0) {
            debugLog('=== COOLDOWN CHECK DEBUG ===');
            debugLog('Current time:', now);
            debugLog('Last interaction time:', this.lastInteractionTime);
            debugLog('Time since last interaction:', timeSinceLastInteraction);
            debugLog('Required cooldown:', requiredCooldown);
            debugLog('Can interact:', canInteract);
            debugLog('Game score:', this.game.score);
        }
        
        return canInteract;
    }
    
    recordInteraction() {
        this.lastInteractionTime = Date.now();
        this.canInteract = false;
        debugLog('Interaction recorded, cooldown started');
        this.addCooldownFeedback();
    }
    
    addCooldownFeedback() {
        if (this.interactionCooldownBar) {
            this.interactionCooldownBar.style.transform = 'translateX(-50%) scale(1.2)';
            this.interactionCooldownBar.style.transition = 'transform 0.1s ease-out';
            
            setTimeout(() => {
                if (this.interactionCooldownBar) {
                    this.interactionCooldownBar.style.transform = 'translateX(-50%) scale(1)';
                }
            }, 100);
        }
        if (this.interactionCooldownLabel) {
            this.interactionCooldownLabel.style.transform = 'translateX(-50%) scale(1.1)';
            this.interactionCooldownLabel.style.transition = 'transform 0.1s ease-out';
            
            setTimeout(() => {
                if (this.interactionCooldownLabel) {
                    this.interactionCooldownLabel.style.transform = 'translateX(-50%) scale(1)';
                }
            }, 100);
        }
    }
    
    resetInteractionCooldown() {
        this.lastInteractionTime = 0;
        this.canInteract = true;
        this.interactionCooldownBar.style.display = 'none';
        this.interactionCooldownLabel.style.display = 'none';
        debugLog('Interaction cooldown reset');
    }
}

debugLog('=== UNIVERSAL CONTROLS SCRIPT LOADED ===');
debugLog('UniversalControls class available:', typeof window.UniversalControls);
debugLog('UniversalControls in window:', !!window.UniversalControls);
debugLog('Script execution completed successfully');
debugLog('Final window check - UniversalControls:', !!window.UniversalControls);
debugLog('Final window check - typeof:', typeof window.UniversalControls); 