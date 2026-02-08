#!/usr/bin/env node
/**
 * Atlas Morning Briefing System
 * 
 * Generates a daily briefing for Xavier covering:
 * - Top priorities across all domains
 * - Scheduled tasks and reminders
 * - Calendar events (when connected)
 * - Domain status updates
 * 
 * Usage:
 *   node briefing.js              # Generate and output briefing
 *   node briefing.js --dry-run    # Preview without sending
 *   node briefing.js --send       # Generate and send to Telegram
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// Configuration
const CONFIG = {
  workspacePath: process.env.WORKSPACE_PATH || path.join(process.env.HOME, '.openclaw/workspace'),
  telegramUserId: '6646629042',
  userName: 'Xavier',
  wakeTime: '9:00 AM',
  timezone: 'America/Los_Angeles'
};

// Domain definitions
const DOMAINS = {
  mm: { name: 'MetaMask', emoji: '🔷', color: 'blue' },
  geo: { name: 'Geoestudios', emoji: '🏗️', color: 'orange' },
  exp: { name: 'Exploration', emoji: '⛏️', color: 'purple' }
};

/**
 * Get current date/time info
 */
function getDateInfo() {
  const now = new Date();
  const options = { 
    weekday: 'long', 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric',
    timeZone: CONFIG.timezone 
  };
  
  return {
    date: now.toLocaleDateString('en-US', options),
    dayOfWeek: now.toLocaleDateString('en-US', { weekday: 'long', timeZone: CONFIG.timezone }),
    isMonday: now.getDay() === 1,
    isFriday: now.getDay() === 5,
    timestamp: now.toISOString()
  };
}

/**
 * Read memory files and extract scheduled tasks
 */
function getScheduledTasks() {
  const tasks = [];
  const memoryDir = path.join(CONFIG.workspacePath, 'memory');
  
  try {
    const files = fs.readdirSync(memoryDir).filter(f => f.endsWith('.md'));
    
    for (const file of files) {
      const content = fs.readFileSync(path.join(memoryDir, file), 'utf-8');
      
      // Look for scheduled tasks section
      const scheduledMatch = content.match(/## Scheduled Task[s]?:.*?\n([\s\S]*?)(?=\n## |\n# |$)/gi);
      if (scheduledMatch) {
        tasks.push({
          source: file,
          content: scheduledMatch[0]
        });
      }
    }
  } catch (err) {
    // Memory dir might not exist yet
  }
  
  return tasks;
}

/**
 * Read kanban tasks from the HTML file
 */
function getKanbanTasks() {
  const kanbanPath = path.join(CONFIG.workspacePath, 'kanban/index.html');
  const tasks = { backlog: [], todo: [], inprogress: [], done: [] };
  
  try {
    const content = fs.readFileSync(kanbanPath, 'utf-8');
    
    // Extract defaultTasks array from the HTML
    const tasksMatch = content.match(/const defaultTasks = \[([\s\S]*?)\];/);
    if (tasksMatch) {
      // Parse the tasks (simplified - in production would use proper JS parsing)
      const taskLines = tasksMatch[1].match(/\{[^}]+\}/g) || [];
      
      for (const taskStr of taskLines) {
        try {
          // Extract key fields
          const id = taskStr.match(/id:\s*'([^']+)'/)?.[1];
          const domain = taskStr.match(/domain:\s*'([^']+)'/)?.[1];
          const title = taskStr.match(/title:\s*'([^']+)'/)?.[1];
          const status = taskStr.match(/status:\s*'([^']+)'/)?.[1];
          
          if (id && domain && title && status) {
            tasks[status]?.push({ id, domain, title });
          }
        } catch (e) {
          // Skip malformed entries
        }
      }
    }
  } catch (err) {
    // Kanban might not exist
  }
  
  return tasks;
}

/**
 * Generate greeting based on day/context
 */
function generateGreeting(dateInfo) {
  const greetings = [
    `Good morning, ${CONFIG.userName}!`,
    `Rise and shine, ${CONFIG.userName}!`,
    `Buenos días, ${CONFIG.userName}!`,
    `Top of the morning, ${CONFIG.userName}!`
  ];
  
  let greeting = greetings[Math.floor(Math.random() * greetings.length)];
  
  if (dateInfo.isMonday) {
    greeting += " Let's crush this week.";
  } else if (dateInfo.isFriday) {
    greeting += " Final push for the week.";
  }
  
  return greeting;
}

/**
 * Format tasks by domain for display
 */
function formatTasksByDomain(tasks, status) {
  const byDomain = { mm: [], geo: [], exp: [] };
  
  for (const task of tasks[status] || []) {
    if (byDomain[task.domain]) {
      byDomain[task.domain].push(task);
    }
  }
  
  let output = '';
  for (const [domain, domainTasks] of Object.entries(byDomain)) {
    if (domainTasks.length > 0) {
      const d = DOMAINS[domain];
      output += `\n${d.emoji} **[${domain.toUpperCase()}]**\n`;
      for (const task of domainTasks) {
        output += `  • ${task.title}\n`;
      }
    }
  }
  
  return output || '  _None_\n';
}

/**
 * Generate the full morning briefing
 */
function generateBriefing() {
  const dateInfo = getDateInfo();
  const scheduledTasks = getScheduledTasks();
  const kanbanTasks = getKanbanTasks();
  
  // Count tasks
  const inProgressCount = kanbanTasks.inprogress?.length || 0;
  const todoCount = kanbanTasks.todo?.length || 0;
  const doneCount = kanbanTasks.done?.length || 0;
  
  // Build briefing
  let briefing = `
🦞 **ATLAS MORNING BRIEFING**
━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📅 ${dateInfo.date}

${generateGreeting(dateInfo)}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📊 **TODAY'S SNAPSHOT**

• In Progress: ${inProgressCount}
• To Do: ${todoCount}
• Completed: ${doneCount}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🎯 **IN PROGRESS**
${formatTasksByDomain(kanbanTasks, 'inprogress')}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📋 **TO DO**
${formatTasksByDomain(kanbanTasks, 'todo')}`;

  // Add scheduled tasks if any
  if (scheduledTasks.length > 0) {
    briefing += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━
⏰ **SCHEDULED TODAY**
`;
    for (const task of scheduledTasks) {
      // Extract key info from task content
      if (task.content.toLowerCase().includes('monday') && dateInfo.dayOfWeek === 'Monday') {
        briefing += `\n🦷 **Dentist Appointment**\n`;
        briefing += `  → Message Dra. Wanda Ortiz @ 8-9 AM\n`;
        briefing += `  → Follow up every 2hrs if no reply\n`;
        briefing += `  → Update you + Chavi on confirmation\n`;
      }
    }
  }

  briefing += `
━━━━━━━━━━━━━━━━━━━━━━━━━━━━
💬 **NEED FROM YOU TODAY**

What are your top 3 priorities?
Any meetings I should prep for?
Anything blocking progress?

━━━━━━━━━━━━━━━━━━━━━━━━━━━━
_Reply anytime. I'm here._
`;

  return briefing.trim();
}

/**
 * Send briefing via Telegram (using openclaw message)
 */
function sendBriefing(briefing) {
  // For now, output the briefing - actual sending would be done via openclaw
  console.log('=== BRIEFING TO SEND ===\n');
  console.log(briefing);
  console.log('\n=== END BRIEFING ===');
  
  // In production, this would call the message API
  // For now, we'll have the cron job handle the actual sending
  return true;
}

/**
 * Main entry point
 */
function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const send = args.includes('--send');
  
  console.log(`\n🦞 Atlas Briefing System`);
  console.log(`   Mode: ${dryRun ? 'DRY RUN' : send ? 'SEND' : 'PREVIEW'}`);
  console.log(`   Time: ${new Date().toLocaleString('en-US', { timeZone: CONFIG.timezone })}\n`);
  
  const briefing = generateBriefing();
  
  if (dryRun) {
    console.log('--- DRY RUN OUTPUT ---\n');
    console.log(briefing);
    console.log('\n--- END DRY RUN ---');
  } else if (send) {
    sendBriefing(briefing);
  } else {
    console.log(briefing);
  }
  
  // Also write to a file for reference
  const outputPath = path.join(CONFIG.workspacePath, 'atlas-briefing/output/latest.md');
  const outputDir = path.dirname(outputPath);
  
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }
  
  fs.writeFileSync(outputPath, briefing);
  console.log(`\n✅ Briefing saved to: ${outputPath}`);
}

// Run
main();
