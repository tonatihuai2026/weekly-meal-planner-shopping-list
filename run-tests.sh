#!/bin/sh
# Pre-deploy test gate for the weekly meal planner. Pure-logic unit tests only.
set -e
cd "$(dirname "$0")"
node --test test/*.test.js
