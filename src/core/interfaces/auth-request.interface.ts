import { Request } from 'express';
import { IJwtPayload } from './JwtPayload.interface';

export interface AuthRequest extends Request {
  cookies: {
    accessToken?: string;
    refreshToken?: string;
  };
  user?: IJwtPayload;
}
