// Mọi /api/* trừ /api/gop-y (file riêng được ưu tiên).
import { handle } from '../../server/api.js';

export const onRequest = ({ request, env }) => handle(request, env);
