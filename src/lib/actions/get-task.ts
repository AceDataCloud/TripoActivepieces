import { createAction, Property } from '@activepieces/pieces-framework';
import { aceAuth } from '../auth';
import { getExistingTask } from '../task';

export const getTask = createAction({
  name: 'get_task',
  displayName: 'Get Tripo task',
  description: 'Recover an existing Tripo task by its original task ID or trace ID.',
  auth: aceAuth,
  props: {
    lookupType: Property.StaticDropdown({
      displayName: 'Reference type', required: true,
      options: { options: [{ label: 'Task ID', value: 'id' }, { label: 'Trace ID', value: 'trace_id' }] },
    }),
    reference: Property.ShortText({ displayName: 'Original task or trace ID', required: true }),
  },
  async run({ auth, propsValue }) {
    return getExistingTask(auth.secret_text, propsValue.lookupType ?? 'id', propsValue.reference);
  },
});
