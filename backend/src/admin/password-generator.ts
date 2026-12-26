import { randomBytes } from "node:crypto";

const groups = [
  "ABCDEFGHJKLMNPQRSTUVWXYZ",
  "abcdefghijkmnopqrstuvwxyz",
  "23456789",
  "!@#$%&*"
] as const;

function randomCharacter(characters: string): string {
  const random = randomBytes(1)[0] % characters.length;
  return characters[random];
}

export function generateTemporaryPassword(): string {
  const required = groups.map(randomCharacter);
  const allCharacters = groups.join("");
  const remaining = Array.from(
    { length: 12 - required.length },
    () => randomCharacter(allCharacters)
  );

  const characters = [...required, ...remaining];
  for (let index = characters.length - 1; index > 0; index -= 1) {
    const swapIndex = randomBytes(1)[0] % (index + 1);
    [characters[index], characters[swapIndex]] = [
      characters[swapIndex],
      characters[index]
    ];
  }

  return characters.join("");
}
