import { Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User } from 'src/routes/user/schema/user.entity';
import { LoginDto } from './dto/login.dto';
import { comparePassword } from 'src/utils/bcrypt';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';
import { InjectRedis } from '@nestjs-modules/ioredis';
import { IJwtPayload } from 'src/core/interfaces/JwtPayload.inteface';
import { JwtPayloadWithExp } from 'src/core/interfaces/jwt-payload-with-exp.interface';

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<User>,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    @InjectRedis() private readonly redis: Redis,
  ) {}

  async login(loginDto: LoginDto) {
    const findUser = await this.userModel.findOne({ email: loginDto.email }).select('+password +role');

    if (!findUser) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const checkPassword = await comparePassword(loginDto.password, findUser.password);

    if (!checkPassword) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const payload: IJwtPayload = {
      sub: findUser._id.toString(),
      email: findUser.email,
      role: findUser.role,
    };

    const accessToken = await this.jwtService.signAsync(payload, {
      secret: this.configService.get('jwt.secret'),
      expiresIn: '5m',
    });

    const refreshToken = await this.jwtService.signAsync(payload, {
      secret: this.configService.get('jwt.secret'),
      expiresIn: '1h',
    });

    await this.redis.set(refreshToken, 'refreshtoken', 'EX', 600);

    return { accessToken, refreshToken };
  }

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
      secret: this.configService.get('jwt.secret'),
      expiresIn: '5m',
    });

    return { accessToken };
  }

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

    return this.userModel.findByIdAndUpdate(id, {
      $unset: { refreshToken: '' },
    });
  }
}
