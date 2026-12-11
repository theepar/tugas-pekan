import { Module } from "@nestjs/common";
import { AiModule } from "./ai/ai.module";
import { AuthModule } from "./auth/auth.module";
import { BooksModule } from "./books/books.module";

@Module({ imports: [BooksModule, AuthModule, AiModule] })
export class AppModule {}
