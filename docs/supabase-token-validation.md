# Supabase Token Validation

To validate a Supabase access token, you can use a JWT library to verify the token against your project's JSON Web Key Set (JWKS). Here’s how you can do it in different programming languages:

---

## Node.js Example

```javascript
import { createRemoteJWKSet, jwtVerify } from 'jose'

const JWKS = createRemoteJWKSet(
  new URL('https://<project-ref>.supabase.co/auth/v1/.well-known/jwks.json')
)

async function verifyAccessToken(token) {
  try {
    const { payload } = await jwtVerify(token, JWKS, {
      issuer: 'https://<project-ref>.supabase.co/auth/v1',
      audience: 'authenticated',
    })
    return payload
  } catch (error) {
    console.error('Token verification failed:', error)
    return null
  }
}
```

## Notes

Make sure to replace `<project-ref>` with your actual Supabase project reference.

---

## Sources

- [Supabase OAuth Flows](https://supabase.com/docs/guides/auth/oauth-server/oauth-flows)
- [Supabase JWTs](https://supabase.com/docs/guides/auth/jwts)
- [Supabase OAuth Flows](https://supabase.com/docs/guides/auth/oauth-server/oauth-flows)
```
