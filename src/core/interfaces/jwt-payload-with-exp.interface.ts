import { IJwtPayload } from './JwtPayload.interface';

export interface JwtPayloadWithExp extends IJwtPayload {
  exp?: number;
}
