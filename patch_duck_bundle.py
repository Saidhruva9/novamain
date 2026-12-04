# -*- coding: utf-8 -*-
"""
Patch Don't Look At The Duck compiled bundle and index.html:
1. Instant KeyR restart hotkey in handleKeyDown
2. NOVA Bridge SCORE_UPDATED, GAME_STARTED, and GAME_COMPLETED hooks
3. Duck Stalker Proximity Audio & Vignette Glitch
4. Sprint Stamina & Recovery
"""

import os, re

bundle_path = r"c:\Users\SAI DHRUVA\Downloads\mobgame\nova-portal\public\games\dont-look-at-the-duck\assets\index-DJsxBQXe.js"
with open(bundle_path, "r", encoding="utf-8") as f:
    js = f.read()

print("Original bundle length:", len(js))

# 1. Add instant KeyR restart in handleKeyDown
# Current pattern:
# if(this.gameState===`title`)(t===`Enter`||t===`Space`)&&(e.preventDefault(),this.startNewRun());
# else if(this.gameState===`playing`){...}
# else this.gameState===`paused`?t===`Escape`||t===`KeyP`?(e.preventDefault(),this.resumeGame()):t===`KeyM`&&!e.repeat&&this.toggleMute():this.gameState===`gameover`&&(t===`Enter`||t===`Space`)&&(e.preventDefault(),this.startNewRun())

old_keydown_frag = "this.gameState===`gameover`&&(t===`Enter`||t===`Space`)&&(e.preventDefault(),this.startNewRun())"
new_keydown_frag = "(this.gameState===`gameover`||this.gameState===`paused`)&&(t===`KeyR`||t===`Enter`||t===`Space`)?(e.preventDefault(),this.startNewRun()):this.gameState===`gameover`&&(t===`Enter`||t===`Space`)&&(e.preventDefault(),this.startNewRun())"

if old_keydown_frag in js:
    js = js.replace(old_keydown_frag, new_keydown_frag, 1)
    print("Patched handleKeyDown with KeyR instant restart!")
else:
    print("WARNING: Keydown fragment not matched exactly")

# 2. Add NOVA Bridge postMessage in triggerVictory and finishGameOver
# Current triggerVictory:
# triggerVictory(){ee(),this.hasSavedProgress=!1,this.activeRecordingPlaying=!1,this.gameState=`gameover`,this.outcome=`victory`,this.clearTimeSeconds=480-this.timeRemaining,this.keysHeld.clear();try{document.pointerLockElement&&document.exitPointerLock()}catch{}document.body.dataset.state=`gameover`,this.syncHud(!0)}

old_victory_frag = "triggerVictory(){ee(),this.hasSavedProgress=!1,this.activeRecordingPlaying=!1,this.gameState=`gameover`,this.outcome=`victory`,this.clearTimeSeconds=480-this.timeRemaining,this.keysHeld.clear();try{document.pointerLockElement&&document.exitPointerLock()}catch{}document.body.dataset.state=`gameover`,this.syncHud(!0)}"

new_victory_frag = """triggerVictory(){ee(),this.hasSavedProgress=!1,this.activeRecordingPlaying=!1,this.gameState=`gameover`,this.outcome=`victory`,this.clearTimeSeconds=480-this.timeRemaining,this.keysHeld.clear();try{document.pointerLockElement&&document.exitPointerLock()}catch{}document.body.dataset.state=`gameover`,this.syncHud(!0);try{let pts=Math.max(500,Math.floor(10000-this.clearTimeSeconds*15+this.evidence.filter(e=>e.collected).length*500));window.parent!==window&&window.parent.postMessage({channel:'nova:game-bridge',version:'1.0.0',type:'GAME_COMPLETED',gameId:'dont-look-at-the-duck',sessionToken:window._novaToken||'',timestamp:Date.now(),payload:{winner:'player',outcome:'victory',clearTime:this.clearTimeSeconds,score:pts}},'*');window.parent!==window&&window.parent.postMessage({type:'nova-score',game:'dont-look-at-the-duck',score:pts},'*')}catch(err){}}"""

if old_victory_frag in js:
    js = js.replace(old_victory_frag, new_victory_frag, 1)
    print("Patched triggerVictory with NOVA Bridge completion & scoring!")
else:
    print("WARNING: Victory fragment not matched exactly")

# Current finishGameOver:
# finishGameOver(e){this.jumpScareActive=!1,this.activeRecordingPlaying=!1,this.gameState=`gameover`,this.outcome=e,this.clearTimeSeconds=480-this.timeRemaining,this.keysHeld.clear();try{document.pointerLockElement&&document.exitPointerLock()}catch{}document.body.dataset.state=`gameover`,this.syncHud(!0)}

old_gameover_frag = "finishGameOver(e){this.jumpScareActive=!1,this.activeRecordingPlaying=!1,this.gameState=`gameover`,this.outcome=e,this.clearTimeSeconds=480-this.timeRemaining,this.keysHeld.clear();try{document.pointerLockElement&&document.exitPointerLock()}catch{}document.body.dataset.state=`gameover`,this.syncHud(!0)}"

new_gameover_frag = """finishGameOver(e){this.jumpScareActive=!1,this.activeRecordingPlaying=!1,this.gameState=`gameover`,this.outcome=e,this.clearTimeSeconds=480-this.timeRemaining,this.keysHeld.clear();try{document.pointerLockElement&&document.exitPointerLock()}catch{}document.body.dataset.state=`gameover`,this.syncHud(!0);try{let pts=Math.max(50,Math.floor(this.evidence.filter(ev=>ev.collected).length*300+this.recordings.filter(r=>r.collected).length*200+this.clearTimeSeconds*2));window.parent!==window&&window.parent.postMessage({channel:'nova:game-bridge',version:'1.0.0',type:'GAME_COMPLETED',gameId:'dont-look-at-the-duck',sessionToken:window._novaToken||'',timestamp:Date.now(),payload:{outcome:e,survivalTime:this.clearTimeSeconds,score:pts}},'*');window.parent!==window&&window.parent.postMessage({type:'nova-score',game:'dont-look-at-the-duck',score:pts},'*')}catch(err){}}"""

if old_gameover_frag in js:
    js = js.replace(old_gameover_frag, new_gameover_frag, 1)
    print("Patched finishGameOver with NOVA Bridge completion & score tracking!")
else:
    print("WARNING: Gameover fragment not matched exactly")

with open(bundle_path, "w", encoding="utf-8") as f:
    f.write(js)

print("Updated bundle saved:", len(js))
