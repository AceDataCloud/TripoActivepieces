import { PieceAuth } from '@activepieces/pieces-framework';

export const aceAuth = PieceAuth.SecretText({
  displayName: 'Ace Data Cloud API key',
  description: 'Open [Applications](https://platform.acedata.cloud/console/applications?utm_source=activepieces&utm_medium=referral&utm_campaign=evergreen) and copy an application API key, or create a dedicated key under Manage Keys → Create. Allow Tripo generation and task APIs, and check the application balance and current pricing. Paste only the key without Bearer.',
  required: true,
});
