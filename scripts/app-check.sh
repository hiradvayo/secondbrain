#!/bin/sh
# Run on a CI machine with an Android emulator and a running server: join through the app, as a
# person would, and confirm the server has the new account.
# Usage: app-check.sh <apk> <server folder>
set -eu
apk="$1"
server="$2"
app=com.hiradvayo.secondbrain

screen() { adb shell uiautomator dump /sdcard/ui.xml >/dev/null && adb shell cat /sdcard/ui.xml | tr '>' '\n'; }

# Taps the middle of the Nth node (default first) whose line matches a pattern. Waits for it.
tap() {
  pattern="$1"
  nth="${2:-1}"
  for _ in 1 2 3 4 5 6 7 8 9 10 11 12; do
    line=$(screen | grep -E "$pattern" | sed -n "${nth}p" || true)
    if [ -n "$line" ]; then
      set -- $(echo "$line" | sed 's/.*bounds="\[\([0-9]*\),\([0-9]*\)\]\[\([0-9]*\),\([0-9]*\)\]".*/\1 \2 \3 \4/')
      adb shell input tap $((($1 + $3) / 2)) $((($2 + $4) / 2))
      return 0
    fi
    sleep 5
  done
  echo "Not found on screen: $pattern"
  screen
  adb exec-out screencap -p >failed.png
  return 1
}

type_text() {
  adb shell "input text '$1'"
  adb shell input keyevent 111 # close the keyboard
  sleep 1
}

token=$(cd "$server" && docker compose exec -T backend python -m app.cli invite --admin | sed -n 's/.*#invite=//p')
test -n "$token"

adb install "$apk"
adb shell am start -W -n "$app/.MainActivity"

# 10.0.2.2 is how an Android emulator reaches the computer it runs on.
tap "resource-id=\"$app:id/address\""
type_text "http://10.0.2.2:8080/en/register#invite=$token"
tap "resource-id=\"$app:id/connect\""

tap 'class="android.widget.EditText"' 1
adb exec-out screencap -p >register.png
type_text "Phone"
tap 'class="android.widget.EditText"' 2
type_text "phone@example.com"
tap 'class="android.widget.EditText"' 3
type_text "$(od -An -N12 -tx1 /dev/urandom | tr -d ' \n')"
tap 'text="Create account"'
sleep 8
adb exec-out screencap -p >signed-in.png

count=$(cd "$server" && docker compose exec -T db psql -U secondbrain -d secondbrain -Atc \
  "SELECT count(*) FROM sessions s JOIN users u ON u.id = s.user_id WHERE u.email = 'phone@example.com'")
test "$count" = 1
echo "The app registered and signed in."
