import { ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class RefreshTokenGuard extends AuthGuard('jwt-refresh') {
  handleRequest(err: any, user: any, info: any, context: ExecutionContext, _status?: any) {
    if (err || !user) {
      const response = context.switchToHttp().getResponse();
      response.clearCookie('refreshToken');
      response.clearCookie('accessToken');

      throw err || new UnauthorizedException({ message: 'Refresh token failed and logout' });
    }
    return user;
  }
}
