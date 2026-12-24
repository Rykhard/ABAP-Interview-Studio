import catalog from './ids.json' with { type: 'json' };
import { accountSchema } from '../../src/shared/account-data.mjs';

export const { exercise, object, keys, revision, validData } = accountSchema(catalog);
