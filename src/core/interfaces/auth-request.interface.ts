import { Request } from 'express';
import { IJwtPayload } from './JwtPayload.inteface';

export interface AuthRequest extends Request {
  cookies: {
    accessToken?: string;
    refreshToken?: string;
  };
  user?: IJwtPayload;
}
