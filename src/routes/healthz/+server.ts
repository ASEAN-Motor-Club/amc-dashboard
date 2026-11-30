import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = () =>
  json({ status: 'ok', revision: process.env.REVISION ?? 'dev' }, { status: 200 });
