#!/usr/bin/env bash
# =============================================================
# Satya Setu — One-Command Local Stack Launcher
# Delegates to manage.py runserver
# =============================================================

set -e

TARGET_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
if [ -f "$TARGET_DIR/manage.py" ]; then
    MANAGE_SCRIPT="$TARGET_DIR/manage.py"
elif [ -f "$TARGET_DIR/../manage.py" ]; then
    MANAGE_SCRIPT="$(cd "$TARGET_DIR/.." && pwd)/manage.py"
else
    MANAGE_SCRIPT="/home/jenil/SatyaPrakash/Satya-Setu/manage.py"
fi

PYTHON_BIN="python3"
if command -v python &>/dev/null; then
    PYTHON_BIN="python"
fi

exec "$PYTHON_BIN" "$MANAGE_SCRIPT" runserver "$@"
