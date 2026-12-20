export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Games World API',
    version: '1.0.0',
    description:
      'Shared REST API powering the Games World Player Portal, Developer Portal, Admin Panel, and games-world-sdk.js.',
  },
  servers: [
    { url: 'http://localhost:4000', description: 'Local Development' },
  ],
  components: {
    securitySchemes: {
      cookieAuth: { type: 'apiKey', in: 'cookie', name: 'gw_access' },
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      sdkToken: { type: 'apiKey', in: 'header', name: 'X-Game-Token' },
    },
  },
  paths: {
    '/api/health': {
      get: { summary: 'Health check', tags: ['System'], responses: { '200': { description: 'OK' } } },
    },
    '/api/auth/register': {
      post: { summary: 'Register PLAYER or DEVELOPER account', tags: ['Auth'], responses: { '201': { description: 'Account created' } } },
    },
    '/api/auth/login': {
      post: { summary: 'Sign in with email & password', tags: ['Auth'], responses: { '200': { description: 'Signed in with httpOnly cookies' } } },
    },
    '/api/auth/google': {
      post: { summary: 'Sign in with Google ID token', tags: ['Auth'], responses: { '200': { description: 'Signed in' } } },
    },
    '/api/auth/refresh': {
      post: { summary: 'Rotate refresh session token', tags: ['Auth'], responses: { '200': { description: 'Session rotated' } } },
    },
    '/api/auth/logout': {
      post: { summary: 'Revoke refresh session and clear cookies', tags: ['Auth'], responses: { '200': { description: 'Signed out' } } },
    },
    '/api/auth/me': {
      get: { summary: 'Get current user', tags: ['Auth'], security: [{ cookieAuth: [] }], responses: { '200': { description: 'Current user profile' } } },
    },
    '/api/auth/verify-email': {
      post: { summary: 'Verify email using emailed token', tags: ['Auth'], responses: { '200': { description: 'Email verified' } } },
    },
    '/api/auth/forgot-password': {
      post: { summary: 'Request password reset email', tags: ['Auth'], responses: { '200': { description: 'Reset email sent if account exists' } } },
    },
    '/api/auth/reset-password': {
      post: { summary: 'Set new password using reset token', tags: ['Auth'], responses: { '200': { description: 'Password updated' } } },
    },
    '/api/games/home': {
      get: { summary: 'Homepage featured, trending, newest, most played, and category rows', tags: ['Games'], responses: { '200': { description: 'Catalog rows' } } },
    },
    '/api/games': {
      get: { summary: 'Search and filter approved games', tags: ['Games'], responses: { '200': { description: 'Paginated games' } } },
    },
    '/api/games/autocomplete': {
      get: { summary: 'Instant search autocomplete for games, categories, and tags', tags: ['Games'], responses: { '200': { description: 'Suggestions' } } },
    },
    '/api/games/sitemap.xml': {
      get: { summary: 'Dynamic SEO sitemap XML', tags: ['Games'], responses: { '200': { description: 'XML sitemap' } } },
    },
    '/api/games/{slug}': {
      get: { summary: 'Game detail page data with related games', tags: ['Games'], responses: { '200': { description: 'Game details' } } },
    },
    '/api/plays/start': {
      post: { summary: 'Start anonymous or signed-in play session', tags: ['Plays'], responses: { '201': { description: 'Play session ID' } } },
    },
    '/api/plays/{playId}/end': {
      post: { summary: 'Record final play duration', tags: ['Plays'], responses: { '200': { description: 'Play session updated' } } },
    },
    '/api/player/favorites': {
      get: { summary: 'List player favorites', tags: ['Player'], security: [{ cookieAuth: [] }], responses: { '200': { description: 'Favorites list' } } },
    },
    '/api/player/history': {
      get: { summary: 'List recently played games', tags: ['Player'], security: [{ cookieAuth: [] }], responses: { '200': { description: 'Play history' } } },
    },
    '/api/player/games/{gameId}/rating': {
      post: { summary: 'Like/dislike or rate game', tags: ['Player'], security: [{ cookieAuth: [] }], responses: { '200': { description: 'Updated rating totals' } } },
    },
    '/api/player/games/{gameId}/comments': {
      get: { summary: 'List game comments with replies', tags: ['Player'], responses: { '200': { description: 'Comments' } } },
      post: { summary: 'Post comment or reply', tags: ['Player'], security: [{ cookieAuth: [] }], responses: { '201': { description: 'Comment created' } } },
    },
    '/api/player/reports': {
      post: { summary: 'Report a game, comment, or user (verifies target exists)', tags: ['Player'], responses: { '201': { description: 'Report submitted' } } },
    },
    '/api/developer/profile': {
      get: { summary: 'Get studio profile (payoutDetails masked)', tags: ['Developer'], security: [{ cookieAuth: [] }], responses: { '200': { description: 'Studio profile' } } },
      patch: { summary: 'Update studio profile and encrypt payoutDetails (AES-256-GCM)', tags: ['Developer'], security: [{ cookieAuth: [] }], responses: { '200': { description: 'Profile updated' } } },
    },
    '/api/developer/games': {
      get: { summary: 'List developer games', tags: ['Developer'], security: [{ cookieAuth: [] }], responses: { '200': { description: 'Developer games' } } },
      post: { summary: 'Upload new game (ZIP + 512x512 thumbnail + cover + screenshots)', tags: ['Developer'], security: [{ cookieAuth: [] }], responses: { '201': { description: 'Game created as DRAFT' } } },
    },
    '/api/developer/games/{gameId}/submit': {
      post: { summary: 'Submit game for admin review', tags: ['Developer'], security: [{ cookieAuth: [] }], responses: { '200': { description: 'Game status set to PENDING' } } },
    },
    '/api/developer/games/{gameId}/versions': {
      post: { summary: 'Upload new HTML5 game build version', tags: ['Developer'], security: [{ cookieAuth: [] }], responses: { '201': { description: 'New version active' } } },
    },
    '/api/developer/games/{gameId}/rollback': {
      post: { summary: 'Roll back Game.activeVersionId to a previous build', tags: ['Developer'], security: [{ cookieAuth: [] }], responses: { '200': { description: 'Rolled back' } } },
    },
    '/api/developer/dashboard': {
      get: { summary: 'Studio analytics (daily stats, earnings, countries)', tags: ['Developer'], security: [{ cookieAuth: [] }], responses: { '200': { description: 'Analytics payload' } } },
    },
    '/api/developer/payouts': {
      post: { summary: 'Request developer payout', tags: ['Developer'], security: [{ cookieAuth: [] }], responses: { '201': { description: 'Payout requested' } } },
    },
    '/api/sdk/saves': {
      put: { summary: 'SDK cloud save write', tags: ['SDK'], security: [{ sdkToken: [] }, { cookieAuth: [] }], responses: { '200': { description: 'Saved' } } },
    },
    '/api/sdk/saves/{saveKey}': {
      get: { summary: 'SDK cloud save read', tags: ['SDK'], security: [{ sdkToken: [] }, { cookieAuth: [] }], responses: { '200': { description: 'Save payload' } } },
    },
    '/api/sdk/leaderboard': {
      post: { summary: 'SDK submit high score', tags: ['SDK'], security: [{ sdkToken: [] }], responses: { '201': { description: 'Score recorded' } } },
    },
    '/api/sdk/leaderboard/{boardName}': {
      get: { summary: 'SDK list leaderboard top entries', tags: ['SDK'], security: [{ sdkToken: [] }], responses: { '200': { description: 'Leaderboard rows' } } },
    },
    '/api/ads/slots': {
      get: { summary: 'List active ad slots', tags: ['Ads'], responses: { '200': { description: 'Ad slots' } } },
    },
    '/api/ads/events': {
      post: { summary: 'Record revenue event (Admin only, 70/30 split)', tags: ['Ads'], security: [{ cookieAuth: [] }], responses: { '201': { description: 'Revenue split recorded' } } },
    },
    '/api/admin/analytics': {
      get: { summary: 'Site-wide admin analytics', tags: ['Admin'], security: [{ cookieAuth: [] }], responses: { '200': { description: 'Overview metrics' } } },
    },
    '/api/admin/review-queue': {
      get: { summary: 'List games pending review', tags: ['Admin'], security: [{ cookieAuth: [] }], responses: { '200': { description: 'Review queue' } } },
    },
    '/api/admin/games/{gameId}/review': {
      post: { summary: 'Approve, reject, or unpublish a game', tags: ['Admin'], security: [{ cookieAuth: [] }], responses: { '200': { description: 'Status updated & notification sent' } } },
    },
    '/api/admin/payouts/{id}': {
      patch: { summary: 'Approve, mark paid, or reject payout', tags: ['Admin'], security: [{ cookieAuth: [] }], responses: { '200': { description: 'Payout processed' } } },
    },
    '/api/admin/audit-logs': {
      get: { summary: 'View admin audit trail', tags: ['Admin'], security: [{ cookieAuth: [] }], responses: { '200': { description: 'Audit logs' } } },
    },
  },
};
