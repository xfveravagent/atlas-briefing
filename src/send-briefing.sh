#!/bin/bash
# Atlas Morning Briefing - Send Script
# 
# This script generates the morning briefing and sends it via Telegram
# Designed to be triggered by OpenClaw cron at 9 AM PST
#
# Usage: ./send-briefing.sh

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
WORKSPACE="${HOME}/.openclaw/workspace"
OUTPUT_FILE="${WORKSPACE}/atlas-briefing/output/latest.md"

echo "🦞 Atlas Morning Briefing - $(date)"
echo "=================================="

# Generate the briefing
cd "${SCRIPT_DIR}/.."
node src/briefing.js

# Check if briefing was generated
if [ ! -f "${OUTPUT_FILE}" ]; then
    echo "❌ Error: Briefing file not found at ${OUTPUT_FILE}"
    exit 1
fi

echo "✅ Briefing generated successfully"
echo ""
echo "To send via Telegram, the OpenClaw heartbeat should read this file"
echo "and send it using the message tool."
echo ""
echo "Briefing content:"
echo "----------------------------------------"
cat "${OUTPUT_FILE}"
echo "----------------------------------------"
