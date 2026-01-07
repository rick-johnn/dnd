import { app } from './api';

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`
╔══════════════════════════════════════════════════════════════╗
║       D&D 5e Text-Adventure Engine - API Server             ║
╠══════════════════════════════════════════════════════════════╣
║  Server running on http://localhost:${PORT}                   ║
║  API Endpoints:                                              ║
║    POST   /api/game/new                                      ║
║    GET    /api/game/:gameId/state                            ║
║    POST   /api/game/:gameId/command                          ║
║    POST   /api/game/:gameId/save                             ║
║    POST   /api/game/load                                     ║
║    GET    /api/saves                                         ║
║    DELETE /api/saves/:filename                               ║
║  Health:                                                     ║
║    GET    /api/health                                        ║
╚══════════════════════════════════════════════════════════════╝
  `);
});

export { app };
