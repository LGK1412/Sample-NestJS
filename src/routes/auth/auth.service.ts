import { Injectable, UnauthorizedException } from '@nestjs/common';
import { LoginDto } from './dto/login.dto';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';
import { InjectRedis } from '@nestjs-modules/ioredis';
import { IJwtPayload } from 'src/core/interfaces/JwtPayload.interface';
import { JwtPayloadWithExp } from 'src/core/interfaces/jwt-payload-with-exp.interface';
import { OAuth2Client } from 'google-auth-library';
import { GoogleLoginDto } from './dto/google-login.dto';
import { AuthProvider } from 'src/core/enum/auth-provider.enum';
import { decryptData } from 'src/utils/encryption';
import { UserService } from 'src/routes/user/user.service';

@Injectable()
export class AuthService {
  private readonly googleClient = new OAuth2Client();

  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    @InjectRedis() private readonly redis: Redis,
    private readonly userService: UserService,
  ) {}

  // Login google
  async loginWithGoogle(googleLoginDto: GoogleLoginDto) {
    const clientId = this.configService.get<string>('GOOGLE_ANDROID_CLIENT_ID');

    if (!clientId) {
      throw new Error('GOOGLE_ANDROID_CLIENT_ID is not configured');
    }

    let ticket;
    try {
      ticket = await this.googleClient.verifyIdToken({
        idToken: googleLoginDto.idToken,
        audience: clientId,
      });
    } catch (error) {
      console.error(error);
      throw new UnauthorizedException('Invalid Google ID token');
    }
    const googlePayload = ticket.getPayload();

    if (!googlePayload?.sub || !googlePayload.email || !googlePayload.email_verified) {
      throw new UnauthorizedException('Invalid Google account');
    }

    let user = await this.userService.findByGoogleId(googlePayload.sub);

    if (!user) {
      user = await this.userService.createGoogleUser({
        googleId: googlePayload.sub,
        email: googlePayload.email.toLowerCase(),
        name: googlePayload.name,
        picture: googlePayload.picture,
      });
    }

    const provider = decryptData(user.authProvider);
    if (provider !== AuthProvider.GOOGLE) {
      throw new UnauthorizedException('This account cannot use Google login');
    }

    return this.issueTokens({
      sub: user._id.toString(),
      email: user.email,
      role: decryptData(user.role),
    });
  }

  // Hàm tạo Token
  private async issueTokens(payload: IJwtPayload) {
    const accessToken = await this.jwtService.signAsync(payload, {
      secret: this.configService.get('jwt.accessSecret'),
      expiresIn: '5m',
    });
    const refreshToken = await this.jwtService.signAsync(payload, {
      secret: this.configService.get('jwt.refreshSecret'),
      expiresIn: '1h',
    });

    await this.redis.set(refreshToken, 'refreshtoken', 'EX', 60 * 60);
    return { accessToken, refreshToken };
  }

  // Hàm refresh lại token
  async refresh(refreshToken: string, user: IJwtPayload) {
    const redisRefreshToken = await this.redis.get(refreshToken);

    if (redisRefreshToken !== 'refreshtoken') {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const payload: IJwtPayload = {
      sub: user.sub,
      email: user.email,
      role: user.role,
    };

    const accessToken = await this.jwtService.signAsync(payload, {
      secret: this.configService.get('jwt.accessSecret'),
      expiresIn: '5m',
    });

    return { accessToken };
  }

  // Đăng xuất xoá token khỏi redis
  async logout(id?: string, accessToken?: string, refreshToken?: string) {
    if (accessToken) {
      const decoded = this.jwtService.decode<JwtPayloadWithExp>(accessToken);

      if (decoded?.exp) {
        const ttl = decoded.exp - Math.floor(Date.now() / 1000);

        if (ttl > 0) {
          await this.redis.set(accessToken, 'blacklisted', 'EX', ttl);
        }
      }
    }

    if (refreshToken) {
      await this.redis.del(refreshToken);
    }

    if (!id) {
      return null;
    }

    return this.userService.removeRefreshToken(id);
  }
}
