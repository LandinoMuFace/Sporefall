# SPOREFALL — Biohazard Below

A small playable browser prototype for a 2D biopunk co-op roguelite.

## Run it locally

1. Install Node.js (18+ recommended).
2. Open a terminal in this folder.
3. Run `npm install`
4. Run `npm start`
5. Open http://localhost:3000

## Play with friends online

The host and friends must connect to the same publicly reachable server. Deploy this folder to a Node.js host that supports WebSockets, then share the server URL. One player chooses **Host a room** and shares the five-character room code; friends enter it under **Join**.

For local testing, two browser tabs on the same computer can join the same local server. `localhost` is not reachable by friends over the internet.

## Controls

- WASD / arrow keys: move
- Mouse: aim
- Click or Space: melee attack
- Shift: dash
- E: reserved for future item interaction

## Current prototype features

- Procedural dungeon rooms and corridors
- Three enemy archetypes: Gnawer, Bulb Brute, Weeping Bloom
- Melee combat, enemy projectiles, damage, death and descent progression
- Spore and bio-gel pickups
- Mutation choices on level-up
- Responsive HUD and field log
- WebSocket room codes and up to four connected players

## Important prototype limitation

This is an early playable vertical slice, not a finished multiplayer roguelite. The server currently synchronizes player presence/positions and room membership, but dungeon enemies, loot, damage, and progression are still simulated independently on each browser. A production co-op release should move authoritative combat, dungeon generation, loot, and run progression to the server, then add reconnection, latency handling, persistence, and deployment/security hardening.
