/**
 * Pomodoro Focus Timer Plugin
 * ===========================
 * A full Pomodoro technique timer for ATLAS Face.
 * 
 * Features:
 * - 25/5/15 minute work/short-break/long-break cycles
 * - Customizable durations
 * - Session counter (long break every 4 sessions)
 * - Audio notification when timer ends
 * - Floating mini-timer that stays visible while studying
 * - Session history saved to localStorage
 * 
 * @author Samurai412
 * @version 1.0.4
 */

// ─── State ──────────────────────────────────────────────────────────────────
let _ctx = null;
let _timer = null;
let _state = {
    phase: 'idle',       // 'idle' | 'work' | 'shortBreak' | 'longBreak'
    secondsLeft: 0,
    totalSeconds: 0,
    sessionsCompleted: 0,
    isRunning: false,
};

const DEFAULT_SETTINGS = {
    workMinutes: 25,
    shortBreakMinutes: 5,
    longBreakMinutes: 15,
    sessionsBeforeLongBreak: 4,
    autoStartBreak: true,
    autoStartWork: false,
    soundEnabled: true,
};

let _settings = { ...DEFAULT_SETTINGS };
let _modalEl = null;
let _miniTimerEl = null;
let _styleEl = null;

// ─── Lifecycle ──────────────────────────────────────────────────────────────

export async function activate(ctx) {
    _ctx = ctx;
    console.log('[PomodoroTimer] Activating...');

    // Load saved settings
    try {
        const saved = localStorage.getItem('pomodoro-settings');
        if (saved) _settings = { ...DEFAULT_SETTINGS, ...JSON.parse(saved) };
    } catch (e) { /* use defaults */ }

    // Inject styles
    _injectStyles();

    // Create mini-timer (floating indicator)
    _createMiniTimer();

    // Create the full modal
    _createModal();

    // Add sidebar button via context API (preferred) or fallback to manual DOM
    if (typeof ctx.addSidebarButton === 'function') {
        ctx.addSidebarButton({
            icon: 'fa-clock-o',
            label: 'Pomodoro',
            title: 'Pomodoro Timer (Ctrl+Shift+T)',
            onClick: _toggleModal,
        });
    } else {
        // Fallback: manually add to sidebar action grid
        const sidebarGrid = document.querySelector('.sidebar-action-grid');
        if (sidebarGrid) {
            const btn = document.createElement('button');
            btn.className = 'sidebar-action-btn pomodoro-sidebar-btn';
            btn.title = 'Pomodoro Timer';
            btn.innerHTML = `<i class="fa fa-clock-o" aria-hidden="true"></i><span class="sidebar-action-label">Pomodoro</span>`;
            btn.addEventListener('click', _toggleModal);
            sidebarGrid.prepend(btn);
        }
    }

    // Register keyboard shortcut (Ctrl+Shift+T for Timer)
    if (typeof ctx.registerKeybind === 'function') {
        ctx.registerKeybind('Ctrl+Shift+T', _toggleModal, 'Toggle Pomodoro Timer');
    }

    // Register with command palette if available
    if (typeof ctx.registerCommand === 'function') {
        ctx.registerCommand({
            id: 'pomodoro-toggle',
            title: 'Toggle Pomodoro Timer',
            subtitle: 'Open or close the Pomodoro focus timer',
            icon: 'fa-clock-o',
            shortcut: 'Ctrl+Shift+T',
            group: 'Plugins',
            action: _toggleModal,
        });
        ctx.registerCommand({
            id: 'pomodoro-start',
            title: 'Start Pomodoro Work Session',
            subtitle: 'Begin a 25-minute focus session',
            icon: 'fa-play',
            group: 'Plugins',
            action: () => { _showModal(); _startTimer('work'); },
        });
    }

    // Also listen for a global keyboard shortcut event
    ctx.on('pomodoro:toggle', _toggleModal);
    ctx.on('pomodoro:start', () => _startTimer('work'));
    ctx.on('pomodoro:stop', _stopTimer);

    console.log('[PomodoroTimer] Activated');
}

export function deactivate() {
    console.log('[PomodoroTimer] Deactivating...');
    _stopTimer();

    _modalEl?.remove();
    _miniTimerEl?.remove();
    _styleEl?.remove();

    // Remove dynamically added sidebar button
    document.querySelector('.pomodoro-sidebar-btn')?.remove();

    _modalEl = null;
    _miniTimerEl = null;
    _styleEl = null;
    _ctx = null;
}

export function onAppReady() {
    console.log('[PomodoroTimer] App ready');
}

export const api = {
    start: (phase = 'work') => _startTimer(phase),
    stop: _stopTimer,
    getState: () => ({ ..._state }),
    getSettings: () => ({ ..._settings }),
    setSettings: (s) => {
        _settings = { ..._settings, ...s };
        _saveSettings();
        _updateUI();
    },
};

// ─── Timer Logic ────────────────────────────────────────────────────────────

function _startTimer(phase = 'work') {
    _stopTimer();

    let minutes;
    switch (phase) {
        case 'work':        minutes = _settings.workMinutes; break;
        case 'shortBreak':  minutes = _settings.shortBreakMinutes; break;
        case 'longBreak':   minutes = _settings.longBreakMinutes; break;
        default:            minutes = _settings.workMinutes; phase = 'work';
    }

    _state.phase = phase;
    _state.totalSeconds = minutes * 60;
    _state.secondsLeft = _state.totalSeconds;
    _state.isRunning = true;

    _timer = setInterval(() => {
        _state.secondsLeft--;
        _updateUI();

        if (_state.secondsLeft <= 0) {
            _onTimerComplete();
        }
    }, 1000);

    _showMiniTimer();
    _updateUI();
}

function _pauseTimer() {
    if (_timer) {
        clearInterval(_timer);
        _timer = null;
    }
    _state.isRunning = false;
    _updateUI();
}

function _resumeTimer() {
    if (_state.secondsLeft <= 0 || _state.phase === 'idle') return;

    _state.isRunning = true;
    _timer = setInterval(() => {
        _state.secondsLeft--;
        _updateUI();

        if (_state.secondsLeft <= 0) {
            _onTimerComplete();
        }
    }, 1000);
    _updateUI();
}

function _stopTimer() {
    if (_timer) {
        clearInterval(_timer);
        _timer = null;
    }
    _state.phase = 'idle';
    _state.secondsLeft = 0;
    _state.totalSeconds = 0;
    _state.isRunning = false;
    _hideMiniTimer();
    _updateUI();
}

function _onTimerComplete() {
    _stopTimer();

    if (_settings.soundEnabled) {
        _playNotificationSound();
    }

    // Track completed sessions
    if (_state.phase === 'work' || _state.secondsLeft <= 0) {
        _state.sessionsCompleted++;
        _saveSession();
    }

    // Auto-start next phase
    const justFinishedWork = _state.sessionsCompleted > 0;
    if (justFinishedWork) {
        const isLongBreakTime = _state.sessionsCompleted % _settings.sessionsBeforeLongBreak === 0;
        const nextPhase = isLongBreakTime ? 'longBreak' : 'shortBreak';

        if (_settings.autoStartBreak) {
            _startTimer(nextPhase);
        } else {
            _state.phase = nextPhase;
            _state.secondsLeft = 0;
            _updateUI();
        }
    }

    _ctx?.emit('pomodoro:completed', {
        phase: _state.phase,
        sessionsCompleted: _state.sessionsCompleted,
    });
}

function _playNotificationSound() {
    try {
        const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(audioCtx.destination);

        oscillator.frequency.value = 800;
        oscillator.type = 'sine';
        gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 1);

        oscillator.start(audioCtx.currentTime);
        oscillator.stop(audioCtx.currentTime + 1);

        // Second beep
        setTimeout(() => {
            const osc2 = audioCtx.createOscillator();
            const gain2 = audioCtx.createGain();
            osc2.connect(gain2);
            gain2.connect(audioCtx.destination);
            osc2.frequency.value = 1000;
            osc2.type = 'sine';
            gain2.gain.setValueAtTime(0.3, audioCtx.currentTime);
            gain2.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.8);
            osc2.start(audioCtx.currentTime);
            osc2.stop(audioCtx.currentTime + 0.8);
        }, 400);
    } catch (e) {
        console.warn('[PomodoroTimer] Could not play sound:', e);
    }
}

// ─── Persistence ────────────────────────────────────────────────────────────

function _saveSettings() {
    try {
        localStorage.setItem('pomodoro-settings', JSON.stringify(_settings));
    } catch (e) { /* ignore */ }
}

function _saveSession() {
    try {
        const history = JSON.parse(localStorage.getItem('pomodoro-history') || '[]');
        history.push({
            date: new Date().toISOString(),
            duration: _settings.workMinutes,
            sessionsCompleted: _state.sessionsCompleted,
        });
        // Keep last 100 sessions
        if (history.length > 100) history.splice(0, history.length - 100);
        localStorage.setItem('pomodoro-history', JSON.stringify(history));
    } catch (e) { /* ignore */ }
}

function _getHistory() {
    try {
        return JSON.parse(localStorage.getItem('pomodoro-history') || '[]');
    } catch (e) {
        return [];
    }
}

function _getTodayStats() {
    const today = new Date().toDateString();
    const history = _getHistory();
    const todaySessions = history.filter(s => new Date(s.date).toDateString() === today);
    return {
        sessions: todaySessions.length,
        totalMinutes: todaySessions.reduce((sum, s) => sum + s.duration, 0),
    };
}

// ─── UI: Mini Timer ─────────────────────────────────────────────────────────

function _createMiniTimer() {
    _miniTimerEl = document.createElement('div');
    _miniTimerEl.className = 'pomodoro-mini-timer';
    _miniTimerEl.style.display = 'none';
    _miniTimerEl.innerHTML = `
        <div class="pomodoro-mini-phase"></div>
        <div class="pomodoro-mini-time">00:00</div>
        <div class="pomodoro-mini-progress">
            <div class="pomodoro-mini-progress-bar"></div>
        </div>
    `;
    _miniTimerEl.addEventListener('click', _toggleModal);
    document.body.appendChild(_miniTimerEl);
}

function _showMiniTimer() {
    if (_miniTimerEl) _miniTimerEl.style.display = 'flex';
}

function _hideMiniTimer() {
    if (_miniTimerEl) _miniTimerEl.style.display = 'none';
}

// ─── UI: Modal ──────────────────────────────────────────────────────────────

function _createModal() {
    _modalEl = document.createElement('div');
    _modalEl.className = 'pomodoro-modal-overlay';
    _modalEl.style.display = 'none';
    _modalEl.innerHTML = `
        <div class="pomodoro-modal">
            <div class="pomodoro-modal-header">
                <h2><i class="fa fa-clock-o"></i> Pomodoro Timer</h2>
                <button class="pomodoro-close-btn" title="Close">&times;</button>
            </div>

            <div class="pomodoro-modal-body">
                <!-- Timer Display -->
                <div class="pomodoro-timer-display">
                    <div class="pomodoro-phase-label">Ready</div>
                    <div class="pomodoro-time-ring">
                        <svg viewBox="0 0 120 120">
                            <circle class="pomodoro-ring-bg" cx="60" cy="60" r="54" />
                            <circle class="pomodoro-ring-progress" cx="60" cy="60" r="54" 
                                    stroke-dasharray="339.292" stroke-dashoffset="0" />
                        </svg>
                        <div class="pomodoro-time-text">25:00</div>
                    </div>
                    <div class="pomodoro-session-dots"></div>
                </div>

                <!-- Controls -->
                <div class="pomodoro-controls">
                    <button class="pomodoro-btn pomodoro-btn-work" data-action="work">
                        <i class="fa fa-play"></i> Focus
                    </button>
                    <button class="pomodoro-btn pomodoro-btn-pause" data-action="pause" style="display:none">
                        <i class="fa fa-pause"></i> Pause
                    </button>
                    <button class="pomodoro-btn pomodoro-btn-resume" data-action="resume" style="display:none">
                        <i class="fa fa-play"></i> Resume
                    </button>
                    <button class="pomodoro-btn pomodoro-btn-short" data-action="shortBreak">
                        <i class="fa fa-coffee"></i> Short Break
                    </button>
                    <button class="pomodoro-btn pomodoro-btn-long" data-action="longBreak">
                        <i class="fa fa-bed"></i> Long Break
                    </button>
                    <button class="pomodoro-btn pomodoro-btn-stop" data-action="stop" style="display:none">
                        <i class="fa fa-stop"></i> Stop
                    </button>
                </div>

                <!-- Today's Stats -->
                <div class="pomodoro-stats">
                    <div class="pomodoro-stat">
                        <span class="pomodoro-stat-value" data-stat="sessions">0</span>
                        <span class="pomodoro-stat-label">Sessions Today</span>
                    </div>
                    <div class="pomodoro-stat">
                        <span class="pomodoro-stat-value" data-stat="minutes">0</span>
                        <span class="pomodoro-stat-label">Minutes Focused</span>
                    </div>
                </div>

                <!-- Settings (collapsed by default) -->
                <details class="pomodoro-settings">
                    <summary><i class="fa fa-cog"></i> Settings</summary>
                    <div class="pomodoro-settings-grid">
                        <label>Work (min)
                            <input type="number" data-setting="workMinutes" min="1" max="120" value="25">
                        </label>
                        <label>Short Break (min)
                            <input type="number" data-setting="shortBreakMinutes" min="1" max="30" value="5">
                        </label>
                        <label>Long Break (min)
                            <input type="number" data-setting="longBreakMinutes" min="1" max="60" value="15">
                        </label>
                        <label>Sessions before long break
                            <input type="number" data-setting="sessionsBeforeLongBreak" min="1" max="10" value="4">
                        </label>
                        <label class="pomodoro-checkbox">
                            <input type="checkbox" data-setting="autoStartBreak" checked>
                            Auto-start breaks
                        </label>
                        <label class="pomodoro-checkbox">
                            <input type="checkbox" data-setting="soundEnabled" checked>
                            Sound notification
                        </label>
                    </div>
                </details>
            </div>
        </div>
    `;

    // Event delegation
    _modalEl.addEventListener('click', (e) => {
        // Close on overlay click
        if (e.target === _modalEl) {
            _hideModal();
            return;
        }

        // Close button
        if (e.target.closest('.pomodoro-close-btn')) {
            _hideModal();
            return;
        }

        // Action buttons
        const actionBtn = e.target.closest('[data-action]');
        if (actionBtn) {
            const action = actionBtn.dataset.action;
            switch (action) {
                case 'work':       _startTimer('work'); break;
                case 'shortBreak': _startTimer('shortBreak'); break;
                case 'longBreak':  _startTimer('longBreak'); break;
                case 'pause':      _pauseTimer(); break;
                case 'resume':     _resumeTimer(); break;
                case 'stop':       _stopTimer(); break;
            }
        }
    });

    // Settings inputs
    _modalEl.querySelectorAll('[data-setting]').forEach(input => {
        const key = input.dataset.setting;
        // Set initial values from settings
        if (input.type === 'checkbox') {
            input.checked = _settings[key];
        } else {
            input.value = _settings[key];
        }

        input.addEventListener('change', () => {
            if (input.type === 'checkbox') {
                _settings[key] = input.checked;
            } else {
                _settings[key] = parseInt(input.value, 10) || DEFAULT_SETTINGS[key];
            }
            _saveSettings();
            _updateUI();
        });
    });

    document.body.appendChild(_modalEl);
}

function _toggleModal() {
    if (_modalEl?.style.display === 'none') {
        _showModal();
    } else {
        _hideModal();
    }
}

function _showModal() {
    if (_modalEl) {
        _modalEl.style.display = 'flex';
        _updateUI();
    }
}

function _hideModal() {
    if (_modalEl) {
        _modalEl.style.display = 'none';
    }
}

// ─── UI: Update ─────────────────────────────────────────────────────────────

function _updateUI() {
    _updateTimerDisplay();
    _updateMiniTimer();
    _updateControls();
    _updateStats();
}

function _updateTimerDisplay() {
    if (!_modalEl) return;

    const timeText = _modalEl.querySelector('.pomodoro-time-text');
    const phaseLabel = _modalEl.querySelector('.pomodoro-phase-label');
    const ringProgress = _modalEl.querySelector('.pomodoro-ring-progress');
    const sessionDots = _modalEl.querySelector('.pomodoro-session-dots');

    // Time
    const mins = Math.floor(_state.secondsLeft / 60);
    const secs = _state.secondsLeft % 60;
    const timeStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

    if (timeText) timeText.textContent = timeStr;

    // Phase label
    const phaseLabels = {
        idle: 'Ready',
        work: '🎯 Focus Time',
        shortBreak: '☕ Short Break',
        longBreak: '🛋️ Long Break',
    };
    if (phaseLabel) phaseLabel.textContent = phaseLabels[_state.phase] || 'Ready';

    // Ring progress
    if (ringProgress) {
        const circumference = 2 * Math.PI * 54; // r=54
        const progress = _state.totalSeconds > 0
            ? (_state.totalSeconds - _state.secondsLeft) / _state.totalSeconds
            : 0;
        ringProgress.style.strokeDashoffset = circumference * (1 - progress);
    }

    // Session dots
    if (sessionDots) {
        const total = _settings.sessionsBeforeLongBreak;
        const completed = _state.sessionsCompleted % total;
        let dots = '';
        for (let i = 0; i < total; i++) {
            dots += `<span class="pomodoro-dot ${i < completed ? 'completed' : ''}"></span>`;
        }
        sessionDots.innerHTML = dots;
    }

    // Color theme based on phase
    const modal = _modalEl.querySelector('.pomodoro-modal');
    if (modal) {
        modal.dataset.phase = _state.phase;
    }

    // Show idle time when not running
    if (_state.phase === 'idle' && timeText) {
        timeText.textContent = `${String(_settings.workMinutes).padStart(2, '0')}:00`;
    }
}

function _updateMiniTimer() {
    if (!_miniTimerEl) return;

    const phaseEl = _miniTimerEl.querySelector('.pomodoro-mini-phase');
    const timeEl = _miniTimerEl.querySelector('.pomodoro-mini-time');
    const barEl = _miniTimerEl.querySelector('.pomodoro-mini-progress-bar');

    const mins = Math.floor(_state.secondsLeft / 60);
    const secs = _state.secondsLeft % 60;

    if (timeEl) timeEl.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

    const phaseEmojis = { work: '🎯', shortBreak: '☕', longBreak: '🛋️' };
    if (phaseEl) phaseEl.textContent = phaseEmojis[_state.phase] || '';

    if (barEl && _state.totalSeconds > 0) {
        const pct = ((_state.totalSeconds - _state.secondsLeft) / _state.totalSeconds) * 100;
        barEl.style.width = `${pct}%`;
    }
}

function _updateControls() {
    if (!_modalEl) return;

    const workBtn = _modalEl.querySelector('[data-action="work"]');
    const pauseBtn = _modalEl.querySelector('[data-action="pause"]');
    const resumeBtn = _modalEl.querySelector('[data-action="resume"]');
    const stopBtn = _modalEl.querySelector('[data-action="stop"]');
    const shortBtn = _modalEl.querySelector('[data-action="shortBreak"]');
    const longBtn = _modalEl.querySelector('[data-action="longBreak"]');

    const isIdle = _state.phase === 'idle';
    const isRunning = _state.isRunning;
    const isPaused = !isIdle && !isRunning && _state.secondsLeft > 0;

    if (workBtn)   workBtn.style.display   = isIdle ? '' : 'none';
    if (shortBtn)  shortBtn.style.display  = isIdle ? '' : 'none';
    if (longBtn)   longBtn.style.display   = isIdle ? '' : 'none';
    if (pauseBtn)  pauseBtn.style.display  = isRunning ? '' : 'none';
    if (resumeBtn) resumeBtn.style.display = isPaused ? '' : 'none';
    if (stopBtn)   stopBtn.style.display   = (!isIdle) ? '' : 'none';
}

function _updateStats() {
    if (!_modalEl) return;

    const stats = _getTodayStats();
    const sessionsEl = _modalEl.querySelector('[data-stat="sessions"]');
    const minutesEl = _modalEl.querySelector('[data-stat="minutes"]');

    if (sessionsEl) sessionsEl.textContent = stats.sessions;
    if (minutesEl) minutesEl.textContent = stats.totalMinutes;
}

// ─── Styles ─────────────────────────────────────────────────────────────────

function _injectStyles() {
    _styleEl = document.createElement('style');
    _styleEl.id = 'pomodoro-timer-styles';
    _styleEl.textContent = `
        /* ── Mini Timer (floating) ── */
        .pomodoro-mini-timer {
            position: fixed;
            bottom: 20px;
            right: 20px;
            z-index: 9998;
            display: flex;
            align-items: center;
            gap: 8px;
            padding: 8px 14px;
            background: var(--card-bg, #1a1a2e);
            border: 1px solid var(--accent, #7c3aed);
            border-radius: 30px;
            cursor: pointer;
            box-shadow: 0 4px 20px rgba(124, 58, 237, 0.3);
            transition: transform 0.2s, box-shadow 0.2s;
            font-family: inherit;
            color: var(--text-primary, #e2e8f0);
        }
        .pomodoro-mini-timer:hover {
            transform: translateY(-2px);
            box-shadow: 0 6px 25px rgba(124, 58, 237, 0.4);
        }
        .pomodoro-mini-phase { font-size: 16px; }
        .pomodoro-mini-time {
            font-size: 14px;
            font-weight: 700;
            font-variant-numeric: tabular-nums;
            letter-spacing: 0.5px;
        }
        .pomodoro-mini-progress {
            width: 40px;
            height: 4px;
            background: rgba(255,255,255,0.1);
            border-radius: 2px;
            overflow: hidden;
        }
        .pomodoro-mini-progress-bar {
            height: 100%;
            width: 0%;
            background: var(--accent, #7c3aed);
            border-radius: 2px;
            transition: width 1s linear;
        }

        /* ── Modal Overlay ── */
        .pomodoro-modal-overlay {
            position: fixed;
            inset: 0;
            z-index: 15001;
            display: flex;
            align-items: center;
            justify-content: center;
            background: rgba(0, 0, 0, 0.6);
            backdrop-filter: blur(4px);
            animation: pomodoro-fadeIn 0.2s ease;
        }
        @keyframes pomodoro-fadeIn {
            from { opacity: 0; }
            to { opacity: 1; }
        }

        .pomodoro-modal {
            background: var(--card-bg, #1e1e2e);
            border: 1px solid var(--border-color, rgba(255,255,255,0.1));
            border-radius: 16px;
            width: 380px;
            max-width: 95vw;
            max-height: 90vh;
            overflow-y: auto;
            box-shadow: 0 20px 60px rgba(0,0,0,0.5);
            animation: pomodoro-scaleIn 0.25s ease;
        }
        @keyframes pomodoro-scaleIn {
            from { transform: scale(0.9); opacity: 0; }
            to { transform: scale(1); opacity: 1; }
        }

        /* Phase color themes */
        .pomodoro-modal[data-phase="work"] { border-color: #ef4444; }
        .pomodoro-modal[data-phase="shortBreak"] { border-color: #22c55e; }
        .pomodoro-modal[data-phase="longBreak"] { border-color: #3b82f6; }

        .pomodoro-modal-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 16px 20px;
            border-bottom: 1px solid var(--border-color, rgba(255,255,255,0.08));
        }
        .pomodoro-modal-header h2 {
            margin: 0;
            font-size: 18px;
            font-weight: 600;
            color: var(--text-primary, #e2e8f0);
        }
        .pomodoro-modal-header h2 i { margin-right: 8px; opacity: 0.7; }
        .pomodoro-close-btn {
            background: none;
            border: none;
            color: var(--text-secondary, #94a3b8);
            font-size: 24px;
            cursor: pointer;
            padding: 4px 8px;
            border-radius: 6px;
            transition: background 0.15s;
        }
        .pomodoro-close-btn:hover { background: rgba(255,255,255,0.1); }

        .pomodoro-modal-body { padding: 20px; }

        /* ── Timer Display ── */
        .pomodoro-timer-display {
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 12px;
            margin-bottom: 20px;
        }
        .pomodoro-phase-label {
            font-size: 15px;
            font-weight: 600;
            color: var(--text-secondary, #94a3b8);
            text-transform: uppercase;
            letter-spacing: 1px;
        }
        .pomodoro-time-ring {
            position: relative;
            width: 160px;
            height: 160px;
        }
        .pomodoro-time-ring svg {
            width: 100%;
            height: 100%;
            transform: rotate(-90deg);
        }
        .pomodoro-ring-bg {
            fill: none;
            stroke: rgba(255,255,255,0.05);
            stroke-width: 6;
        }
        .pomodoro-ring-progress {
            fill: none;
            stroke: var(--accent, #7c3aed);
            stroke-width: 6;
            stroke-linecap: round;
            transition: stroke-dashoffset 1s linear;
        }
        .pomodoro-modal[data-phase="work"] .pomodoro-ring-progress { stroke: #ef4444; }
        .pomodoro-modal[data-phase="shortBreak"] .pomodoro-ring-progress { stroke: #22c55e; }
        .pomodoro-modal[data-phase="longBreak"] .pomodoro-ring-progress { stroke: #3b82f6; }

        .pomodoro-time-text {
            position: absolute;
            inset: 0;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 36px;
            font-weight: 700;
            font-variant-numeric: tabular-nums;
            color: var(--text-primary, #e2e8f0);
            letter-spacing: 2px;
        }
        .pomodoro-session-dots {
            display: flex;
            gap: 6px;
        }
        .pomodoro-dot {
            width: 10px;
            height: 10px;
            border-radius: 50%;
            background: rgba(255,255,255,0.1);
            transition: background 0.3s;
        }
        .pomodoro-dot.completed {
            background: var(--accent, #7c3aed);
        }

        /* ── Controls ── */
        .pomodoro-controls {
            display: flex;
            flex-wrap: wrap;
            gap: 8px;
            justify-content: center;
            margin-bottom: 20px;
        }
        .pomodoro-btn {
            padding: 10px 18px;
            border: 1px solid var(--border-color, rgba(255,255,255,0.1));
            border-radius: 10px;
            background: rgba(255,255,255,0.05);
            color: var(--text-primary, #e2e8f0);
            font-size: 14px;
            font-weight: 500;
            cursor: pointer;
            transition: all 0.15s;
        }
        .pomodoro-btn:hover { background: rgba(255,255,255,0.1); }
        .pomodoro-btn i { margin-right: 6px; }
        .pomodoro-btn-work { border-color: #ef4444; color: #ef4444; }
        .pomodoro-btn-work:hover { background: rgba(239,68,68,0.15); }
        .pomodoro-btn-pause { border-color: #f59e0b; color: #f59e0b; }
        .pomodoro-btn-resume { border-color: #22c55e; color: #22c55e; }
        .pomodoro-btn-stop { border-color: #64748b; color: #64748b; }
        .pomodoro-btn-short { border-color: #22c55e; color: #22c55e; }
        .pomodoro-btn-long { border-color: #3b82f6; color: #3b82f6; }

        /* ── Stats ── */
        .pomodoro-stats {
            display: flex;
            gap: 16px;
            justify-content: center;
            margin-bottom: 16px;
        }
        .pomodoro-stat {
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 4px;
            padding: 12px 20px;
            background: rgba(255,255,255,0.03);
            border-radius: 10px;
            border: 1px solid var(--border-color, rgba(255,255,255,0.06));
        }
        .pomodoro-stat-value {
            font-size: 24px;
            font-weight: 700;
            color: var(--accent, #7c3aed);
        }
        .pomodoro-stat-label {
            font-size: 11px;
            color: var(--text-secondary, #94a3b8);
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }

        /* ── Settings ── */
        .pomodoro-settings {
            border: 1px solid var(--border-color, rgba(255,255,255,0.06));
            border-radius: 10px;
            padding: 0;
        }
        .pomodoro-settings summary {
            padding: 10px 14px;
            cursor: pointer;
            font-size: 13px;
            color: var(--text-secondary, #94a3b8);
            user-select: none;
        }
        .pomodoro-settings summary i { margin-right: 6px; }
        .pomodoro-settings-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 10px;
            padding: 10px 14px 14px;
        }
        .pomodoro-settings-grid label {
            display: flex;
            flex-direction: column;
            gap: 4px;
            font-size: 12px;
            color: var(--text-secondary, #94a3b8);
        }
        .pomodoro-settings-grid input[type="number"] {
            padding: 6px 10px;
            border: 1px solid var(--border-color, rgba(255,255,255,0.1));
            border-radius: 6px;
            background: rgba(255,255,255,0.05);
            color: var(--text-primary, #e2e8f0);
            font-size: 14px;
            width: 100%;
        }
        .pomodoro-checkbox {
            flex-direction: row !important;
            align-items: center !important;
            gap: 8px !important;
            grid-column: span 2;
        }
        .pomodoro-checkbox input[type="checkbox"] {
            width: 16px;
            height: 16px;
            accent-color: var(--accent, #7c3aed);
        }
    `;
    document.head.appendChild(_styleEl);
}
