PYTHON ?= python3
.PHONY: build check study browser

build:
	$(PYTHON) -B -m fieldwork build

check:
	$(PYTHON) -B -m fieldwork build --check
	$(PYTHON) -B -m unittest -v
	node --test tests/*.test.cjs
	node auction-desk/check.cjs

study:
	$(PYTHON) -B -m fieldwork study | diff -u docs/study.json -

browser:
	node tests/browser.cjs
	node tests/sessions-browser.cjs
