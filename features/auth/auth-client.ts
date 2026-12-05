// features/auth/auth-client.ts
import { createAuthClient } from "better-auth/react";
import { usernameClient } from "better-auth/client/plugins";

// usernameClient ajoute signIn.username et isUsernameAvailable
export const authClient = createAuthClient({ plugins: [usernameClient()] });
