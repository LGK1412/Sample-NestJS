import { Request } from 'express';

export interface CookieRequest extends Request {
  cookies: Record<string, string>;
}
