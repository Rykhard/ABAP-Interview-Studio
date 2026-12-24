import { accountService } from '../../../../server/accounts/service.mjs';

export const onRequest = context => accountService(context.request, context.env);
