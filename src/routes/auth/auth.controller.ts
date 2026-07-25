import {
  Body,
  Controller,
  InternalServerErrorException,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { UserService } from 'src/routes/user/user.service';
import { CreateUserDto } from 'src/routes/user/dto/create-user.dto';
import { LoginDto } from './dto/login.dto';
import type { Request, Response } from 'express';
import { RefreshTokenGuard } from 'src/core/guards/refresh-auth.guard';
import { AuthRequest } from 'src/core/interfaces/auth-request.interface';
import { GoogleLoginDto } from './dto/google-login.dto';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly userService: UserService,
  ) {}

  // @Post('register')
  // async register(@Body() createUserDto: CreateUserDto) {
  //   return await this.userService.create(createUserDto);
  // }

  // @Post('login')
  // async login(@Body() loginDto: LoginDto, @Res({ passthrough: true }) res: Response) {
  //   try {
  //     const result = await this.authService.login(loginDto);

  //     res.cookie('accessToken', result.accessToken, {
  //       httpOnly: true,
  //       secure: true,
  //       sameSite: 'none',
  //       maxAge: 5 * 60 * 1000,
  //     });

  //     res.cookie('refreshToken', result.refreshToken, {
  //       httpOnly: true,
  //       secure: true,
  //       sameSite: 'none',
  //       maxAge: 60 * 60 * 1000,
  //     });

  //     return {
  //       success: true,
  //     };
  //   } catch (error) {
  //     if (error instanceof UnauthorizedException) {
  //       throw error;
  //     }

  //     throw new InternalServerErrorException('Login failed');
  //   }
  // }

  @Post('google')
  async googleLogin(@Body() googleLoginDto: GoogleLoginDto, @Res({ passthrough: true }) res: Response) {
    try {
      const result = await this.authService.loginWithGoogle(googleLoginDto);
      this.setAuthCookies(res, result);
      return { success: true };
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      throw new InternalServerErrorException('Google login failed');
    }
  }

  private setAuthCookies(res: Response, tokens: { accessToken: string; refreshToken: string }): void {
    res.cookie('accessToken', tokens.accessToken, {
      httpOnly: true,
      secure: true,
      sameSite: 'none',
      maxAge: 5 * 60 * 1000,
    });
    res.cookie('refreshToken', tokens.refreshToken, {
      httpOnly: true,
      secure: true,
      sameSite: 'none',
      maxAge: 60 * 60 * 1000,
    });
  }

  @Post('refresh')
  @UseGuards(RefreshTokenGuard)
  async refresh(@Res({ passthrough: true }) res: Response, @Req() req: Request) {
    try {
      const authReq = req as AuthRequest;
      if (!authReq.user || !authReq.cookies.refreshToken) {
        throw new UnauthorizedException('Invalid refresh token');
      }

      const result = await this.authService.refresh(authReq.cookies.refreshToken, authReq.user);

      res.cookie('accessToken', result.accessToken, {
        httpOnly: true,
        secure: true,
        sameSite: 'none',
        maxAge: 5 * 60 * 1000,
      });

      return {
        success: true,
      };
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }

      throw new InternalServerErrorException('Refresh token failed');
    }
  }

  @Post('logout')
  async logout(@Res({ passthrough: true }) res: Response, @Req() req: Request) {
    const authReq = req as AuthRequest;
    const accessToken = authReq.cookies.accessToken;
    const refreshToken = authReq.cookies.refreshToken;

    await this.authService.logout(authReq.user?.sub, accessToken, refreshToken);
    res.clearCookie('accessToken');
    res.clearCookie('refreshToken');
    return {
      success: true,
    };
  }
}
