set -eu
node server/local.js &
pid=$!
trap 'kill $pid' EXIT
sleep 1
export HIVE_SCREENSHOTS=1
python -u tests/browser.py >results/browser.txt 2>&1
python -u tests/guide.py >results/guide.txt 2>&1
