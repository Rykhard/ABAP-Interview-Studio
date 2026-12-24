import catalog from './catalog.cjs';
import { accountSchema } from '../../src/shared/account-data.mjs';

export const { exercise, object, keys, revision, validData } = accountSchema(catalog);
