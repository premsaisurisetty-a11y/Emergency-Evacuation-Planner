# AI Emergency Evacuation Path Planner

An interactive web-based Mission Control dashboard and pathfinding simulator designed to calculate the safest and shortest evacuation routes during facility emergencies. It implements graph-based search algorithms (A* Search, Uniform Cost Search, and BFS) and Constraint Satisfaction (CSP) checkings.

Replit Deployment: https://python-deploy-link--mallarakshthi.replit.app/

## Key Features

1. **Tactical Floor Map overlay**: Interactive SVG-rendered topological node-link diagram showing Rooms A-P and Exit1-Exit4.
2. **Interactive Room Management**: 
   - Click a room node on the map (or control-click) to toggle its blocked/danger status dynamically.
   - Click a room to edit its fire hazard scale rating (1-10 index) using a popup context panel.
3. **Multi-Algorithm Path Planning**:
   - **A* Search (Safety-Aware)**: Selects paths based on edge weight costs and dynamic fire risks.
   - **UCS Solver (Shortest Distance)**: Finds paths with minimal physical distance.
   - **BFS Solver (Fewest Rooms)**: Determines paths with the fewest room transitions.
4. **Auto-Select Best Exit**: Checks paths to all available exits (Exit1-Exit4) and guides the user to the absolute safest and lowest-cost exit automatically.
5. **Trace Solver Console Logs**: A terminal emulator that outputs detailed path-planning state expansion steps and debug logs in real time.
6. **Constraint Monitor**: Displays CSP validation checks, showing whether the calculated path is certified secure or flags danger nodes.

## File Structure

- [CFAI project.py](file:///C:/Users/sri%20charan/.gemini/antigravity/scratch/CFAI-Emergency-Evacuation-Path-Planner-project--main/CFAI%20project.py): Original Python terminal CLI pathfinding script.
- [index.html](file:///C:/Users/sri%20charan/.gemini/antigravity/scratch/CFAI-Emergency-Evacuation-Path-Planner-project--main/index.html): HTML structure for the Mission Control dashboard.
- [style.css](file:///C:/Users/sri%20charan/.gemini/antigravity/scratch/CFAI-Emergency-Evacuation-Path-Planner-project--main/style.css): Vanilla CSS styles for a premium glassmorphic dark mode layout.
- [script.js](file:///C:/Users/sri%20charan/.gemini/antigravity/scratch/CFAI-Emergency-Evacuation-Path-Planner-project--main/script.js): JavaScript core engine for map rendering, user events, and pathfinding solvers.

## How to Run Locally

Simply open the `index.html` file in any modern web browser to run the interface locally:
```bash
# On Windows, you can double-click index.html or open it via PowerShell:
Start-Process "index.html"
```
No build step or dependencies required.
