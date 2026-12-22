#!/usr/bin/env bash
# Emulator smoke test: install, feed bank SMS, open the app, export PDF and Excel.
set -u
APK=app/build/outputs/apk/full/debug/app-full-debug.apk
PKG=ir.tankhah.app
fail=0
ok() { echo "PASS: $*"; }
bad() { echo "FAIL: $*"; fail=1; }

adb wait-for-device
adb shell 'while [ "$(getprop sys.boot_completed)" != "1" ]; do sleep 2; done'
adb install -r "$APK" || { echo "FAIL: install"; exit 1; }
for p in RECEIVE_SMS READ_SMS POST_NOTIFICATIONS; do adb shell pm grant $PKG android.permission.$p || true; done

# Configure the bank sender (as the Settings screen would).
adb shell "run-as $PKG sh -c 'mkdir -p shared_prefs && cat > shared_prefs/tankhah.xml'" <<'EOF'
<?xml version='1.0' encoding='utf-8' standalone='yes' ?>
<map>
    <string name="senders">98700070</string>
    <boolean name="smsAuto" value="true" />
    <boolean name="smsInRial" value="true" />
    <string name="holder">واحد آزمایشی</string>
</map>
EOF
adb logcat -c
# Open once (a freshly installed app gets no broadcasts until it is opened), then leave it.
adb shell am start -W -n $PKG/.MainActivity >/dev/null; sleep 4
adb shell input keyevent KEYCODE_HOME; sleep 2

# A deposit and an expense from the bank, and one message from someone else that must be ignored.
adb emu sms send 98700070 "بانک ملت واریز:+50,000,000 مانده:52,000,000"; sleep 4
adb emu sms send 98700070 "خرید مبلغ:2,500,000 مانده:49,500,000"; sleep 4
adb emu sms send 09121234567 "برداشت:9,990,000 مانده:1"; sleep 6

adb logcat -d -s TankhahSms
adb shell am start -W -n $PKG/.MainActivity >/dev/null; sleep 5
dump() { adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1; adb shell cat /sdcard/ui.xml; }
UI=$(dump)
echo "---- visible texts ----"
echo "$UI" | grep -o 'text="[^"]*"' | grep -v 'text=""' | head -60
echo "-----------------------"
echo "$UI" | grep -q '۴٬۷۵۰٬۰۰۰' && ok "balance 4,750,000 Toman from 2 bank SMS (rial converted)" || bad "balance from SMS"
echo "$UI" | grep -q '۹۹۹٬۰۰۰' && bad "SMS from another sender was read" || ok "SMS from another sender ignored"
echo "$UI" | grep -q 'خرید با کارت (پیامک)' && ok "expense row from SMS" || bad "expense row from SMS"
echo "$UI" | grep -q 'مانده طبق آخرین پیامک بانک' && ok "bank balance line" || bad "bank balance line"

tap() { # tap the node whose text or content-desc equals $1
  local b
  b=$(dump | tr '>' '\n' | grep -E "(text|content-desc)=\"$1\"" | head -1 | grep -o 'bounds="[^"]*"' | grep -oE '[0-9]+' | tr '\n' ' ')
  if [ -z "$b" ]; then echo "no node: $1"; return 1; fi
  set -- $b
  adb shell input tap $(( ($1 + $3) / 2 )) $(( ($2 + $4) / 2 ))
}

tap "خروجی اکسل و پی‌دی‌اف" && sleep 2
tap "همه موارد"; sleep 1
tap "پی‌دی‌اف" && sleep 6
adb shell input keyevent KEYCODE_BACK; sleep 2
F=$(adb shell "run-as $PKG ls -l cache/exports" 2>&1); echo "$F"
echo "$F" | grep -q '\.pdf' && ok "PDF export written" || bad "PDF export"
tap "خروجی اکسل و پی‌دی‌اف" && sleep 2
tap "همه موارد"; sleep 1
tap "اکسل" && sleep 5
adb shell input keyevent KEYCODE_BACK; sleep 2
F=$(adb shell "run-as $PKG ls -l cache/exports" 2>&1); echo "$F"
echo "$F" | grep -q '\.xlsx' && ok "Excel export written" || bad "Excel export"
adb shell "run-as $PKG cat cache/exports/$(echo "$F" | grep -o 'tankhah-[^ ]*\.xlsx' | head -1)" > ../smoke-export.xlsx 2>/dev/null || true

# Edit screen opens and saves by hand.
adb shell am start -W -n $PKG/.MainActivity --es tankhah.action expense >/dev/null; sleep 3
b=$(dump | tr '>' '\n' | grep 'class="android.widget.EditText"' | head -1 | grep -o 'bounds="[^"]*"' | grep -oE '[0-9]+' | tr '\n' ' ')
set -- $b; adb shell input tap $(( ($1 + $3) / 2 )) $(( ($2 + $4) / 2 )); sleep 1
adb shell input text "120000"; sleep 1
tap "ذخیره"; sleep 3
UI=$(dump)
echo "$UI" | grep -o 'text="[^"]*"' | head -8
echo "$UI" | grep -q '۴٬۶۳۰٬۰۰۰' && ok "manual expense saved, balance 4,630,000" || bad "manual expense"

# A bank SMS shared into the app (the way the lite version gets them).
share() { adb shell "am start -W -a android.intent.action.SEND -t text/plain --es android.intent.extra.TEXT '$1' -n $PKG/.MainActivity" >/dev/null; sleep 4; }
share "بانک ملت واریز:+10,000,000 مانده:59,000,000"
UI=$(dump)
echo "$UI" | grep -q '۵٬۶۳۰٬۰۰۰' && ok "shared SMS read, balance 5,630,000" || bad "shared SMS"
share "بانک ملت واریز:+10,000,000 مانده:59,000,000"
UI=$(dump)
echo "$UI" | grep -q '۵٬۶۳۰٬۰۰۰' && ok "same SMS shared twice is counted once" || bad "shared twice"

adb shell screencap -p /sdcard/home.png && adb pull /sdcard/home.png ../smoke-home.png >/dev/null
if adb logcat -d | grep -E "FATAL EXCEPTION|AndroidRuntime: Process: $PKG" -A20; then bad "crash in logcat"; else ok "no crash"; fi

# The lite release (no SMS permission) installs and takes a shared SMS.
adb uninstall $PKG >/dev/null
adb install -r tankhah-lite.apk && ok "lite installs" || bad "lite install"
adb shell am start -W -n $PKG/.MainActivity >/dev/null; sleep 4
adb logcat -c
share "خرید مبلغ:2,500,000 مانده:49,500,000"
UI=$(dump)
echo "$UI" | grep -q '−۲۵۰٬۰۰۰' && ok "lite: shared SMS read" || bad "lite: shared SMS"
if adb logcat -d | grep -E "FATAL EXCEPTION" -A20; then bad "lite crash"; else ok "lite no crash"; fi
exit $fail
