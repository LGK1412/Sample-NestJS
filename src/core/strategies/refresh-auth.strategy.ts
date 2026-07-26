import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { Request } from 'express';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { IJwtPayload } from '../interfaces/JwtPayload.interface';
import { CookieRequest } from '../interfaces/cookie-request.interface';

@Injectable()
export class RefreshTokenStrategy extends PassportStrategy(Strategy, 'jwt-refresh') {
  constructor(private readonly configService: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        (request: Request) => {
          return (request as CookieRequest).cookies?.refreshToken ?? null;
        },
      ]),
      secretOrKey: configService.get<string>('jwt.refreshSecret')!,
      ignoreExpiration: false,
    });
  }

  validate(payload: IJwtPayload): IJwtPayload {
    if (!payload) {
      throw new UnauthorizedException();
    }

    return { sub: payload.sub, email: payload.email, role: payload.role };
  }
}
