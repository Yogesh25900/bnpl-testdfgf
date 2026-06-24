import { ExecutionContext, Injectable } from '@nestjs/common';
import { JwtAuthGuard } from './jwt-auth.guard';

@Injectable()
export class DevJwtAuthGuard extends JwtAuthGuard {
  canActivate(context: ExecutionContext) {
    if (process.env.NODE_ENV === 'development') {
      return true;
    }
    return super.canActivate(context as any) as boolean;
  }
}
