@echo off
title WARD 13: THE ECHO IN THE MIRROR
echo ========================================================
echo          WARD 13: THE ECHO IN THE MIRROR
echo   First-Person 3D Psychological Horror / Escape Room
echo ========================================================
echo Starting game server at http://localhost:8080/index.html ...
start "" "http://localhost:8080/index.html"
python -m http.server 8080
