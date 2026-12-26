// @ts-ignore - provided by the Workers runtime
import { httpServerHandler } from 'cloudflare:node';
import '../server';

export default httpServerHandler({ port: 3000 });
