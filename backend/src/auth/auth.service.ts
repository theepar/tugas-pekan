import { createHmac, timingSafeEqual } from "node:crypto";
import {
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from "@nestjs/common";

export interface AuthUser {
  username: string;
  role: string;
}

interface TokenPayload extends AuthUser {
  exp: number;
}

@Injectable()
export class AuthService {
  private get secret(): string {
    const value = process.env.AUTH_SECRET?.trim();
    if (!value || value.length < 32) {
      throw new ServiceUnavailableException(
        "Konfigurasi autentikasi server belum lengkap (AUTH_SECRET minimal 32 karakter).",
      );
    }
    return value;
  }

  private get adminUsername(): string {
    const value = process.env.ADMIN_USERNAME?.trim();
    if (!value) {
      throw new ServiceUnavailableException(
        "Konfigurasi autentikasi server belum lengkap (ADMIN_USERNAME belum diatur).",
      );
    }
    return value;
  }

  private get adminPassword(): string {
    const value = process.env.ADMIN_PASSWORD?.trim();
    if (!value) {
      throw new ServiceUnavailableException(
        "Konfigurasi autentikasi server belum lengkap (ADMIN_PASSWORD belum diatur).",
      );
    }
    return value;
  }

  login(username: string, password: string): { accessToken: string; user: AuthUser } {
    const expectedUser = this.adminUsername;
    const expectedPass = this.adminPassword;

    if (
      !this.safeEqual(username, expectedUser) ||
      !this.safeEqual(password, expectedPass)
    ) {
      throw new UnauthorizedException("Username atau password tidak valid.");
    }

    const user: AuthUser = { username: expectedUser, role: "admin" };
    const payload: TokenPayload = {
      ...user,
      exp: Math.floor(Date.now() / 1000) + 60 * 60 * 8,
    };

    const encodedPayload = Buffer.from(JSON.stringify(payload)).toString("base64url");
    const signature = this.sign(encodedPayload);

    return {
      accessToken: `${encodedPayload}.${signature}`,
      user,
    };
  }

  verifyToken(token: string): AuthUser {
    const parts = token.split(".");
    if (parts.length !== 2) {
      throw new UnauthorizedException("Format token autentikasi tidak valid.");
    }

    const [encodedPayload, providedSignature] = parts;
    const expectedSignature = this.sign(encodedPayload);

    if (!this.safeEqual(providedSignature, expectedSignature)) {
      throw new UnauthorizedException("Token autentikasi tidak valid.");
    }

    let payload: TokenPayload;
    try {
      payload = JSON.parse(
        Buffer.from(encodedPayload, "base64url").toString("utf8"),
      ) as TokenPayload;
    } catch {
      throw new UnauthorizedException("Payload token tidak dapat dibaca.");
    }

    if (
      typeof payload.username !== "string" ||
      typeof payload.role !== "string" ||
      typeof payload.exp !== "number"
    ) {
      throw new UnauthorizedException("Payload token tidak valid.");
    }

    if (payload.exp < Math.floor(Date.now() / 1000)) {
      throw new UnauthorizedException("Sesi autentikasi telah berakhir. Silakan login ulang.");
    }

    return { username: payload.username, role: payload.role };
  }

  private sign(data: string): string {
    return createHmac("sha256", this.secret).update(data).digest("base64url");
  }

  private safeEqual(a: string, b: string): boolean {
    const bufA = Buffer.from(a);
    const bufB = Buffer.from(b);
    if (bufA.length !== bufB.length) return false;
    return timingSafeEqual(bufA, bufB);
  }
}
