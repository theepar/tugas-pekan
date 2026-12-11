import { Body, Controller, Get, Post, Req, UseGuards } from "@nestjs/common";
import { LoginDto } from "./auth.dto";
import { AuthGuard } from "./auth.guard";
import { AuthService, AuthUser } from "./auth.service";

@Controller("auth")
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post("login")
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto.username, dto.password);
  }

  @Get("me")
  @UseGuards(AuthGuard)
  me(@Req() request: { user?: AuthUser }) {
    return { user: request.user };
  }
}
