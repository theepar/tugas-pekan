import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { AuthService, AuthUser } from "./auth.service";

interface AuthenticatedRequest {
  headers?: { authorization?: string };
  user?: AuthUser;
}

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const authHeader = request.headers?.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      throw new UnauthorizedException(
        "Autentikasi diperlukan untuk mengakses endpoint AI. Silakan login terlebih dahulu.",
      );
    }

    const token = authHeader.slice("Bearer ".length).trim();
    if (!token) {
      throw new UnauthorizedException("Token autentikasi kosong.");
    }

    request.user = this.auth.verifyToken(token);
    return true;
  }
}
