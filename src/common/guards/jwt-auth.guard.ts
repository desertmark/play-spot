import {
  Injectable,
  ExecutionContext,
  UnauthorizedException,
  Logger,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  private readonly logger = new Logger(JwtAuthGuard.name);

  canActivate(context: ExecutionContext) {
    return super.canActivate(context);
  }

  handleRequest<TUser = unknown>(
    err: unknown,
    user: TUser,
    info: any,
    context: ExecutionContext,
    status: number,
  ): TUser {
    if (err || !user) {
      this.logger.debug('Authentication error:', { err, info, status });
      throw err instanceof Error ? err : new UnauthorizedException();
    }
    return user;
  }
}
