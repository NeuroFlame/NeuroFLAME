import jwt, { JwtPayload, SignOptions } from 'jsonwebtoken'

const requireEnv = (name: string): string => {
  const value = process.env[name]
  if (!value) {
    console.error(`[CONFIG] Missing required environment variable: ${name}`)
    process.exit(1)
  }
  return value
}

const requireEnvOptional = (name: string): string | undefined => process.env[name]

type TokenDuration = NonNullable<SignOptions['expiresIn']>

// jsonwebtoken parses a string expiresIn with `ms` ("48h", "7d") and only fails when a token is signed,
// so check it at startup. A bare number string such as "3600" would be read as milliseconds.
const requireTokenDuration = (name: string): TokenDuration => {
  const value = requireEnv(name)
  let problem: string | undefined
  if (/^\s*\d+(\.\d+)?\s*$/.test(value)) {
    problem = 'a bare number is read as milliseconds; add a unit'
  } else {
    try {
      const token = jwt.sign({}, 'duration-check', { expiresIn: value as TokenDuration })
      const { iat, exp } = jwt.decode(token) as JwtPayload
      if (!iat || !exp || exp <= iat) problem = 'must be at least one second'
    } catch (error) {
      problem = (error as Error).message
    }
  }
  if (problem) {
    console.error(`[CONFIG] Invalid ${name} "${value}": ${problem}. Use a duration such as "48h" or "7d".`)
    process.exit(1)
  }
  return value as TokenDuration
}

export const CLIENT_FILE_SERVER_URL = requireEnv('CLIENT_FILE_SERVER_URL')
export const APOLLO_PORT = Number(requireEnv('APOLLO_PORT'))
export const DATABASE_URI = requireEnv('DATABASE_URI')
export const LOG_PATH = requireEnvOptional('LOG_PATH')
export const RESEND_API_KEY = requireEnv('RESEND_API_KEY')
export const COINSTAC_CONFIGURATIONS_FOLDER = requireEnvOptional(
  'COINSTAC_CONFIGURATIONS_FOLDER',
)
export const ACCESS_TOKEN_SECRET = requireEnv('ACCESS_TOKEN_SECRET')
export const ACCESS_TOKEN_DURATION = requireTokenDuration('ACCESS_TOKEN_DURATION')
export const CONSORTIUM_INVITE_URL = requireEnv('CONSORTIUM_INVITE_URL')
