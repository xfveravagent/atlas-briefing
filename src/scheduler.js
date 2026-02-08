#!/usr/bin/env node
/**
 * Atlas Task Scheduler
 * 
 * Manages scheduled tasks with specific trigger times.
 * Reads from a JSON file and executes tasks when due.
 * 
 * Usage:
 *   node scheduler.js check    # Check what's due now
 *   node scheduler.js list     # List all scheduled tasks
 *   node scheduler.js add      # Add a new scheduled task (interactive)
 */

const fs = require('fs');
const path = require('path');

const WORKSPACE = process.env.HOME + '/.openclaw/workspace';
const SCHEDULE_FILE = path.join(WORKSPACE, 'atlas-briefing/data/scheduled-tasks.json');

// Ensure data directory exists
const dataDir = path.dirname(SCHEDULE_FILE);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// Default scheduled tasks
const DEFAULT_TASKS = [
  {
    id: 'dentist-2026-02-10',
    name: 'Dentist Appointment Request',
    description: 'WhatsApp Dra. Wanda Ortiz for urgent appointment',
    triggerDate: '2026-02-10',
    triggerTime: '08:30',
    timezone: 'America/Los_Angeles',
    action: {
      type: 'whatsapp',
      to: '+17872741741',
      message: 'Buenos días, soy Xavier Vera. Necesito una cita urgente lo antes posible — me duelen mucho las muelas. ¿Tienen disponibilidad hoy o mañana? Gracias.',
      language: 'es'
    },
    followUp: {
      enabled: true,
      intervalHours: 2,
      maxAttempts: 4,
      escalate: true,
      notifyOnComplete: ['+12179049442'] // Chavi
    },
    onSuccess: {
      createCalendarEvent: true,
      inviteEmail: 'xfverav@gmail.com',
      notify: ['xavier', 'chavi']
    },
    status: 'pending',
    attempts: 0,
    createdAt: '2026-02-07T18:44:00-08:00'
  }
];

/**
 * Load scheduled tasks from file
 */
function loadTasks() {
  try {
    if (fs.existsSync(SCHEDULE_FILE)) {
      return JSON.parse(fs.readFileSync(SCHEDULE_FILE, 'utf-8'));
    }
  } catch (err) {
    console.error('Error loading tasks:', err.message);
  }
  
  // Return defaults and save them
  saveTasks(DEFAULT_TASKS);
  return DEFAULT_TASKS;
}

/**
 * Save tasks to file
 */
function saveTasks(tasks) {
  fs.writeFileSync(SCHEDULE_FILE, JSON.stringify(tasks, null, 2));
}

/**
 * Check if a task is due now
 */
function isTaskDue(task) {
  const now = new Date();
  const taskDate = new Date(`${task.triggerDate}T${task.triggerTime}:00`);
  
  // Task is due if current time >= trigger time and status is pending
  return task.status === 'pending' && now >= taskDate;
}

/**
 * Check if follow-up is due
 */
function isFollowUpDue(task) {
  if (!task.followUp?.enabled || task.status !== 'awaiting_reply') {
    return false;
  }
  
  if (task.attempts >= task.followUp.maxAttempts) {
    return false;
  }
  
  const lastAttempt = new Date(task.lastAttemptAt);
  const nextAttempt = new Date(lastAttempt.getTime() + task.followUp.intervalHours * 60 * 60 * 1000);
  
  return new Date() >= nextAttempt;
}

/**
 * Format task for display
 */
function formatTask(task) {
  const statusEmoji = {
    pending: '⏳',
    awaiting_reply: '📤',
    completed: '✅',
    failed: '❌'
  };
  
  return `${statusEmoji[task.status] || '❓'} ${task.name}
   ID: ${task.id}
   Trigger: ${task.triggerDate} @ ${task.triggerTime}
   Status: ${task.status}
   Attempts: ${task.attempts}/${task.followUp?.maxAttempts || 1}
   Action: ${task.action.type} → ${task.action.to}`;
}

/**
 * Get escalation message based on attempt number
 */
function getEscalationMessage(task) {
  const baseMessage = task.action.message;
  const attempt = task.attempts + 1;
  
  if (!task.followUp.escalate) {
    return baseMessage;
  }
  
  const escalations = [
    '', // First attempt - original message
    '\n\nPor favor, es bastante urgente. Agradezco su pronta respuesta.',
    '\n\n⚠️ El dolor es muy fuerte. Necesito atención lo antes posible.',
    '\n\n🚨 URGENTE: El dolor es insoportable. Por favor responda o indíqueme si debo buscar otra clínica.'
  ];
  
  return baseMessage + (escalations[attempt] || escalations[escalations.length - 1]);
}

/**
 * Main command handler
 */
function main() {
  const command = process.argv[2] || 'check';
  const tasks = loadTasks();
  
  console.log(`\n🗓️  Atlas Task Scheduler`);
  console.log(`   Command: ${command}`);
  console.log(`   Time: ${new Date().toLocaleString()}\n`);
  
  switch (command) {
    case 'check':
      console.log('Checking for due tasks...\n');
      
      let hasDue = false;
      for (const task of tasks) {
        if (isTaskDue(task)) {
          hasDue = true;
          console.log(`🔔 TASK DUE: ${task.name}`);
          console.log(`   Action: ${task.action.type}`);
          console.log(`   To: ${task.action.to}`);
          console.log(`   Message: ${task.action.message.substring(0, 50)}...`);
          console.log('');
        } else if (isFollowUpDue(task)) {
          hasDue = true;
          const msg = getEscalationMessage(task);
          console.log(`🔄 FOLLOW-UP DUE: ${task.name}`);
          console.log(`   Attempt: ${task.attempts + 1}/${task.followUp.maxAttempts}`);
          console.log(`   Message: ${msg.substring(0, 50)}...`);
          console.log('');
        }
      }
      
      if (!hasDue) {
        console.log('No tasks due right now. ✨');
      }
      break;
      
    case 'list':
      console.log('Scheduled Tasks:\n');
      for (const task of tasks) {
        console.log(formatTask(task));
        console.log('');
      }
      break;
      
    case 'pending':
      console.log('Pending Tasks:\n');
      const pending = tasks.filter(t => t.status === 'pending' || t.status === 'awaiting_reply');
      if (pending.length === 0) {
        console.log('No pending tasks. ✨');
      } else {
        for (const task of pending) {
          console.log(formatTask(task));
          console.log('');
        }
      }
      break;
      
    default:
      console.log(`Unknown command: ${command}`);
      console.log('Available commands: check, list, pending');
  }
}

// Export for use as module
module.exports = { loadTasks, saveTasks, isTaskDue, isFollowUpDue, getEscalationMessage };

// Run if called directly
if (require.main === module) {
  main();
}
