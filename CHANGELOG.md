# Changelog

All notable changes to this project will be documented in this file.

## [v0.0.1] - 2025-12-14
### Phase 1: Core Foundation & Audio Kernel
- [New] Initialized Vite + React + TypeScript project.
- [New] Setup Tailwind CSS and customized directory structure (`src/ui`, `src/engine`).
- [New] Implemented `AudioKernel` singleton class for managing `AudioContext`.
- [New] Created `MasterBus` with Limiter protection.
- [New] Implemented `Transport` class with `requestAnimationFrame` scheduler loop.
- [New] Added Unit Tests for Audio Engine and Transport using Vitest + HappyDOM.
