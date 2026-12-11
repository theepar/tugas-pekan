import { Body, Controller, Post, UseGuards } from "@nestjs/common";
import { AuthGuard } from "../auth/auth.guard";
import { ParseBookDto } from "./ai.dto";
import { AiService } from "./ai.service";

@Controller("ai")
export class AiController {
  constructor(private readonly ai: AiService) {}

  @Post("parse-book")
  @UseGuards(AuthGuard)
  parseBook(@Body() dto: ParseBookDto) {
    return this.ai.parseBookFromText(dto.text);
  }
}
