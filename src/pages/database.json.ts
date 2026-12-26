import {everything} from '../lib/db';

export const GET = () => Response.json(everything());
