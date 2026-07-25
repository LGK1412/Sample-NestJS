import { IJwtPayload } from './JwtPayload.inteface';

export interface JwtPayloadWithExp extends IJwtPayload {
  exp?: number;
}
