import jwt, { JwtPayload, SignOptions } from 'jsonwebtoken'
import { hash } from 'bcrypt'
import { ACCESS_TOKEN_DURATION, ACCESS_TOKEN_SECRET } from '../config.js'
export { compare } from 'bcrypt'

const { sign } = jwt

export interface AccessTokenPayload extends JwtPayload {
  userId?: string;
  roles?: string[];
  participantId?: string;
  runId?: string;
  consortiumId?: string;
  tokenVersion?: number;
}

export const generateTokens = (
  payload = {},
  options: { shouldExpire?: boolean } = {},
) => {
  const { shouldExpire = true } = options

  // ACCESS_TOKEN_DURATION is checked at startup in config.ts.
  const accessTokenOptions: SignOptions = shouldExpire
    ? { expiresIn: ACCESS_TOKEN_DURATION }
    : {}

  const accessToken = sign(payload, ACCESS_TOKEN_SECRET, accessTokenOptions)

  return { accessToken }
}

export const validateAccessToken = (token: string): AccessTokenPayload => {
  const decoded = jwt.verify(token, ACCESS_TOKEN_SECRET)

  if (typeof decoded !== 'object' || decoded === null) {
    throw new Error('Invalid token payload')
  }

  return decoded as AccessTokenPayload
}

export const hashPassword = async (password: string) => {
  const saltRounds = 10
  return hash(password, saltRounds)
}
