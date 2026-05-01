# 🤖 Wumpus World Logic Agent

A web-based **Dynamic Pathfinding Agent** that navigates a Wumpus World grid using **Propositional Logic** and **Resolution Refutation**. The agent receives dynamic percepts and uses a Knowledge Base to deduce safe cells in real-time.

> **Live Demo:** https://itswumpusagent.netlify.app/

![Wumpus World Logic Agent](https://img.shields.io/badge/AI-Knowledge_Based_Agent-blue?style=for-the-badge)
![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-yellow?style=for-the-badge&logo=javascript)
![Vite](https://img.shields.io/badge/Vite-5.4-purple?style=for-the-badge&logo=vite)

---

##  Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Architecture](#architecture)
- [How It Works](#how-it-works)
- [Getting Started](#getting-started)
- [Deployment](#deployment)
- [Project Structure](#project-structure)
- [Technologies Used](#technologies-used)

---

## Overview

The classic **Wumpus World** is a fundamental problem in Artificial Intelligence used to demonstrate knowledge-based reasoning. This project implements a fully autonomous agent that:

1. Enters an unknown grid environment
2. Receives **percepts** (Breeze, Stench) from adjacent hazards
3. **TELLs** its Knowledge Base the new propositional logic rules
4. **ASKs** the KB whether neighboring cells are safe using **Resolution Refutation**
5. Navigates to safe cells while avoiding Pits and the Wumpus

---

## Features

###  Environment
- **Dynamic Grid Sizing** — configure Rows × Columns (3–15)
- **Random Hazard Placement** — Pits (~15% density) and 1 Wumpus placed each episode
- **Percept Generation** — Breeze (adjacent to Pit), Stench (adjacent to Wumpus), Glitter (Gold)

###  Inference Engine
- **Propositional Logic KB** — maintains CNF clauses, supports TELL/ASK
- **Resolution Refutation** with Set-of-Support strategy
- **Unit Propagation** for fast preprocessing
- **Wumpus Uniqueness Constraints** (at-most-one encoding for grids ≤ 6×6)

###  Visualization & UI
- **Premium Dark Theme** with glassmorphism panels
- **Color-Coded Grid**: 🟢 Safe, ⬜ Unknown, 🔴 Danger, 🟡 Agent
- **Animated Agent** with percept and hazard icons
- **Real-Time Metrics Dashboard**:
  - Total Inference Steps (Resolution)
  - Current Percepts
  - KB Clause Count
  - Cells Explored / Total
  - Agent Status
- **Agent Log** — timestamped action history
- **Reveal/Hide** toggle to peek at the full map
- **Auto-Run** with configurable speed

---

## Architecture

```
┌─────────────────────────────────────────────────┐
│                    main.js                       │
│          (Game loop & event handling)            │
├──────────┬──────────────────┬────────────────────┤
│  ui.js   │    agent.js      │    world.js        │
│  (Render │  (Navigation &   │  (Grid, hazards,   │
│   grid & │   KB interaction) │   percepts)        │
│  metrics)│        │         │                    │
│          │    kb.js         │                    │
│          │  (TELL/ASK,      │                    │
│          │   CNF clauses)   │                    │
│          │        │         │                    │
│          │  resolution.js   │                    │
│          │  (Resolution     │                    │
│          │   Refutation,    │                    │
│          │   Unit Prop.)    │                    │
└──────────┴──────────────────┴────────────────────┘
```

---

## How It Works

### 1. Knowledge Base (TELL)
When the agent visits a cell and receives percepts:

- **No Breeze** → adds `¬P` for all adjacent cells (no pits nearby)
- **Breeze** → adds `P_a₁ ∨ P_a₂ ∨ ... ∨ P_aₙ` (at least one adjacent pit)
- **No Stench** → adds `¬W` for all adjacent cells
- **Stench** → adds `W_a₁ ∨ W_a₂ ∨ ... ∨ W_aₙ`

### 2. Resolution Refutation (ASK)
To prove a cell is safe (e.g., `¬P₂,₃`):

1. Negate the query: assume `P₂,₃`
2. Add to KB clauses
3. Apply unit propagation
4. Apply set-of-support resolution
5. If **empty clause** is derived → contradiction → cell is safe ✓
6. If no new clauses → cannot prove → cell remains unknown

### 3. Agent Navigation
- Visits start cell `(0,0)`, gets percepts, updates KB
- For each unvisited adjacent cell: ASK KB if safe
- Moves to closest safe unvisited cell
- If no safe cells reachable → declares "stuck"

---

## Getting Started

### Prerequisites
- **Node.js** (v16+)
- **npm**

### Installation

```bash
# Clone the repository
git clone <repo-url>
cd AI-A6

# Install dependencies
npm install

# Start development server
npm run dev
```

Open `http://localhost:5173` in your browser.

### Build for Production

```bash
npm run build
```

Output is in the `dist/` folder.

---

## Project Structure

```
AI-A6/
├── index.html              # Main HTML page
├── package.json            # Dependencies & scripts
├── vite.config.js          # Vite configuration
├── netlify.toml            # Netlify deploy config
├── README.md               # This file
├── REPORT.html             # Project report (open in Word)
└── src/
    ├── main.js             # Entry point & game loop
    ├── style.css           # Premium dark theme CSS
    └── js/
        ├── resolution.js   # Resolution refutation engine
        ├── kb.js           # Propositional logic KB
        ├── world.js        # Wumpus World environment
        ├── agent.js        # Knowledge-based agent
        └── ui.js           # Grid & metrics rendering
```

---

## Technologies Used

| Technology | Purpose |
|---|---|
| **JavaScript (ES6+)** | Core logic, KB, resolution algorithm |
| **Vite** | Build tool & dev server |
| **HTML5 / CSS3** | Semantic UI with glassmorphism design |
| **Propositional Logic** | Knowledge representation |
| **Resolution Refutation** | Automated theorem proving |

---

## Dependencies

This project uses the following npm packages:

- **vite** (^5.4.0) - Fast build tool and development server for modern web projects

To install dependencies:

```bash
npm install
```

