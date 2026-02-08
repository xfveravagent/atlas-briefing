# Atlas Morning Briefing System

A daily briefing generator for Xavier that consolidates priorities, tasks, and scheduled items across all three business domains.

## Features

- **Daily Morning Briefing** — Delivered at 9 AM PST via Telegram
- **Domain-Organized Tasks** — [MM] MetaMask, [GEO] Geoestudios, [EXP] Exploration
- **Scheduled Task Tracking** — Pulls from memory files for time-sensitive items
- **Kanban Integration** — Reads task status from the Atlas Kanban board
- **Smart Greetings** — Context-aware messages (Monday motivation, Friday wrap-up)

## Usage

```bash
# Preview the briefing
node src/briefing.js

# Dry run (test mode)
node src/briefing.js --dry-run

# Generate and save
npm run briefing
```

## Output

The briefing includes:

1. **Date & Greeting** — Personalized based on day of week
2. **Today's Snapshot** — Quick count of in-progress, to-do, completed
3. **In Progress** — Active tasks organized by domain
4. **To Do** — Next up tasks organized by domain
5. **Scheduled Today** — Time-sensitive items (appointments, follow-ups)
6. **Need From You** — Prompts for priorities and blockers

## Integration with OpenClaw

The briefing is designed to be triggered by OpenClaw's heartbeat/cron system:

1. At 9 AM PST, the cron triggers `send-briefing.sh`
2. The script generates the briefing and saves to `output/latest.md`
3. The heartbeat reads the file and sends via Telegram

### HEARTBEAT.md Addition

```markdown
## Daily — 9:00 AM (Morning Brief)
- [ ] Run atlas-briefing: `node ~/.openclaw/workspace/atlas-briefing/src/briefing.js`
- [ ] Send output to Xavier via Telegram
- [ ] Ask for today's priorities
```

## File Structure

```
atlas-briefing/
├── README.md
├── package.json
├── src/
│   ├── briefing.js      # Main briefing generator
│   └── send-briefing.sh # Shell script for cron
└── output/
    └── latest.md        # Most recent generated briefing
```

## Configuration

Edit the `CONFIG` object in `src/briefing.js`:

```javascript
const CONFIG = {
  workspacePath: '~/.openclaw/workspace',
  telegramUserId: '6646629042',
  userName: 'Xavier',
  wakeTime: '9:00 AM',
  timezone: 'America/Los_Angeles'
};
```

## Future Enhancements

- [ ] Google Calendar integration (pending OAuth setup)
- [ ] Email summary inclusion (pending gog auth)
- [ ] WhatsApp message queue status
- [ ] Weekly summary mode (Mondays)
- [ ] Custom priority prompts based on context
- [ ] Metrics/analytics tracking

---

Built with 🦞 by Atlas | Chief of Staff
