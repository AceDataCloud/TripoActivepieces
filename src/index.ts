import { createPiece } from '@activepieces/pieces-framework';
import { aceAuth } from './lib/auth';
import { generateModel } from './lib/actions/generate';
import { getTask } from './lib/actions/get-task';

export const tripo = createPiece({
  displayName: 'Tripo 3D',
  description: 'Create and recover Tripo 3D tasks using an Ace Data Cloud application.',
  logoUrl: 'https://cdn.acedata2.cloud/tripo/catalog/tripo-icon-a80c573eb58a.png',
  authors: ['Ace Data Cloud'],
  minimumSupportedRelease: '0.94.0',
  auth: aceAuth,
  actions: [generateModel, getTask],
  triggers: [],
});
