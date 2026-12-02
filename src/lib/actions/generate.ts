import { createAction, Property } from '@activepieces/pieces-framework';
import { aceAuth } from '../auth';
import { post } from '../client';
import { generationInput, MODELS } from '../contracts';
import { submission } from '../task';

export const generateModel = createAction({
  name: 'generate_model',
  displayName: 'Create a Tripo 3D task',
  description: 'Submit one billable text, image or multiview model task. Use Get Tripo task to recover the result.',
  auth: aceAuth,
  props: {
    mode: Property.StaticDropdown({
      displayName: 'Input type', required: true,
      options: { options: [
        { label: 'Text prompt', value: 'prompt' },
        { label: 'Single image URL', value: 'image' },
        { label: 'Multiple image views', value: 'views' },
      ] },
    }),
    input: Property.LongText({
      displayName: 'Prompt or image input', required: true,
      description: 'For multiple views use a JSON array of 2–4 HTTPS URLs or nulls in front, left, back, right order. Front and at least one other view are required.',
    }),
    model: Property.StaticDropdown({
      displayName: 'Model', required: false,
      description: 'Defaults to v3.1-20260211.',
      options: { options: MODELS.map((value) => ({ label: value, value })) },
    }),
    texture: Property.StaticDropdown({
      displayName: 'Texture', required: false,
      description: 'Defaults to standard.',
      options: { options: [{ label: 'Standard', value: 'standard' }, { label: 'None', value: 'none' }] },
    }),
  },
  async run({ auth, propsValue }) {
    const mode = propsValue.mode ?? 'prompt';
    const model = propsValue.model ?? 'v3.1-20260211';
    const texture = propsValue.texture ?? 'standard';
    if (!MODELS.includes(model) || !['none', 'standard'].includes(texture)) throw new Error('Choose a supported Tripo model and texture mode.');
    const input = generationInput(mode, propsValue.input);
    return submission(await post(auth.secret_text, '/tripo/generations', { action: 'generate', async: true, model, texture, ...input }));
  },
});
