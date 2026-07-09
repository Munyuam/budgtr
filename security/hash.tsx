import * as Crypto from 'expo-crypto';

// Generates a random salt string
export const generateSalt = async (): Promise<string> => {
  const randomBytes = await Crypto.getRandomBytesAsync(16);
  return Array.from(randomBytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
};

// Hashes a PIN with a given salt
export const hashPin = async (pin: string, salt: string): Promise<string> => {
  const combined = `${pin}:${salt}`;
  const hash = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    combined
  );
  return hash;
};