import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { Request } from 'express';
import { ExtractJwt, Strategy } from 'passport-jwt';
import Redis from 'ioredis';
import { InjectRedis } from '@nestjs-modules/ioredis';
import { IJwtPayload } from '../interfaces/JwtPayload.interface';
import { CookieRequest } from '../interfaces/cookie-request.interface';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    private readonly configService: ConfigService,
    @InjectRedis() private readonly redis: Redis,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        (request: Request) => (request as CookieRequest).cookies?.accessToken ?? null,
      ]),
      secretOrKey: configService.get<string>('jwt.accessSecret')!,
      ignoreExpiration: false,
      passReqToCallback: true,
    });
  }

  async validate(req: Request, payload: IJwtPayload): Promise<IJwtPayload> {
    const accessToken = (req as CookieRequest).cookies?.accessToken;

    const blacklisted = accessToken ? await this.redis.get(accessToken) : null;

    if (blacklisted) {
      throw new UnauthorizedException('Token blacklisted');
    }

    return payload;
  }
}
