# Pomodoro Focus Timer

A Pomodoro technique timer plugin for ATLAS Face.

## Features

- **25/5/15 work/break cycles** — Classic Pomodoro timing with customizable durations
- **Session tracking** — Counts sessions and auto-triggers long breaks
- **Floating mini-timer** — Always visible in the corner while you study
- **Audio notifications** — Soft beep when a timer phase completes
- **Settings** — Customize all durations, auto-start behavior, and sound
- **Daily stats** — See today's sessions and total focused minutes
- **Session history** — Last 100 sessions saved locally

## Usage

1. Click the **Pomodoro** button in the sidebar (or the floating mini-timer)
2. Click **Focus** to start a 25-minute work session
3. When the timer ends, a short break automatically starts
4. After 4 work sessions, a long break begins
5. Track your daily progress in the stats section

## Settings

| Setting | Default | Description |
|---------|---------|-------------|
| Work duration | 25 min | Length of a focus session |
| Short break | 5 min | Break between work sessions |
| Long break | 15 min | Break after completing a set |
| Sessions before long break | 4 | Work sessions before a long break |
| Auto-start breaks | On | Automatically start break after work |
| Sound notification | On | Play audio when timer completes |

## API

Other plugins can interact with the Pomodoro Timer:

```javascript
const pomodoro = ctx.getPlugin('pomodoro-timer');

// Start a focus session
pomodoro.start('work');

// Stop the timer
pomodoro.stop();

// Get current state
const state = pomodoro.getState();
// { phase: 'work', secondsLeft: 1200, isRunning: true, sessionsCompleted: 2 }

// Update settings
pomodoro.setSettings({ workMinutes: 30 });
```

## Events

The plugin emits these events on the plugin bus:

- `pomodoro:completed` — Fired when a phase completes
  - `{ phase: 'work'|'shortBreak'|'longBreak', sessionsCompleted: number }`

## Screenshot

The timer displays a circular progress ring, phase-colored UI (red for work, green for short break, blue for long break), session dots, and daily stats.

## License

MIT
