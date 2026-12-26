import password from "@inquirer/password";
import { createInitialAdmin } from "../admin/admin.setup";
import { AuthError } from "../auth/auth.errors";
import { registerSchema } from "../auth/auth.schemas";
import { openDatabase } from "../db/database";

function readArgument(name: string): string | undefined {
  const argumentPrefix = `--${name}=`;
  const argument = process.argv.find((item) => item.startsWith(argumentPrefix));
  return argument?.slice(argumentPrefix.length);
}

async function main(): Promise<void> {
  const fullName = readArgument("full-name");
  const email = readArgument("email");
  const englishLevel = readArgument("level") ?? "A1";

  if (!fullName || !email) {
    throw new Error(
      "Kullanım: npm run setup-admin -- --full-name=\"Ad Soyad\" --email=\"admin@example.com\" [--level=A1]"
    );
  }

  const parsed = registerSchema.pick({
    fullName: true,
    email: true,
    englishLevel: true
  }).safeParse({
    fullName,
    email,
    englishLevel
  });

  if (!parsed.success) {
    throw new Error("Ad soyad, e-posta veya İngilizce seviyesi geçersiz.");
  }

  const secret = await password({
    message: "İlk yönetici şifresi:",
    mask: "*",
    validate(value) {
      const result = registerSchema.shape.password.safeParse(value);
      return result.success
        ? true
        : "Şifre en az 8 karakter, küçük/büyük harf ve rakam içermelidir.";
    }
  });

  const database = openDatabase();
  try {
    const result = await createInitialAdmin(database, {
      fullName: parsed.data.fullName,
      email: parsed.data.email,
      password: secret,
      englishLevel: parsed.data.englishLevel
    });

    console.log(
      `İlk yönetici hesabı oluşturuldu: ${result.email} (ID: ${result.id})`
    );
  } finally {
    database.close();
  }
}

main().catch((error: unknown) => {
  const message =
    error instanceof AuthError
      ? error.message
      : error instanceof Error
        ? error.message
        : "İlk yönetici hesabı oluşturulamadı.";

  console.error(`Kurulum başarısız: ${message}`);
  process.exitCode = 1;
});
