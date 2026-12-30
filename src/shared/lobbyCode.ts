/** No vowels, so a code never spells anything, and no letters that sound or look like each other's */
export const CODE_ALPHABET = 'BCDFGHJKLMNPQRSTVWXZ'
export const CODE_LENGTH = 4

export function makeCode(random: () => number = Math.random): string {
  let code = ''
  for (let i = 0; i < CODE_LENGTH; i++) code += CODE_ALPHABET[Math.floor(random() * CODE_ALPHABET.length)]
  return code
}

/** Accepts what people paste: lower case, spaces, dashes, or a whole invite link */
export function cleanCode(text: string): string {
  const fromLink = /[#&?]code=([a-z]+)/i.exec(text)
  return (fromLink ? fromLink[1]! : text).toUpperCase().replace(/[^A-Z]/g, '').slice(0, CODE_LENGTH)
}

export const isCode = (code: string) =>
  code.length === CODE_LENGTH && [...code].every((letter) => CODE_ALPHABET.includes(letter))
