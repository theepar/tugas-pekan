import { Transform } from "class-transformer";
import { IsString, Length } from "class-validator";

const trim = ({ value }: { value: unknown }) =>
  typeof value === "string" ? value.trim() : value;

export class ParseBookDto {
  @Transform(trim)
  @IsString({ message: "Teks deskripsi buku harus berupa string." })
  @Length(5, 1000, {
    message: "Teks deskripsi buku harus berisi antara 5 sampai 1000 karakter.",
  })
  text!: string;
}
